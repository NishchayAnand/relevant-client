const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";
const ROOT_TEXT = "#c2410c";

const CELL_W = 68;
const CELL_H = 54;
const CELL_Y = 88;

type Cell = {
  id: string;
  parent: string;
  x: number;
  root?: boolean;
};

const GROUPS: Array<{
  label: string;
  cells: Cell[];
  pill: { x: number; width: number };
}> = [
  {
    label: "[A, B, C]",
    cells: [
      { id: "A", parent: "A", x: 114, root: true },
      { id: "B", parent: "A", x: 190 },
      { id: "C", parent: "A", x: 266 },
    ],
    pill: { x: 178, width: 92 },
  },
  {
    label: "[D, E]",
    cells: [
      { id: "D", parent: "D", x: 378, root: true },
      { id: "E", parent: "D", x: 454 },
    ],
    pill: { x: 421, width: 58 },
  },
  {
    label: "[F, G, H]",
    cells: [
      { id: "F", parent: "F", x: 566, root: true },
      { id: "G", parent: "F", x: 642 },
      { id: "H", parent: "F", x: 718 },
    ],
    pill: { x: 628, width: 96 },
  },
];

export default function ParentArrayFigure() {
  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200">
      <svg
        viewBox="0 0 900 214"
        className="block h-auto w-full"
        role="img"
        aria-label="Parent array: A, B, and C store A; D and E store D; F, G, and H store F. A, D, and F are their own parent."
      >
        <rect width="900" height="214" fill="#eef1f4" />
        <text x="100" y="74" textAnchor="end" fontFamily={FONT} fontSize="12" fontWeight="600" fill="#737373">
          i
        </text>
        <text x="100" y="122" textAnchor="end" fontFamily={FONT} fontSize="12" fontWeight="600" fill="#737373">
          parent[i]
        </text>
        {GROUPS.map((group) => (
          <g key={group.label}>
            {group.cells.map((cell) => (
              <g key={cell.id}>
                <text
                  x={cell.x + CELL_W / 2}
                  y="74"
                  textAnchor="middle"
                  fontFamily={FONT}
                  fontSize="14"
                  fontWeight="600"
                  fill={cell.root ? ROOT_TEXT : "#171717"}
                >
                  {cell.id}
                </text>
                <rect
                  x={cell.x}
                  y={CELL_Y}
                  width={CELL_W}
                  height={CELL_H}
                  rx="12"
                  fill={cell.root ? "#fff7ed" : "#ffffff"}
                  stroke={cell.root ? "#fdba74" : "#c7d2fe"}
                />
                <text
                  x={cell.x + CELL_W / 2}
                  y="122"
                  textAnchor="middle"
                  fontFamily={FONT}
                  fontSize="16"
                  fontWeight="700"
                  fill={ROOT_TEXT}
                >
                  {cell.parent}
                </text>
              </g>
            ))}
            <rect
              x={group.pill.x}
              y="164"
              width={group.pill.width}
              height="22"
              rx="11"
              fill="#ffffff"
              stroke="#c7d2fe"
            />
            <text
              x={group.pill.x + group.pill.width / 2}
              y="179"
              textAnchor="middle"
              fontFamily={FONT}
              fontSize="12"
              fontWeight="700"
              fill="#4338ca"
            >
              {group.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
