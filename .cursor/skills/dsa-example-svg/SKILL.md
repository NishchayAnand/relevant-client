---
name: dsa-example-svg
description: >-
  Draw a two-panel example SVG for a data-structures or algorithms blog post,
  matching the find-missing-positive diagram. Use when adding or editing an
  example figure, illustration, or SVG for a DSA problem in a blog post.
---

# DSA example SVG

Draw one example that teaches the problem, save it as a standalone SVG in `public/`, and embed it in the post. Use the colors, type, and cell style from `public/find-missing-positive.svg`. That post stacks three examples in one card; a new figure still shows one example, using the layout below.

## Choose the example

Pick an input that blocks the obvious wrong answer. Show the input on the left and why the output is correct on the right. One example is enough.

For First Missing Positive, `[3, 4, -1, 1]` works because the answer is `2`: negatives are ignored, `1` is present, and the answer is not `max + 1`.

## Layout

`viewBox="0 0 900 188"`. A vertical line at `x="450"` splits the card. Each half is centered in its own 450px panel.

- Left: the input. Label sits to the left of the cells, vertically centered on them, like `nums =`.
- Right: the explanation. Same label pattern, like `positives =`.
- The required output gets an orange cell and a subtle green `answer` badge centered above that cell.
- Status pills sit under the cells (`present`, `missing`, `ignore`). Keep at least 8px between adjacent pills.
- Keep about 40px of card above the top badge and below the lowest pill. Grow the cells until the panels look filled, then stop before a label or pill crosses the divider or the viewBox edge.

Cell size to start from: 56×46, 24px gap. Labels are `text-anchor="end"`, 12px before the first cell.

## Colors

Use these exact values. Do not switch to JSX attribute names. The file is a static SVG loaded with `<img>`, so CSS variables do not apply.

| Role | Fill | Stroke | Text |
| --- | --- | --- | --- |
| Card | `#eef1f4` | | |
| Divider | | `#e4e4e7` | |
| Label | | | `#737373` |
| Normal cell | `#ffffff` | `#c7d2fe` | `#171717` |
| Checked value | `#ffffff` | `#c7d2fe` | `#4338ca` |
| Ignored cell | `#f4f4f5` | `#d4d4d8` | `#a1a1aa` |
| Output cell | `#fff7ed` | `#fdba74` | `#c2410c` |
| `answer` badge | `#f0fdf4` | `#bbf7d0` | `#15803d` |
| `present` pill | `#ffffff` | `#c7d2fe` | `#4338ca` |
| `missing` pill | `#ffffff` | `#fed7aa` | `#c2410c` |
| `ignore` pill | `#ffffff` | `#e4e4e7` | `#737373` |

Font: `ui-sans-serif, system-ui, sans-serif`. Labels 14/600. Cell values 16/700. Badges and pills 12.

## File and post

Save `public/<post-slug>.svg` with `xmlns`, a `<title>`, and an `aria-label` that states the input and the output.

Embed it. Do not inline the SVG in the MDX file.

```mdx
<div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200">
  <img
    src="/<post-slug>.svg"
    alt="State the input and the output."
    className="block h-auto w-full"
  />
</div>
```

Open the post in the browser and check four things: the two sides are centered, pills do not overlap, the answer badge sits on the output cell, and nothing is clipped by the card.
