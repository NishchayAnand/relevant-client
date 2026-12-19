"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from "react";
import { GripVertical, Maximize2, Minimize2, Pause, Play, RotateCcw } from "lucide-react";
import { LanguageMenu, type Language } from "./dijkstra-code-visualizer";

const HEIGHTS = [
  [4, 2, 3],
  [1, 5, 2],
  [3, 1, 4],
];
const ROWS = HEIGHTS.length;
const COLS = HEIGHTS[0].length;
const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";
const ROOT_TEXT = "#c2410c";
const DIRS = [
  { dr: -1, dc: 0, name: "up" },
  { dr: 1, dc: 0, name: "down" },
  { dr: 0, dc: -1, name: "left" },
  { dr: 0, dc: 1, name: "right" },
] as const;
const ANSWER = ["0,2", "1,1", "2,0"];

type Kind = "Setup" | "Scan" | "Walk" | "Reach" | "Skip" | "Done";

const TONES: Record<Kind, { badgeText: string; border: string }> = {
  Setup: { badgeText: "#475569", border: "#e2e8f0" },
  Scan: { badgeText: "#4338ca", border: "#c7d2fe" },
  Walk: { badgeText: "#047857", border: "#bbf7d0" },
  Reach: { badgeText: "#c2410c", border: "#fed7aa" },
  Skip: { badgeText: "#be123c", border: "#fecdd3" },
  Done: { badgeText: "#6d28d9", border: "#ddd6fe" },
};

const SPLIT_MIN = 32;
const SPLIT_MAX = 68;

const JAVA = [
  "class Solution {",
  "",
  "    int[][] directions = {",
  "        {-1, 0}, // Move one row up.",
  "        {1, 0},  // Move one row down.",
  "        {0, -1}, // Move one column left.",
  "        {0, 1}   // Move one column right.",
  "    };",
  "",
  "    public List<List<Integer>> pacificAtlantic(int[][] heights) {",
  "",
  "        List<List<Integer>> result = new ArrayList<>();",
  "",
  "        int m = heights.length;",
  "        int n = heights[0].length;",
  "",
  "        // Iterate over each cell and start a fresh DFS from it.",
  "        for (int i = 0; i < m; i++) {",
  "            for (int j = 0; j < n; j++) {",
  "",
  "                // Maintain visited cells for the current DFS.",
  "                boolean[][] visited = new boolean[m][n];",
  "",
  "                // Track reachability to both oceans.",
  "                boolean[] oceans = new boolean[2];",
  "",
  "                dfs(i, j, heights, visited, oceans);",
  "",
  "                // Add the cell if both oceans are reachable.",
  "                if (oceans[0] && oceans[1]) {",
  "                    result.add(Arrays.asList(i, j));",
  "                }",
  "            }",
  "        }",
  "",
  "        return result;",
  "    }",
  "",
  "    private void dfs(",
  "        int r,",
  "        int c,",
  "        int[][] heights,",
  "        boolean[][] visited,",
  "        boolean[] oceans",
  "    ) {",
  "",
  "        int m = heights.length;",
  "        int n = heights[0].length;",
  "",
  "        // A cell on the top or left edge can reach the Pacific.",
  "        if (r == 0 || c == 0) {",
  "            oceans[0] = true;",
  "        }",
  "",
  "        // A cell on the bottom or right edge can reach the Atlantic.",
  "        if (r == m - 1 || c == n - 1) {",
  "            oceans[1] = true;",
  "        }",
  "",
  "        // Stop once both oceans are reachable from this search.",
  "        if (oceans[0] && oceans[1]) {",
  "            return;",
  "        }",
  "",
  "        visited[r][c] = true;",
  "",
  "        // Explore all four adjacent directions.",
  "        for (int[] dir : directions) {",
  "",
  "            int nr = r + dir[0];",
  "            int nc = c + dir[1];",
  "",
  "            // Skip a neighbor that falls outside the island.",
  "            if (nr < 0 || nr >= m || nc < 0 || nc >= n) {",
  "                continue;",
  "            }",
  "",
  "            // Skip a cell this search has already visited.",
  "            if (visited[nr][nc]) {",
  "                continue;",
  "            }",
  "",
  "            // Water flows to a neighbor of equal or lower height.",
  "            if (heights[nr][nc] <= heights[r][c]) {",
  "                dfs(nr, nc, heights, visited, oceans);",
  "            }",
  "        }",
  "    }",
  "}",
];

const PYTHON = [
  "class Solution:",
  "",
  "    def __init__(self):",
  "        self.directions = [",
  "            [-1, 0],  # Move one row up.",
  "            [1, 0],   # Move one row down.",
  "            [0, -1],  # Move one column left.",
  "            [0, 1],   # Move one column right.",
  "        ]",
  "",
  "    def pacificAtlantic(self, heights):",
  "",
  "        result = []",
  "",
  "        m = len(heights)",
  "        n = len(heights[0])",
  "",
  "        # Iterate over each cell and start a fresh DFS from it.",
  "        for i in range(m):",
  "            for j in range(n):",
  "",
  "                # Maintain visited cells for the current DFS.",
  "                visited = [[False] * n for _ in range(m)]",
  "",
  "                # Track reachability to both oceans.",
  "                oceans = [False, False]",
  "",
  "                self.dfs(i, j, heights, visited, oceans)",
  "",
  "                # Add the cell if both oceans are reachable.",
  "                if oceans[0] and oceans[1]:",
  "                    result.append([i, j])",
  "",
  "        return result",
  "",
  "    def dfs(self, r, c, heights, visited, oceans):",
  "",
  "        m = len(heights)",
  "        n = len(heights[0])",
  "",
  "        # A cell on the top or left edge can reach the Pacific.",
  "        if r == 0 or c == 0:",
  "            oceans[0] = True",
  "",
  "        # A cell on the bottom or right edge can reach the Atlantic.",
  "        if r == m - 1 or c == n - 1:",
  "            oceans[1] = True",
  "",
  "        # Stop once both oceans are reachable from this search.",
  "        if oceans[0] and oceans[1]:",
  "            return",
  "",
  "        visited[r][c] = True",
  "",
  "        # Explore all four adjacent directions.",
  "        for dr, dc in self.directions:",
  "",
  "            nr = r + dr",
  "            nc = c + dc",
  "",
  "            # Skip a neighbor that falls outside the island.",
  "            if nr < 0 or nr >= m or nc < 0 or nc >= n:",
  "                continue",
  "",
  "            # Skip a cell this search has already visited.",
  "            if visited[nr][nc]:",
  "                continue",
  "",
  "            # Water flows to a neighbor of equal or lower height.",
  "            if heights[nr][nc] <= heights[r][c]:",
  "                self.dfs(nr, nc, heights, visited, oceans)",
];

const CODE: Record<Language, string[]> = { java: JAVA, python: PYTHON };

type Mark =
  | "start"
  | "alloc-result"
  | "read-m"
  | "read-n"
  | "outer-i"
  | "outer-j"
  | "alloc-visited"
  | "alloc-oceans"
  | "call-dfs"
  | "check-add"
  | "add-result"
  | "return-result"
  | "dfs-m"
  | "dfs-n"
  | "pacific-if"
  | "pacific-set"
  | "atlantic-if"
  | "atlantic-set"
  | "both-if"
  | "both-return"
  | "mark-visited"
  | "dir-for"
  | "set-nr"
  | "set-nc"
  | "bounds-if"
  | "bounds-continue"
  | "seen-if"
  | "seen-continue"
  | "flow-if"
  | "flow-call";

const SNIPPETS: Record<Language, Record<Mark, string[]>> = {
  java: {
    start: ["public List<List<Integer>> pacificAtlantic"],
    "alloc-result": ["List<List<Integer>> result = new ArrayList<>()"],
    "read-m": ["int m = heights.length;"],
    "read-n": ["int n = heights[0].length;"],
    "outer-i": ["for (int i = 0; i < m; i++)"],
    "outer-j": ["for (int j = 0; j < n; j++)"],
    "alloc-visited": ["boolean[][] visited = new boolean[m][n]"],
    "alloc-oceans": ["boolean[] oceans = new boolean[2]"],
    "call-dfs": ["dfs(i, j, heights, visited, oceans)"],
    "check-add": ["if (oceans[0] && oceans[1]) {"],
    "add-result": ["result.add(Arrays.asList(i, j))"],
    "return-result": ["return result;"],
    "dfs-m": ["int m = heights.length;"],
    "dfs-n": ["int n = heights[0].length;"],
    "pacific-if": ["if (r == 0 || c == 0)"],
    "pacific-set": ["oceans[0] = true;"],
    "atlantic-if": ["if (r == m - 1 || c == n - 1)"],
    "atlantic-set": ["oceans[1] = true;"],
    "both-if": ["if (oceans[0] && oceans[1]) {"],
    "both-return": ["return;"],
    "mark-visited": ["visited[r][c] = true;"],
    "dir-for": ["for (int[] dir : directions)"],
    "set-nr": ["int nr = r + dir[0];"],
    "set-nc": ["int nc = c + dir[1];"],
    "bounds-if": ["if (nr < 0 || nr >= m || nc < 0 || nc >= n)"],
    "bounds-continue": ["continue;"],
    "seen-if": ["if (visited[nr][nc])"],
    "seen-continue": ["continue;"],
    "flow-if": ["if (heights[nr][nc] <= heights[r][c])"],
    "flow-call": ["dfs(nr, nc, heights, visited, oceans)"],
  },
  python: {
    start: ["def pacificAtlantic(self, heights):"],
    "alloc-result": ["result = []"],
    "read-m": ["m = len(heights)"],
    "read-n": ["n = len(heights[0])"],
    "outer-i": ["for i in range(m):"],
    "outer-j": ["for j in range(n):"],
    "alloc-visited": ["visited = [[False] * n for _ in range(m)]"],
    "alloc-oceans": ["oceans = [False, False]"],
    "call-dfs": ["self.dfs(i, j, heights, visited, oceans)"],
    "check-add": ["if oceans[0] and oceans[1]:"],
    "add-result": ["result.append([i, j])"],
    "return-result": ["return result"],
    "dfs-m": ["m = len(heights)"],
    "dfs-n": ["n = len(heights[0])"],
    "pacific-if": ["if r == 0 or c == 0:"],
    "pacific-set": ["oceans[0] = True"],
    "atlantic-if": ["if r == m - 1 or c == n - 1:"],
    "atlantic-set": ["oceans[1] = True"],
    "both-if": ["if oceans[0] and oceans[1]:"],
    "both-return": ["            return"],
    "mark-visited": ["visited[r][c] = True"],
    "dir-for": ["for dr, dc in self.directions:"],
    "set-nr": ["nr = r + dr"],
    "set-nc": ["nc = c + dc"],
    "bounds-if": ["if nr < 0 or nr >= m or nc < 0 or nc >= n:"],
    "bounds-continue": ["continue"],
    "seen-if": ["if visited[nr][nc]:"],
    "seen-continue": ["continue"],
    "flow-if": ["if heights[nr][nc] <= heights[r][c]:"],
    "flow-call": ["self.dfs(nr, nc, heights, visited, oceans)"],
  },
};

const SECOND: Partial<Record<Mark, true>> = {
  "dfs-m": true,
  "dfs-n": true,
  "both-if": true,
  "seen-continue": true,
};

function locate(code: string[], snippet: string, occurrence: number) {
  let seen = 0;
  for (let index = 0; index < code.length; index++) {
    if (!code[index].includes(snippet)) continue;
    if (seen === occurrence) return index + 1;
    seen += 1;
  }
  throw new Error(`Missing code line: ${snippet}`);
}

const LINES: Record<Language, Record<Mark, number[]>> = Object.fromEntries(
  (Object.keys(CODE) as Language[]).map((language) => [
    language,
    Object.fromEntries(
      (Object.keys(SNIPPETS[language]) as Mark[]).map((mark) => [
        mark,
        SNIPPETS[language][mark].map((snippet) => locate(CODE[language], snippet, SECOND[mark] ? 1 : 0)),
      ]),
    ),
  ]),
) as Record<Language, Record<Mark, number[]>>;

type Cell = [number, number];
type Vars = {
  i: number | null;
  j: number | null;
  r: number | null;
  c: number | null;
  nr: number | null;
  nc: number | null;
  m: number | null;
  n: number | null;
};

type Change = {
  visited: Cell | null;
  ocean: 0 | 1 | "both" | null;
  result: number | null;
};

type Frame = {
  marks: Mark[];
  kind: Kind;
  call: string;
  note: string;
  stack: string[];
  visited: boolean[][] | null;
  oceans: [boolean, boolean] | null;
  result: Cell[] | null;
  start: Cell | null;
  focus: Cell | null;
  neighbor: Cell | null;
  vars: Vars;
  active: Array<keyof Vars>;
  changed: Change;
};

function cellKey(row: number, col: number) {
  return `${row},${col}`;
}

function cellName(row: number, col: number) {
  return `(${row}, ${col})`;
}

function emptyVars(): Vars {
  return { i: null, j: null, r: null, c: null, nr: null, nc: null, m: null, n: null };
}

function copyGrid(grid: boolean[][] | null) {
  return grid ? grid.map((row) => [...row]) : null;
}

function copyOceans(oceans: [boolean, boolean] | null): [boolean, boolean] | null {
  return oceans ? [oceans[0], oceans[1]] : null;
}

function copyResult(result: Cell[] | null) {
  return result ? result.map((cell) => [cell[0], cell[1]] as Cell) : null;
}

const FRAMES: Frame[] = (() => {
  const frames: Frame[] = [];
  let visited: boolean[][] | null = null;
  let oceans: [boolean, boolean] | null = null;
  let result: Cell[] | null = null;
  let start: Cell | null = null;
  let vars = emptyVars();
  let call = "pacificAtlantic(heights)";
  let stack = ["pacificAtlantic"];

  function snap(
    marks: Mark[],
    kind: Kind,
    note: string,
    focus: Cell | null,
    neighbor: Cell | null,
    active: Array<keyof Vars>,
    changed: Change,
  ) {
    frames.push({
      marks,
      kind,
      call,
      note,
      stack: [...stack],
      visited: copyGrid(visited),
      oceans: copyOceans(oceans),
      result: copyResult(result),
      start: start ? [start[0], start[1]] : null,
      focus: focus ? [focus[0], focus[1]] : null,
      neighbor: neighbor ? [neighbor[0], neighbor[1]] : null,
      vars: { ...vars },
      active,
      changed: { ...changed },
    });
  }

  const clear: Change = { visited: null, ocean: null, result: null };

  snap(["start"], "Setup", "Start `pacificAtlantic` on a `3 x 3` island.", null, null, [], clear);
  result = [];
  snap(["alloc-result"], "Setup", "Allocate `result` to collect every cell that can reach both oceans.", null, null, [], clear);
  vars = { ...vars, m: ROWS };
  snap(["read-m"], "Setup", `\`m\` is the number of rows: \`heights.length = ${ROWS}\`.`, null, null, ["m"], clear);
  vars = { ...vars, n: COLS };
  snap(["read-n"], "Setup", `\`n\` is the number of columns: \`heights[0].length = ${COLS}\`.`, null, null, ["n"], clear);

  function walk(r: number, c: number) {
    vars = { ...vars, r, c, nr: null, nc: null };
    call = `dfs${cellName(r, c)}`;
    stack = [...stack, call];

    vars = { ...vars, m: ROWS };
    snap(["dfs-m"], "Walk", `\`dfs${cellName(r, c)}\` reads \`m = ${ROWS}\`.`, [r, c], null, ["m", "r", "c"], clear);
    vars = { ...vars, n: COLS };
    snap(["dfs-n"], "Walk", `\`dfs${cellName(r, c)}\` reads \`n = ${COLS}\`.`, [r, c], null, ["n", "r", "c"], clear);

    const pacific = r === 0 || c === 0;
    snap(
      ["pacific-if"],
      pacific ? "Reach" : "Walk",
      pacific
        ? `\`${cellName(r, c)}\` is on the top or left edge, so the Pacific check passes.`
        : `\`${cellName(r, c)}\` is off the Pacific edges, so the check fails.`,
      [r, c],
      null,
      ["r", "c"],
      clear,
    );
    if (pacific) {
      oceans![0] = true;
      snap(
        ["pacific-set"],
        "Reach",
        "Set `oceans[0] = true` for the Pacific.",
        [r, c],
        null,
        ["r", "c"],
        { visited: null, ocean: 0, result: null },
      );
    }

    const atlantic = r === ROWS - 1 || c === COLS - 1;
    snap(
      ["atlantic-if"],
      atlantic ? "Reach" : "Walk",
      atlantic
        ? `\`${cellName(r, c)}\` is on the bottom or right edge, so the Atlantic check passes.`
        : `\`${cellName(r, c)}\` is off the Atlantic edges, so the check fails.`,
      [r, c],
      null,
      ["r", "c"],
      clear,
    );
    if (atlantic) {
      oceans![1] = true;
      snap(
        ["atlantic-set"],
        "Reach",
        "Set `oceans[1] = true` for the Atlantic.",
        [r, c],
        null,
        ["r", "c"],
        { visited: null, ocean: 1, result: null },
      );
    }

    const both = oceans![0] && oceans![1];
    snap(
      ["both-if"],
      both ? "Reach" : "Walk",
      both
        ? "Both ocean flags are true, so this search can return."
        : oceans![0]
          ? "Only the Pacific flag is true, so keep exploring."
          : oceans![1]
            ? "Only the Atlantic flag is true, so keep exploring."
            : "Neither ocean flag is true, so keep exploring.",
      [r, c],
      null,
      ["r", "c"],
      clear,
    );
    if (both) {
      snap(
        ["both-return"],
        "Reach",
        `Return from \`dfs${cellName(r, c)}\` before marking it visited.`,
        [r, c],
        null,
        ["r", "c"],
        clear,
      );
      stack = stack.slice(0, -1);
      return;
    }

    visited![r][c] = true;
    snap(
      ["mark-visited"],
      "Walk",
      `Mark \`${cellName(r, c)}\` visited on the grid for this search.`,
      [r, c],
      null,
      ["r", "c"],
      { visited: [r, c], ocean: null, result: null },
    );

    for (const dir of DIRS) {
      vars = { ...vars, r, c, nr: null, nc: null };
      snap(
        ["dir-for"],
        "Walk",
        `Take the next direction from \`${cellName(r, c)}\`: ${dir.name}.`,
        [r, c],
        null,
        ["r", "c"],
        clear,
      );

      const nr = r + dir.dr;
      vars = { ...vars, nr };
      snap(["set-nr"], "Walk", `Set \`nr = ${nr}\` for the ${dir.name} neighbor.`, [r, c], null, ["nr"], clear);

      const nc = c + dir.dc;
      vars = { ...vars, nc };
      snap(["set-nc"], "Walk", `Set \`nc = ${nc}\` for the ${dir.name} neighbor.`, [r, c], null, ["nc"], clear);

      const inside = nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS;
      snap(
        ["bounds-if"],
        inside ? "Walk" : "Skip",
        inside
          ? `\`${cellName(nr, nc)}\` is inside the island.`
          : `\`${cellName(nr, nc)}\` is outside the island.`,
        [r, c],
        inside ? [nr, nc] : null,
        ["nr", "nc"],
        clear,
      );
      if (!inside) {
        snap(
          ["bounds-continue"],
          "Skip",
          "Continue to the next direction.",
          [r, c],
          null,
          ["nr", "nc"],
          clear,
        );
        continue;
      }

      const seen = visited![nr][nc];
      snap(
        ["seen-if"],
        seen ? "Skip" : "Walk",
        seen
          ? `\`${cellName(nr, nc)}\` is already visited in this search.`
          : `\`${cellName(nr, nc)}\` has not been visited yet.`,
        [r, c],
        [nr, nc],
        ["nr", "nc"],
        clear,
      );
      if (seen) {
        snap(
          ["seen-continue"],
          "Skip",
          `Continue, because this search already visited \`${cellName(nr, nc)}\`.`,
          [r, c],
          [nr, nc],
          ["nr", "nc"],
          clear,
        );
        continue;
      }

      const flows = HEIGHTS[nr][nc] <= HEIGHTS[r][c];
      snap(
        ["flow-if"],
        flows ? "Walk" : "Skip",
        flows
          ? `\`${cellName(nr, nc)}\` has height \`${HEIGHTS[nr][nc]}\`, so water can flow there.`
          : `\`${cellName(nr, nc)}\` has height \`${HEIGHTS[nr][nc]}\`, taller than \`${HEIGHTS[r][c]}\`.`,
        [r, c],
        [nr, nc],
        ["nr", "nc"],
        clear,
      );
      if (!flows) continue;

      snap(
        ["flow-call"],
        "Walk",
        `Call \`dfs${cellName(nr, nc)}\`.`,
        [r, c],
        [nr, nc],
        ["nr", "nc"],
        clear,
      );
      walk(nr, nc);
      vars = { ...vars, r, c, nr: null, nc: null };
      call = `dfs${cellName(r, c)}`;
    }

    stack = stack.slice(0, -1);
  }

  for (let i = 0; i < ROWS; i++) {
    for (let j = 0; j < COLS; j++) {
      vars = { ...emptyVars(), m: ROWS, n: COLS, i, j: null };
      start = [i, j];
      visited = null;
      oceans = null;
      call = `cell ${cellName(i, j)}`;
      stack = ["pacificAtlantic", call];
      snap(
        ["outer-i"],
        "Scan",
        `The row loop moves to \`i = ${i}\`.`,
        [i, j],
        null,
        ["i"],
        clear,
      );
      vars = { ...vars, j };
      snap(
        ["outer-j"],
        "Scan",
        `The column loop moves to \`j = ${j}\`, cell \`${cellName(i, j)}\`.`,
        [i, j],
        null,
        ["j"],
        clear,
      );
      visited = Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));
      snap(
        ["alloc-visited"],
        "Scan",
        `Allocate a fresh \`visited\` grid for the search that starts at \`${cellName(i, j)}\`.`,
        [i, j],
        null,
        ["i", "j"],
        clear,
      );
      oceans = [false, false];
      snap(
        ["alloc-oceans"],
        "Scan",
        "Allocate `oceans` as two false flags, one for each ocean.",
        [i, j],
        null,
        ["i", "j"],
        clear,
      );
      snap(
        ["call-dfs"],
        "Walk",
        `Call \`dfs${cellName(i, j)}\` to see which oceans this cell can reach.`,
        [i, j],
        null,
        ["i", "j"],
        clear,
      );
      walk(i, j);
      vars = { ...emptyVars(), m: ROWS, n: COLS, i, j };
      call = `cell ${cellName(i, j)}`;
      stack = ["pacificAtlantic", call];

      const both = oceans![0] && oceans![1];
      snap(
        ["check-add"],
        both ? "Reach" : "Skip",
        both
          ? `Both flags are true, so \`${cellName(i, j)}\` belongs in \`result\`.`
          : `The flags are not both true, so \`${cellName(i, j)}\` stays out of \`result\`.`,
        [i, j],
        null,
        ["i", "j"],
        clear,
      );
      if (both) {
        result!.push([i, j]);
        snap(
          ["add-result"],
          "Reach",
          `Add \`${cellName(i, j)}\` to \`result\`.`,
          [i, j],
          null,
          ["i", "j"],
          { visited: null, ocean: null, result: result!.length - 1 },
        );
      }
    }
  }

  vars = { ...emptyVars(), m: ROWS, n: COLS };
  start = null;
  visited = null;
  oceans = null;
  call = "pacificAtlantic(heights)";
  stack = ["pacificAtlantic"];
  snap(
    ["return-result"],
    "Done",
    "`result` now holds every cell that can send water to both oceans.",
    null,
    null,
    [],
    clear,
  );

  const last = frames[frames.length - 1];
  const got = (last.result ?? []).map((cell) => cellKey(cell[0], cell[1])).join(" ");
  if (got !== ANSWER.join(" ")) {
    throw new Error(`Pacific Atlantic dry run ended with unexpected result: ${got}`);
  }
  return frames;
})();

function colorize(text: string, language: Language): ReactNode {
  const commentAt = text.indexOf(language === "python" ? "#" : "//");
  const code = commentAt >= 0 ? text.slice(0, commentAt) : text;
  const comment = commentAt >= 0 ? text.slice(commentAt) : "";
  const keywords =
    language === "python"
      ? /\b(class|def|if|else|for|in|return|and|or|True|False)\b/g
      : /\b(class|int|void|boolean|if|else|for|new|return|private|public)\b/g;
  const parts: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = keywords.exec(code)) !== null) {
    if (match.index > last) parts.push(code.slice(last, match.index));
    parts.push(
      <span key={`${match.index}-${match[0]}`} style={{ color: "#4f46e5" }}>
        {match[0]}
      </span>,
    );
    last = match.index + match[0].length;
  }
  if (last < code.length) parts.push(code.slice(last));
  if (comment) {
    parts.push(
      <span key="comment" style={{ color: "#737373", fontStyle: "italic" }}>
        {comment}
      </span>,
    );
  }
  return parts;
}

function variableName(key: keyof Vars) {
  return key;
}

const CELL = 48;
const ORIGIN_X = 88;
const ORIGIN_Y = 46;
const GRID_W = ORIGIN_X + (COLS + 2) * CELL + 80;
const GRID_H = ORIGIN_Y + (ROWS + 2) * CELL + 40;
const LAND = { fill: "#dcfce7", stroke: "#4ade80", text: "#14532d" };
const ANSWER_LOOK = { fill: "#86efac", stroke: "#16a34a", text: "#14532d" };
const PACIFIC_SHORE = { fill: "#dbeafe", stroke: "#60a5fa" };
const ATLANTIC_SHORE = { fill: "#bfdbfe", stroke: "#3b82f6" };
const VISITED = { fill: "#93c5fd", stroke: "#1d4ed8", text: "#1e3a8a" };
const WAITING = { fill: "#dbeafe", stroke: "#60a5fa", text: "#1e3a8a" };
const MARK = "#1e3a8a";

function tileOrigin(row: number, col: number) {
  return {
    x: ORIGIN_X + (col + 1) * CELL,
    y: ORIGIN_Y + (row + 1) * CELL,
  };
}

function shoreTiles() {
  const tiles: Array<{ row: number; col: number; fill: string; stroke: string }> = [];
  for (let col = -1; col <= COLS; col++) tiles.push({ row: -1, col, ...PACIFIC_SHORE });
  for (let row = 0; row <= ROWS; row++) tiles.push({ row, col: -1, ...PACIFIC_SHORE });
  for (let row = 0; row <= ROWS; row++) tiles.push({ row, col: COLS, ...ATLANTIC_SHORE });
  for (let col = 0; col < COLS; col++) tiles.push({ row: ROWS, col, ...ATLANTIC_SHORE });
  return tiles;
}

function shoreIndex(row: number, col: number) {
  if ((row === -1 || row === ROWS) && col >= 0 && col < COLS) return col;
  if ((col === -1 || col === COLS) && row >= 0 && row < ROWS) return row;
  return null;
}

function shoreIsPacific(row: number, col: number) {
  return row === -1 || col === -1;
}

function shoreFill(row: number, col: number, wet: boolean) {
  const pacific = shoreIsPacific(row, col);
  if (wet) return pacific ? "#93c5fd" : "#60a5fa";
  return pacific ? PACIFIC_SHORE.fill : ATLANTIC_SHORE.fill;
}

function shoreStroke(row: number, col: number, wet: boolean) {
  if (wet) return MARK;
  return shoreIsPacific(row, col) ? PACIFIC_SHORE.stroke : ATLANTIC_SHORE.stroke;
}

function spillsFrom(frame: Frame) {
  const spills = new Set<string>();
  const mark = (row: number, col: number) => {
    if (row === 0) spills.add(cellKey(-1, col));
    if (col === 0) spills.add(cellKey(row, -1));
    if (row === ROWS - 1) spills.add(cellKey(ROWS, col));
    if (col === COLS - 1) spills.add(cellKey(row, COLS));
  };
  if (frame.visited) {
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (frame.visited[row][col]) mark(row, col);
      }
    }
  }
  const focus = frame.focus;
  if (focus && frame.oceans) {
    const [row, col] = focus;
    if ((frame.oceans[0] && (row === 0 || col === 0)) || (frame.oceans[1] && (row === ROWS - 1 || col === COLS - 1))) {
      mark(row, col);
    }
  }
  return spills;
}

export default function PacificAtlanticWaterFlowCodeVisualizer() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [language, setLanguage] = useState<Language>("java");
  const [fullscreen, setFullscreen] = useState(false);
  const [split, setSplit] = useState(46);
  const [resizing, setResizing] = useState(false);
  const resizingRef = useRef(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const splitRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<Array<HTMLDivElement | null>>([]);
  const frame = FRAMES[index];
  const done = index >= FRAMES.length - 1;
  const code = CODE[language];
  const activeLines = frame.marks.flatMap((mark) => LINES[language][mark]);

  useEffect(() => {
    if (!playing || done) return;
    const timer = setTimeout(() => setIndex((value) => Math.min(FRAMES.length - 1, value + 1)), 900);
    return () => clearTimeout(timer);
  }, [playing, done, index]);

  useEffect(() => {
    if (done) setPlaying(false);
  }, [done]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const lines = FRAMES[index].marks.flatMap((mark) => LINES[language][mark]);
    const line = lineRefs.current[Math.min(...lines) - 1];
    if (!scroller || !line) return;
    const scrollerRect = scroller.getBoundingClientRect();
    const lineRect = line.getBoundingClientRect();
    if (lineRect.top < scrollerRect.top + 8 || lineRect.bottom > scrollerRect.bottom - 8) {
      scroller.scrollTop += lineRect.top - scrollerRect.top - 24;
    }
  }, [index, language]);

  useEffect(() => {
    function onChange() {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const current = document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
      setFullscreen(current === rootRef.current);
    }
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  function toggleFullscreen() {
    const root = rootRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    if (!root) return;
    const doc = document as Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
    const current = document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
    if (current) {
      const exit = document.exitFullscreen?.();
      if (exit) exit.catch(() => {});
      else doc.webkitExitFullscreen?.();
      return;
    }
    const request = root.requestFullscreen?.();
    if (request) request.catch(() => {});
    else root.webkitRequestFullscreen?.();
  }

  function goTo(next: number) {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(FRAMES.length - 1, next)));
  }

  function clampSplit(value: number) {
    return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, value));
  }

  function onSplitDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is only available for an active pointer.
    }
    resizingRef.current = true;
    setResizing(true);
  }

  function onSplitMove(event: PointerEvent<HTMLDivElement>) {
    if (!resizingRef.current) return;
    const bounds = splitRef.current?.getBoundingClientRect();
    const codeBounds = scrollerRef.current?.getBoundingClientRect();
    if (!bounds || !codeBounds || Math.abs(codeBounds.top - bounds.top) > 8) return;
    setSplit(clampSplit(((event.clientX - bounds.left) / bounds.width) * 100));
  }

  function onSplitUp() {
    resizingRef.current = false;
    setResizing(false);
  }

  function onSplitKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setSplit((value) => clampSplit(value + (event.key === "ArrowLeft" ? -5 : 5)));
  }

  const kind = frame.kind;
  const spills = spillsFrom(frame);
  const reachedLabel = "fill-[#15803d] [filter:drop-shadow(0_0_4px_#86efac)_drop-shadow(0_0_10px_#4ade80)]";
  const pacificReached = Boolean(frame.oceans?.[0]);
  const atlanticReached = Boolean(frame.oceans?.[1]);

  return (
    <div
      ref={rootRef}
      className={`not-prose overflow-hidden bg-white ${fullscreen ? "flex h-full w-full flex-col" : "my-6 rounded-2xl border border-neutral-200"}`}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-neutral-200 px-3 py-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">Language</span>
        <LanguageMenu language={language} onChange={setLanguage} portalRoot={fullscreen ? rootRef.current : null} />
        <button
          type="button"
          aria-label={fullscreen ? "Exit full screen" : "Full screen"}
          aria-pressed={fullscreen}
          onClick={toggleFullscreen}
          className="ml-auto inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50"
        >
          {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
      </div>

      <div
        ref={splitRef}
        style={{ "--pacific-atlantic-water-flow-split": `${split}%` } as CSSProperties}
        className={`flex min-h-0 flex-col min-[720px]:flex-row ${fullscreen ? "flex-1" : "min-[720px]:h-[720px]"}`}
      >
        <div
          ref={scrollerRef}
          className="max-h-[280px] min-h-0 overflow-auto bg-neutral-50 min-[720px]:max-h-none min-[720px]:w-[var(--pacific-atlantic-water-flow-split)] min-[720px]:shrink-0"
        >
          <div className="w-max min-w-full py-2">
            {code.map((text, lineIndex) => {
              const lineNumber = lineIndex + 1;
              const active = activeLines.includes(lineNumber);
              return (
                <div
                  key={lineNumber}
                  ref={(element) => {
                    lineRefs.current[lineIndex] = element;
                  }}
                  className="flex w-max min-w-full items-start pr-4 text-[12.5px] leading-5"
                  style={{ background: active ? "#eef2ff" : "#fafafa" }}
                >
                  <span
                    className="sticky left-0 w-8 shrink-0 select-none pr-2 text-right font-mono tabular-nums"
                    style={{
                      color: active ? "#4338ca" : "#a3a3a3",
                      background: active ? "#eef2ff" : "#fafafa",
                      boxShadow: active ? "inset 2px 0 0 #4f46e5" : "none",
                    }}
                  >
                    {lineNumber}
                  </span>
                  <span className="whitespace-pre font-mono text-neutral-800">{text.length > 0 ? colorize(text, language) : " "}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Drag to resize the visualization"
          aria-valuemin={SPLIT_MIN}
          aria-valuemax={SPLIT_MAX}
          aria-valuenow={Math.round(split)}
          tabIndex={0}
          onPointerDown={onSplitDown}
          onPointerMove={onSplitMove}
          onPointerUp={onSplitUp}
          onPointerCancel={onSplitUp}
          onKeyDown={onSplitKey}
          className="group relative hidden w-px shrink-0 cursor-col-resize touch-none bg-neutral-200 outline-none min-[720px]:block"
        >
          <span className="absolute inset-y-0 -left-3 -right-3" />
          <span
            className={`pointer-events-none absolute left-1/2 top-1/2 z-10 flex h-11 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-white shadow-sm ${
              resizing ? "border-indigo-300 text-indigo-600" : "border-neutral-200 text-neutral-400 group-hover:text-neutral-600"
            }`}
          >
            <GripVertical size={14} />
          </span>
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col border-t border-neutral-200 min-[720px]:border-t-0">
          <div className="relative min-h-[280px] flex-1 overflow-hidden bg-[#eef1f4]">
            <svg viewBox={`0 0 ${GRID_W} ${GRID_H}`} className="block h-full w-full" role="img" aria-label={`${frame.call}. ${frame.note}`}>
              <rect width={GRID_W} height={GRID_H} fill="#eef1f4" />
              {shoreTiles().map((tile) => {
                const { x, y } = tileOrigin(tile.row, tile.col);
                const wet = spills.has(cellKey(tile.row, tile.col));
                const index = shoreIndex(tile.row, tile.col);
                return (
                  <g key={`shore-${tile.row}-${tile.col}`}>
                    <rect
                      x={x}
                      y={y}
                      width={CELL}
                      height={CELL}
                      fill={shoreFill(tile.row, tile.col, wet)}
                      stroke={shoreStroke(tile.row, tile.col, wet)}
                      strokeWidth="1"
                    />
                    {index !== null ? (
                      <text
                        x={x + CELL / 2}
                        y={y + CELL / 2}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontFamily={FONT}
                        fontSize="11"
                        fontWeight="500"
                        fill="#a3a3a3"
                      >
                        {index}
                      </text>
                    ) : null}
                  </g>
                );
              })}
              {[
                {
                  text: "Pacific",
                  x: ORIGIN_X + ((COLS + 2) * CELL) / 2,
                  y: ORIGIN_Y - 16,
                  className: pacificReached ? reachedLabel : "fill-[#1d4ed8]",
                },
                {
                  text: "Pacific",
                  x: ORIGIN_X - 36,
                  y: ORIGIN_Y + ((ROWS + 2) * CELL) / 2,
                  className: pacificReached ? reachedLabel : "fill-[#1d4ed8]",
                },
                {
                  text: "Atlantic",
                  x: ORIGIN_X + (COLS + 2) * CELL + 40,
                  y: ORIGIN_Y + ((ROWS + 2) * CELL) / 2,
                  className: atlanticReached ? reachedLabel : "fill-[#1e40af]",
                },
                {
                  text: "Atlantic",
                  x: ORIGIN_X + ((COLS + 2) * CELL) / 2,
                  y: ORIGIN_Y + (ROWS + 2) * CELL + 18,
                  className: atlanticReached ? reachedLabel : "fill-[#1e40af]",
                },
              ].map((label) => (
                <text
                  key={label.text + label.x}
                  x={label.x}
                  y={label.y}
                  className={label.className}
                  fontFamily={FONT}
                  fontSize="13"
                  fontWeight="600"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {label.text}
                </text>
              ))}
              {HEIGHTS.map((row, r) =>
                row.map((height, c) => {
                  const { x, y } = tileOrigin(r, c);
                  const key = cellKey(r, c);
                  const inResult = frame.result?.some((cell) => cell[0] === r && cell[1] === c) ?? false;
                  const isVisited = frame.visited?.[r][c] ?? false;
                  const current = frame.focus?.[0] === r && frame.focus?.[1] === c;
                  const neighbor = frame.neighbor?.[0] === r && frame.neighbor?.[1] === c;
                  const start = frame.start?.[0] === r && frame.start?.[1] === c;
                  let fill = LAND.fill;
                  let stroke = LAND.stroke;
                  let text = LAND.text;
                  if (inResult && !isVisited) {
                    fill = ANSWER_LOOK.fill;
                    stroke = ANSWER_LOOK.stroke;
                    text = ANSWER_LOOK.text;
                  }
                  if (isVisited) {
                    fill = VISITED.fill;
                    stroke = VISITED.stroke;
                    text = VISITED.text;
                  } else if (neighbor) {
                    fill = WAITING.fill;
                    stroke = WAITING.stroke;
                    text = WAITING.text;
                  } else if (start) {
                    fill = ANSWER_LOOK.fill;
                    stroke = MARK;
                  }
                  return (
                    <g key={key}>
                      <rect x={x} y={y} width={CELL} height={CELL} fill={fill} stroke={stroke} strokeWidth="1" />
                      <text
                        x={x + CELL / 2}
                        y={y + CELL / 2}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontFamily={FONT}
                        fontSize="16"
                        fontWeight="700"
                        fill={text}
                      >
                        {height}
                      </text>
                    </g>
                  );
                }),
              )}
              {shoreTiles().map((tile) => {
                if (!spills.has(cellKey(tile.row, tile.col))) return null;
                const { x, y } = tileOrigin(tile.row, tile.col);
                return (
                  <rect
                    key={`wet-${tile.row}-${tile.col}`}
                    x={x}
                    y={y}
                    width={CELL}
                    height={CELL}
                    fill="none"
                    stroke={MARK}
                    strokeWidth="2"
                  />
                );
              })}
              {HEIGHTS.map((row, r) =>
                row.map((_, c) => {
                  const current = frame.focus?.[0] === r && frame.focus?.[1] === c;
                  const neighbor = frame.neighbor?.[0] === r && frame.neighbor?.[1] === c;
                  const start = frame.start?.[0] === r && frame.start?.[1] === c && !(frame.visited?.[r][c] ?? false);
                  if (!current && !neighbor && !start) return null;
                  const { x, y } = tileOrigin(r, c);
                  return (
                    <rect
                      key={`mark-${r}-${c}`}
                      x={x}
                      y={y}
                      width={CELL}
                      height={CELL}
                      fill="none"
                      stroke={current || start ? MARK : WAITING.stroke}
                      strokeWidth="2"
                    />
                  );
                }),
              )}
            </svg>
          </div>

          <div id="pacific-atlantic-water-flow-state-panel" className="shrink-0 border-t border-neutral-200 px-3 py-3">
            <div className="divide-y divide-neutral-200">
              <div className="flex flex-col gap-1.5" aria-live="polite">
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em]" style={{ color: TONES[kind].badgeText }}>
                    {kind}
                  </span>
                  <span className="h-px flex-1" style={{ background: TONES[kind].border }} />
                </div>
                <p className="min-h-[3em] text-[13px] leading-[1.5] tracking-[0.005em] text-neutral-700 line-clamp-2">{renderNote(frame.note)}</p>
              </div>
              <div className="py-2.5">
                <GutterRow label="call">
                  <CallRow stack={frame.stack} />
                </GutterRow>
              </div>
              <div className="py-2.5">
                <GutterRow label="variables">
                  <StateVars vars={frame.vars} active={frame.active} />
                </GutterRow>
              </div>
              <div className="py-2.5">
                <OceanSection oceans={frame.oceans} changed={frame.changed.ocean} />
              </div>
              <div className="py-2.5">
                <ResultSection result={frame.result} changed={frame.changed.result} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(0)}
            disabled={index === 0 && !playing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700 disabled:cursor-default disabled:text-neutral-300"
          >
            <RotateCcw size={12} />
            Reset
          </button>
          <button
            type="button"
            onClick={() => {
              if (done) {
                setIndex(0);
                setPlaying(true);
                return;
              }
              setPlaying((value) => !value);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700"
          >
            {playing && !done ? <Pause size={12} /> : <Play size={12} />}
            {done ? "Replay" : playing ? "Pause" : "Play"}
          </button>
        </div>
        <span className="text-[12px] tabular-nums text-neutral-500">
          {index + 1} / {FRAMES.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            disabled={playing || index === 0}
            className="inline-flex cursor-pointer items-center rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700 disabled:cursor-default disabled:text-neutral-300"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            disabled={playing || done}
            className="inline-flex cursor-pointer items-center rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1.5 text-[12px] font-medium leading-none text-indigo-700 disabled:cursor-default disabled:border-neutral-200 disabled:bg-white disabled:text-neutral-300"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

function CallRow({ stack }: { stack: string[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLSpanElement>(null);
  const current = stack[stack.length - 1] ?? "";

  useEffect(() => {
    const chip = activeRef.current;
    const scroller = scrollerRef.current;
    if (!chip || !scroller) return;
    const chipRect = chip.getBoundingClientRect();
    const scrollerRect = scroller.getBoundingClientRect();
    if (chipRect.left < scrollerRect.left) scroller.scrollLeft -= scrollerRect.left - chipRect.left + 4;
    else if (chipRect.right > scrollerRect.right) scroller.scrollLeft += chipRect.right - scrollerRect.right + 4;
  }, [current, stack.length]);

  return (
    <div ref={scrollerRef} className="flex gap-0.5 overflow-x-auto [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none" }}>
      {stack.map((item, index) => {
        const active = index === stack.length - 1;
        return (
          <span
            key={`${item}-${index}`}
            ref={active ? activeRef : null}
            className={
              "shrink-0 whitespace-nowrap rounded px-1.5 py-[2px] font-mono text-[11px] " +
              (active ? "bg-indigo-50 font-semibold text-indigo-700" : "text-neutral-500")
            }
          >
            {item}
          </span>
        );
      })}
    </div>
  );
}

function GutterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr] items-center gap-x-3">
      <SectionLabel>{label}</SectionLabel>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-neutral-500">{children}</div>;
}

function renderNote(text: string): ReactNode {
  const parts = text.split("`");
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <code key={index} className="rounded-[4px] bg-neutral-100 px-1 py-[1px] font-mono text-[11.5px] font-medium text-neutral-800">
        {part}
      </code>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

function StateVars({ vars, active }: { vars: Vars; active: Array<keyof Vars> }) {
  const keys: Array<keyof Vars> = ["i", "j", "r", "c", "nr", "nc"];
  return (
    <div className="grid min-w-0 grid-cols-6 gap-1.5">
      {keys.map((key) => (
        <VarCell key={key} name={variableName(key)} value={vars[key]} active={active.includes(key)} />
      ))}
    </div>
  );
}

function VarCell({ name, value, active }: { name: string; value: number | null; active: boolean }) {
  const known = value !== null;
  return (
    <div
      className="flex h-9 min-w-0 items-center justify-between gap-1 rounded-md px-1.5"
      style={{ background: active ? "#ecfdf5" : "transparent" }}
    >
      <span className="shrink-0 font-mono text-[10px] font-medium" style={{ color: active ? "#047857" : "#737373" }}>
        {name}
      </span>
      <span className="shrink-0 text-[14px] font-bold leading-none" style={{ color: !known ? "#d4d4d8" : active ? "#047857" : "#171717" }}>
        {known ? value : "—"}
      </span>
    </div>
  );
}

function OceanSection({ oceans, changed }: { oceans: [boolean, boolean] | null; changed: 0 | 1 | "both" | null }) {
  const labels = ["Pacific", "Atlantic"];
  return (
    <div className="grid items-center gap-x-3 gap-y-1" style={{ gridTemplateColumns: "4.5rem repeat(2, minmax(4.5rem, 1fr))" }}>
      <SectionLabel>oceans</SectionLabel>
      {[0, 1].map((index) => {
        const value = oceans ? oceans[index] : null;
        const wrote = changed === index || changed === "both";
        const answer = value === true;
        return (
          <div
            key={labels[index]}
            className="flex h-9 items-center justify-center rounded-md border font-mono text-[12px] font-bold"
            style={{
              color: value === null ? "#d4d4d8" : wrote ? "#4338ca" : answer ? ROOT_TEXT : "#171717",
              background: wrote ? "#eef2ff" : answer ? "#fff7ed" : "#ffffff",
              borderColor: wrote ? "#c7d2fe" : answer ? "#fdba74" : "#e5e7eb",
            }}
          >
            {value === null ? "—" : value ? "true" : "false"}
          </div>
        );
      })}
      <div />
      {labels.map((label) => (
        <div key={label} className="text-center font-mono text-[10px] text-neutral-400">
          {label}
        </div>
      ))}
    </div>
  );
}

function ResultSection({ result, changed }: { result: Cell[] | null; changed: number | null }) {
  return (
    <GutterRow label="result">
      {result === null ? (
        <span className="font-mono text-[13px] text-neutral-300">—</span>
      ) : result.length === 0 ? (
        <span className="font-mono text-[12px] text-neutral-400">[]</span>
      ) : (
        <div className="flex flex-wrap gap-1">
          {result.map((cell, index) => {
            const wrote = changed === index;
            return (
              <span
                key={`${cell[0]}-${cell[1]}`}
                className="rounded-md border px-1.5 py-[3px] font-mono text-[11px] font-semibold"
                style={{
                  color: wrote ? "#4338ca" : ROOT_TEXT,
                  background: wrote ? "#eef2ff" : "#fff7ed",
                  borderColor: wrote ? "#c7d2fe" : "#fdba74",
                }}
              >
                {cellName(cell[0], cell[1])}
              </span>
            );
          })}
        </div>
      )}
    </GutterRow>
  );
}
