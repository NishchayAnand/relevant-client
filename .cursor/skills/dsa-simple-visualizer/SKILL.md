---
name: dsa-simple-visualizer
description: >-
  Build a compact implementation visualizer for a data-structures or algorithms
  blog post: Java and Python code beside a state panel, selectable sample
  inputs, and a language menu. Use when adding a simplified code-and-state
  walkthrough like Find Missing Positive, with no picture, map, or fullscreen
  control. For a tree or map above the state, use the
  dsa-implementation-visualizer skill.
---

# Simple DSA visualizer

Build a client component that walks one Java implementation and the matching Python implementation while the state updates beside the code. Copy `app/components/find-missing-positive-visualizer.tsx`, then replace the samples, the two listings, `buildFrames`, and the rows in the state panel.

Keep the shell. Do not add a picture, a map, zoom, or a fullscreen button. Do not give the card a fixed height. A tree or a map above the state uses the `dsa-implementation-visualizer` skill. A static example figure uses `dsa-example-svg`. A new empty post uses `dsa-new-post`.

`app/components/dijkstra-code-visualizer.tsx` is only the source of `LanguageMenu`.

## Files

1. `app/components/<slug>-visualizer.tsx`. `"use client"`. Default export, no props.
2. Import it in `app/components/mdx.tsx` and add the same PascalCase key to the components object.
3. Put `<ComponentName />` on its own line under `#### Implementation`. Remove the fenced listing it replaces.

Rename the split CSS variable. Find Missing Positive uses `--fmp-split`. Use `--<slug>-split`.

If a Next API you need is not already used in that file, read `node_modules/next/dist/docs/` before using it.

## Header

One bar. Left side is the samples. Right side is the language.

- The word Input, then one button per sample inside `role="group"` with `aria-label="Sample input"`. Each button shows the input in mono, such as `[1, 2, 0]`, and sets `aria-pressed`. The selected button is `border-neutral-800 bg-neutral-900 text-white`. The others are white with `border-neutral-200 text-neutral-600`.
- Choosing a sample pauses playback and sets the step index to 0.
- `ml-auto`, the word Language, then `LanguageMenu`. Import it. Do not paste a second copy.

```tsx
import { LanguageMenu, type Language } from "./dijkstra-code-visualizer";
```

## Samples

Three short inputs. The first is the example already drawn in the post. The other two take a different branch of the same code: the search fails on the first probe, the answer sits past the last value, a value is stored and then ignored, a later step rejects a candidate.

`buildFrames(sample)` returns the trace for that input. Memoize it on the selected sample. The code listings stay the same, because the function does not change.

Keep each trace short enough to watch. Find Missing Positive uses four, three, and five values.

## The two listings

`JAVA` and `PYTHON` are string arrays, blank lines included. Same control flow, same order of assignments. Names may differ (`set` / `seen`). Comments are full sentences that name the idea.

Locate lines with the file's `locate`. Indexes are 1-based: `activeLines.includes(lineNumber)` where `lineNumber` is `lineIndex + 1`. A missing snippet throws. Do not fall back to line 0.

If a name differs between languages, write the note with one backticked token and replace it the way `noteFor` replaces `` `set` `` with `` `seen` ``. The structure's row label uses that language's spelling.

`colorize` stays in the file. Keywords are `#4f46e5`. A Java comment starts at `//`, a Python comment at `#`, and the comment is `#737373` italic. Add the keywords this listing actually uses.

## Steps

`buildFrames` runs the algorithm. Each step is one thing a reader should notice.

- A loop whose body is the lesson gets one step per iteration. Each insert in Find Missing Positive is one step, and `focus` is that index.
- A loop that only scans gets one step per decision. A hit highlights the test and the write together. A miss highlights only the test, because the body did not run.
- Include the branch that teaches the algorithm. A trace of only the happy path is incomplete.

Each step has:

- `marks` — the lines that are active
- `kind` — Setup, Scan, Add, Find, Answer, or Done, or a short label in that set
- `note` — one sentence. Identifiers sit in backticks. `renderNote` turns those into code chips. Two lines is the limit.
- the structures the panel draws, copied (`[...values]`, a new object for locals)

`null` means this line has not run. An unallocated structure is `null` and renders as an em dash. An allocated empty structure renders the word empty, not a row of zeros. A variable that is out of scope is `null`.

Record what this step changed: the input index in hand, the locals this line assigns, the value just written, the value just found. The next step clears that highlight unless it writes or finds again.

The caption and the highlighted lines describe the same write.

## State panel

Nothing sits above this panel. The rows, in order:

1. The kind, then the caption. Label color is `TONES[kind].badgeText`. The hairline is `TONES[kind].border`. The caption is `min-h-[3em]`, `line-clamp-2`, and `aria-live="polite"`.
2. The input, as an array. The index sits above each cell in mono, `#a3a3a3`, and `#10b981` when that index is `focus`. The focused cell is green: background `#ecfdf5`, border `#10b981`, text `#047857`, ring `0 0 0 2px #a7f3d0`. Other cells are white, border `#e5e7eb`, text `#171717`. When the loop is finished, `focus` is `null` and no cell is green. Cells are `h-9`, `2.5rem` wide, `w-fit`, so they do not stretch across the panel.
3. Locals. The variable this line assigns is green. Show that language's spelling. A value not yet assigned is an em dash, `#d4d4d8`. On the Answer and Done steps the result is orange, background `#fff7ed` and text `#c2410c`, and it is not also green.
4. Each structure the code owns. A value written this step is indigo: background `#eef2ff`, border `#c7d2fe`, text `#4338ca`. A value found this step is the green cell above. The next step drops that color.

Kind colors:

| Kind | Text | Border |
| --- | --- | --- |
| Setup | `#475569` | `#e2e8f0` |
| The scan | `#4338ca` | `#c7d2fe` |
| A write | `#c2410c` | `#fed7aa` |
| A find that continues | `#047857` | `#bbf7d0` |
| The answer | `#c2410c` | `#fed7aa` |
| Done | `#6d28d9` | `#ddd6fe` |

## Shell

From Find Missing Positive, keep:

- Root classes `not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white`.
- The split row has no fixed height. It is as tall as the code. Below 720px the panes stack.
- The handle is `role="separator"` with `GripVertical`. Default split is 46, clamped from 32 to 68. Arrow keys move it by 5.
- Code pane: `bg-neutral-50`, mono `12.5px` / `leading-5`. Active row `#eef2ff`, gutter `#4338ca` with `inset 2px 0 0 #4f46e5`, sticky gutter. Scroll the active line only when it leaves the pane.
- Playback every 900ms. Stop on the last step. Footer: Reset, Play / Pause / Replay, `index + 1 / length`, Previous, Next. Next is the indigo button. Reset, Previous, and Next go through `goTo`, which pauses. Previous and Next are disabled while playback is running.

## Check

Open the post and run one sample, then switch samples.

- The selected sample is the black button. The input array shows that sample. The first caption names it.
- Switching samples returns to step 1 and pauses.
- Play reaches the last step and the button reads Replay. Replay starts at the first step.
- Previous and Next pause playback. The lit lines match the caption.
- Java and Python light the same idea. A Python-only name appears in the caption and on the structure label.
- An unallocated structure is an em dash. An empty one says empty. A write colors only the value just inserted.
- The focused input cell is the index the loop is reading, and no cell stays green after the loop.
- The card has no picture above the state and no fullscreen button. Its height follows the code listing.
