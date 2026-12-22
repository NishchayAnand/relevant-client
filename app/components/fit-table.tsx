import React from 'react';

function parseWidths(widths?: number[] | string): number[] {
  if (!widths) return [];

  const values = Array.isArray(widths)
    ? widths
    : widths.split(/[,\s]+/).map((value) => Number(value));

  return values.filter((width) => Number.isFinite(width) && width > 0);
}

/**
 * Page-width table wrapper for MDX posts.
 *
 * Usage in MDX:
 *
 * ```mdx
 * <FitTable widths="28,40,32">
 *
 * | Operation | Explanation | Time Complexity |
 * |---|---|---|
 * | Iterate over every cell | Two nested loops traverse the matrix. | `O(m x n)` |
 *
 * </FitTable>
 * ```
 *
 * `widths` is optional. Pass comma-separated column percentages when a table
 * needs a custom split; otherwise the columns share the available width equally.
 */
export function FitTable({
  children,
  widths,
}: {
  children?: React.ReactNode;
  widths?: number[] | string;
}) {
  const columns = parseWidths(widths);

  const content =
    columns.length > 0
      ? React.Children.map(children, (child) => {
          if (!React.isValidElement<{ children?: React.ReactNode }>(child)) {
            return child;
          }

          return React.cloneElement(child, undefined, [
            <colgroup key="fit-table-cols">
              {columns.map((width, index) => (
                <col key={index} style={{ width: `${width}%` }} />
              ))}
            </colgroup>,
            child.props.children,
          ]);
        })
      : children;

  return (
    <div className="my-4 w-full max-w-full overflow-hidden rounded-lg border border-gray-200 [&_table]:my-0 [&_table]:!table [&_table]:w-full [&_table]:!max-w-full [&_table]:table-fixed [&_table]:border-0 [&_table]:!whitespace-normal [&_th]:whitespace-normal [&_th]:px-2 [&_th]:align-middle [&_td]:whitespace-normal [&_td]:px-2 [&_td]:!align-middle">
      {content}
    </div>
  );
}

export default FitTable;
