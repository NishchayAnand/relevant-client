---
name: dsa-implementation-visualizer
description: >-
  Build a pictured implementation visualizer for a data-structures or
  algorithms blog post: Java and Python beside a tree or map, with play, step,
  a draggable split, and fullscreen. Use for disjoint-set, Kruskal, Prim, and
  other posts whose picture is the lesson. For a compact code-and-state player
  like Find Missing Positive, use the dsa-simple-visualizer skill.
---

# DSA implementation visualizer

Build a client component that walks one Java implementation and the matching Python implementation while the data structures update beside the code. The three references are `app/components/dsu-implementation-visualizer.tsx`, `app/components/kruskal-code-visualizer.tsx`, and `app/components/prim-code-visualizer.tsx`.

`app/components/dijkstra-code-visualizer.tsx` is only the source of `LanguageMenu`. Do not copy its layout. It has no split handle, no fullscreen, and puts the note in the footer.

This skill is for a player whose picture is a tree or a map. A compact player with sample inputs and no picture uses the `dsa-simple-visualizer` skill. A static example figure uses the `dsa-example-svg` skill. A new empty post uses `dsa-new-post`.

## Copy the closest shell

| The picture is | Start from |
| --- | --- |
| Arrays, variables, a tree, or a few operations | `dsu-implementation-visualizer.tsx` |
| A graph the post already drew, with edges taken or skipped | `kruskal-code-visualizer.tsx` or `prim-code-visualizer.tsx` |

Copy the shell, then replace the step list and the state panel. Do not extract a shared shell. The existing visualizers each own a copy.

Rename anything that must be unique in the document: the split CSS variable (`--dsu-split`, `--kruskal-split`) and every SVG `marker` id. Two visualizers on one page share the document, and a repeated id makes the wrong arrowhead show up.

## Files

1. `app/components/<slug>-visualizer.tsx`. Use `<slug>-code-visualizer.tsx` when the post already has another visualizer for the same algorithm. `"use client"`. Default export, no props. The example is baked in, the way DSU bakes in vertices `A`–`H`.
2. Import it in `app/components/mdx.tsx` and add the same PascalCase key to the components object.
3. Put `<ComponentName />` on its own line under `#### Implementation`.

If a Next API you need is not already used in those three files, read `node_modules/next/dist/docs/` before using it.

## The example

Reuse the input the post already shows (the SVG, or the electricity map for Kruskal and Prim). Do not invent a second example.

Keep the trace short enough to watch. DSU uses 8 vertices and a handful of unions. Include the branch that teaches the algorithm: a cycle that gets skipped, a search that fails, two nodes that already share a root, a path that gets compressed. A trace of only the happy path is incomplete.

One step is one thing a reader should notice.

- A loop whose body is the lesson gets one step per iteration. DSU's initialization does this, because `parent[i] = i` is the point.
- A loop that only scans gets one step per decision. Kruskal highlights the test and the write together, not every line of the loop.
- A mark may light several lines that run as one idea. Kruskal's `record` mark lights the cost update, the counter, and the push.

## The two listings

`JAVA` and `PYTHON` are string arrays, blank lines included. Same control flow, same order of assignments, so one step list drives both. Names may differ (`rootX` / `root_x`). Comments are full sentences that name the idea, in the voice of the DSU listing: "Initially, every vertex is its own parent."

Import the language control. Do not paste a second copy.

```tsx
import { LanguageMenu, type Language } from "./dijkstra-code-visualizer";
```

## Marks

A mark names one idea: a condition, an assignment, a call. It does not name a blank line.

When a mark covers several lines, follow Kruskal:

```tsx
const SNIPPETS: Record<Language, Record<Mark, string[]>> = {
  java: { link: ["parent[rootX] = rootY;", "size[rootY] += size[rootX];"] },
  python: { link: ["self.parent[root_x] = root_y", "self.size[root_y] += self.size[root_x]"] },
};

const LINES: Record<Language, Record<Mark, number[]>> = Object.fromEntries(
  (Object.keys(CODE) as Language[]).map((language) => [
    language,
    Object.fromEntries(
      (Object.keys(SNIPPETS[language]) as Mark[]).map((mark) => [
        mark,
        SNIPPETS[language][mark].map((snippet) => {
          const index = CODE[language].findIndex((line) => line.includes(snippet));
          if (index === -1) throw new Error(`Missing ${language} code line: ${snippet}`);
          return index;
        }),
      ]),
    ),
  ]),
) as Record<Language, Record<Mark, number[]>>;
```

Kruskal's indexes are 0-based (`activeLines.includes(lineIndex)`). DSU's `locate` returns 1-based indexes (`includes(lineIndex + 1)`). Stay with the convention of the file you copied. A missing snippet must throw. Do not fall back to line 0.

Switching language highlights the same idea. If the Python line is not the translation of the Java line, the snippets are wrong.

## Steps

Build the list by running the algorithm inside an IIFE, the way both references do. DSU calls each entry a frame. Kruskal calls it a step. Same thing.

Each entry has:

- `marks` — the lines that are active
- `kind` — a short label such as Setup, Find, Link, Add, Skip, Done
- a caption — one sentence, with identifiers in backticks. `renderNote` turns those backticks into code chips
- the structures the panel draws

Copy on the way in: `[...parent]`, `{ ...vars }`. Pushing the live array and mutating it afterward rewrites earlier steps.

`null` means this line has not run. An array that is not allocated yet is `null`, not a row of zeros. A variable that is out of scope is `null` and renders as an em dash.

Record what this step changed: the index that was written, the node in hand, the edge just taken or rejected. The next step clears that highlight unless it writes again.

The caption and the highlighted lines describe the same write. If the caption says `parent[B] = A`, that cell changes on this step and the `parent[rootX] = rootY` line is lit.

## State panel

This is the part you write. Copy `renderNote`, `GutterRow`, `SectionLabel`, `VarCell`, and `ArrayCell` from the reference, then change the labels.

On top, draw the structure. Card fill is `#eef1f4`. A node in play is `#4f46e5`. A root or a chosen answer is `#f97316` with text `#c2410c`. The current node gets a `#10b981` ring. A pointer that was just added uses the orange stroke. Skip the picture when the arrays already are the picture, as a plain two-pointer window can.

A map that does not fit, like Kruskal's, also gets zoom and pan. Copy `clampZoom`, `clampOrigin`, and the pointer handlers from `kruskal-code-visualizer.tsx`. DSU has no zoom. Do not add it when the tree fits.

Under the picture, a `divide-y` stack:

1. The kind label, then the caption. Label color is `TONES[kind].badgeText`. The hairline is `TONES[kind].border`. The caption is `min-h-[3em]`, `line-clamp-2`, and `aria-live="polite"`.
2. The call or the edge under consideration, as chips in one scrolling row. The active chip is filled. Earlier chips are muted. A skipped edge is struck through. Scroll the active chip into view.
3. Locals. The variable this line assigns is green: background `#ecfdf5`, text `#047857`. Show that language's spelling.
4. Each array the code owns. The header is the labels. The footer is the indexes, in mono `#a3a3a3`, current index `#10b981`.

Cell paint, first match wins for the background:

| State | Background | Border | Text |
| --- | --- | --- | --- |
| Not allocated | white | `#e5e7eb` | `#d4d4d8`, the glyph is — |
| Current index | `#ecfdf5` | `#10b981`, plus `0 0 0 2px #a7f3d0` | `#047857` |
| Written this step | `#eef2ff` | `#c7d2fe` | `#4338ca` |
| Root or answer | `#fff7ed` | `#fdba74` | `#c2410c` |
| Plain | `#ffffff` | `#e5e7eb` | `#171717` |

Kind colors already in use:

| Kind | Text | Border |
| --- | --- | --- |
| Setup, start | `#475569` | `#e2e8f0` |
| The scan or the sort | `#4338ca` | `#c7d2fe` |
| A find that returns, or an accepted edge | `#047857` | `#bbf7d0` |
| A write or a link | `#c2410c` | `#fed7aa` |
| A rejected edge | `#be123c` | `#fecdd3` |
| A same-set check, or the finish | `#6d28d9` | `#ddd6fe` |

## Shell to keep

From the DSU file, keep:

- Root classes `not-prose overflow-hidden bg-white`, and `my-6 rounded-2xl border border-neutral-200` until fullscreen, then `flex h-full w-full flex-col`.
- Header: the word Language, `LanguageMenu` with `portalRoot={fullscreen ? rootRef.current : null}`, and a fullscreen button (`Maximize2` / `Minimize2`) at `ml-auto`. Listen for `fullscreenchange` and `webkitfullscreenchange`.
- Split: a CSS variable, default near 46, clamped from 32 to 68. The handle is `role="separator"` with `GripVertical`. Arrow keys move it by 5. Below the breakpoint the panes stack and the code pane caps near 280px. Beside it, the row is `h-[720px]` (Kruskal stacks below 520px and caps the code near 320px).
- Code pane: `bg-neutral-50`, mono, active row `#eef2ff`, gutter `#4338ca` with `inset 2px 0 0 #4f46e5`, sticky gutter. Scroll the active line only when it leaves the pane.
- `colorize` stays in the file. Keywords `#4f46e5`. A Java comment starts at `//`, a Python comment at `#`, and the comment is `#737373` italic. Add the keywords this listing actually uses.
- Playback every 900ms. Use 1100ms when a step is a whole edge decision, as Kruskal does. Stop on the last step. Footer: Reset, Play / Pause / Replay, `index + 1 / length`, Previous, Next. Next is the indigo button. Reset, Previous, and Next go through `goTo`, which pauses. Previous and Next are disabled while playback is running.

## Check

Open the post and run the trace.

- Play reaches the last step and the button reads Replay. Replay starts again at the first step.
- Previous and Next pause playback. The lit lines are the ones the caption describes.
- Java and Python light the same idea.
- An array stays em dashes until the line that allocates it.
- A write colors only the cell that changed, and the next step drops that color unless it writes again.
- The language menu stays inside the visualizer in fullscreen. Dragging the split does not resize the page.
- The caption fits in two lines. If `line-clamp-2` cuts a word, shorten the sentence.
- Marker ids and the split variable contain this component's slug.

If another post embeds the same component, run that post too.
