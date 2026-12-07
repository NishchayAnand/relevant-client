"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from "react";
import { GripVertical, Maximize2, Minimize2, Pause, Play, RotateCcw } from "lucide-react";
import { LanguageMenu, type Language } from "./dijkstra-code-visualizer";

const LABEL = ["A", "B", "C", "D", "E", "F", "G", "H"];
const N = LABEL.length;
const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";
const ROOT = "#f97316";
const ROOT_TEXT = "#c2410c";

type Kind = "Setup" | "Find" | "Link" | "Union" | "Check";

const TONES: Record<Kind, { badge: string; badgeText: string; bg: string; border: string; note: string }> = {
  Setup: { badge: "#e5e7eb", badgeText: "#475569", bg: "#f8fafc", border: "#e2e8f0", note: "#334155" },
  Find:  { badge: "#d1fae5", badgeText: "#047857", bg: "#f0fdf4", border: "#bbf7d0", note: "#166534" },
  Link:  { badge: "#ffedd5", badgeText: "#c2410c", bg: "#fff7ed", border: "#fed7aa", note: "#9a3412" },
  Union: { badge: "#e0e7ff", badgeText: "#4338ca", bg: "#eef2ff", border: "#c7d2fe", note: "#3730a3" },
  Check: { badge: "#ede9fe", badgeText: "#6d28d9", bg: "#f5f3ff", border: "#ddd6fe", note: "#5b21b6" },
};
const SPLIT_MIN = 32;
const SPLIT_MAX = 68;

const JAVA = [
  "class DSU {",
  "",
  "    int[] parent;",
  "    int[] size;",
  "",
  "    // Initialize DSU with n independent sets.",
  "    DSU(int n) {",
  "        parent = new int[n];",
  "        size = new int[n];",
  "",
  "        for (int i = 0; i < n; i++) {",
  "            // Initially, every vertex is its own parent.",
  "            // Each vertex represents an independent set.",
  "            parent[i] = i;",
  "",
  "            // Every set initially contains exactly one vertex.",
  "            size[i] = 1;",
  "        }",
  "    }",
  "",
  "    // Find the representative (root) of the set containing x.",
  "    int find(int x) {",
  "",
  "        // Base case: A vertex is the root if it is its own parent.",
  "        if (parent[x] == x) {",
  "            return x;",
  "        }",
  "",
  "        // Path Compression:",
  "        // Recursively find the root and make x point directly to it.",
  "        parent[x] = find(parent[x]);",
  "",
  "        return parent[x];",
  "    }",
  "",
  "    // Merge the sets containing x and y.",
  "    void union(int x, int y) {",
  "",
  "        // Find the representatives of both sets.",
  "        int rootX = find(x);",
  "        int rootY = find(y);",
  "",
  "        // If both vertices already belong to the same set,",
  "        // no merging is required.",
  "        if (rootX == rootY) {",
  "            return;",
  "        }",
  "",
  "        // Union by Size:",
  "        // Attach the smaller tree under the larger tree.",
  "        if (size[rootX] < size[rootY]) {",
  "",
  "            parent[rootX] = rootY;",
  "",
  "            // Update the size of the new root.",
  "            size[rootY] += size[rootX];",
  "",
  "        } else {",
  "",
  "            parent[rootY] = rootX;",
  "",
  "            // Update the size of the new root.",
  "            size[rootX] += size[rootY];",
  "        }",
  "    }",
  "",
  "    // Check whether x and y belong to the same component.",
  "    boolean connected(int x, int y) {",
  "        return find(x) == find(y);",
  "    }",
  "}",
];

const PYTHON = [
  "class DSU:",
  "",
  "    def __init__(self, n):",
  "        # Initialize DSU with n independent sets.",
  "        self.parent = [None] * n",
  "        self.size = [None] * n",
  "",
  "        for i in range(n):",
  "            # Initially, every vertex is its own parent.",
  "            # Each vertex represents an independent set.",
  "            self.parent[i] = i",
  "",
  "            # Every set initially contains exactly one vertex.",
  "            self.size[i] = 1",
  "",
  "    # Find the representative (root) of the set containing x.",
  "    def find(self, x):",
  "",
  "        # Base case: A vertex is the root if it is its own parent.",
  "        if self.parent[x] == x:",
  "            return x",
  "",
  "        # Path Compression:",
  "        # Recursively find the root and make x point directly to it.",
  "        self.parent[x] = self.find(self.parent[x])",
  "",
  "        return self.parent[x]",
  "",
  "    # Merge the sets containing x and y.",
  "    def union(self, x, y):",
  "",
  "        # Find the representatives of both sets.",
  "        root_x = self.find(x)",
  "        root_y = self.find(y)",
  "",
  "        # If both vertices already belong to the same set,",
  "        # no merging is required.",
  "        if root_x == root_y:",
  "            return",
  "",
  "        # Union by Size:",
  "        # Attach the smaller tree under the larger tree.",
  "        if self.size[root_x] < self.size[root_y]:",
  "",
  "            self.parent[root_x] = root_y",
  "",
  "            # Update the size of the new root.",
  "            self.size[root_y] += self.size[root_x]",
  "",
  "        else:",
  "",
  "            self.parent[root_y] = root_x",
  "",
  "            # Update the size of the new root.",
  "            self.size[root_x] += self.size[root_y]",
  "",
  "    # Check whether x and y belong to the same component.",
  "    def connected(self, x, y):",
  "        return self.find(x) == self.find(y)",
];

type Mark =
  | "ctor"
  | "alloc-parent"
  | "alloc-size"
  | "init-for"
  | "parent-self"
  | "size-one"
  | "find-if"
  | "find-return-root"
  | "find-call"
  | "find-assign"
  | "find-return"
  | "union-sig"
  | "root-x"
  | "root-y"
  | "same-if"
  | "same-return"
  | "size-if"
  | "link-x"
  | "grow-y"
  | "link-y"
  | "grow-x"
  | "connected-sig"
  | "connected-return";

type Vars = {
  i: number | null;
  x: number | null;
  y: number | null;
  rootX: number | null;
  rootY: number | null;
};

type Change = { parent: number | null; size: number | null };

type Frame = {
  marks: Mark[];
  call: string;
  note: string;
  parent: Array<number | null> | null;
  size: Array<number | null> | null;
  focus: number | null;
  vars: Vars;
  active: Array<keyof Vars>;
  changed: Change | null;
};

const CODE: Record<Language, string[]> = { java: JAVA, python: PYTHON };

function locate(code: string[], snippet: string, exact = false) {
  const index = code.findIndex((line) => (exact ? line.trim() === snippet : line.includes(snippet)));
  if (index < 0) throw new Error(`Missing code line: ${snippet}`);
  return index + 1;
}

const LINE: Record<Language, Record<Mark, number>> = {
  java: {
    ctor: locate(JAVA, "DSU(int n)"),
    "alloc-parent": locate(JAVA, "parent = new int[n]"),
    "alloc-size": locate(JAVA, "size = new int[n]"),
    "init-for": locate(JAVA, "for (int i = 0; i < n; i++)"),
    "parent-self": locate(JAVA, "parent[i] = i"),
    "size-one": locate(JAVA, "size[i] = 1"),
    "find-if": locate(JAVA, "if (parent[x] == x)"),
    "find-return-root": locate(JAVA, "return x;"),
    "find-call": locate(JAVA, "parent[x] = find(parent[x])"),
    "find-assign": locate(JAVA, "parent[x] = find(parent[x])"),
    "find-return": locate(JAVA, "return parent[x];"),
    "union-sig": locate(JAVA, "void union(int x, int y)"),
    "root-x": locate(JAVA, "int rootX = find(x)"),
    "root-y": locate(JAVA, "int rootY = find(y)"),
    "same-if": locate(JAVA, "if (rootX == rootY)"),
    "same-return": locate(JAVA, "return;"),
    "size-if": locate(JAVA, "if (size[rootX] < size[rootY])"),
    "link-x": locate(JAVA, "parent[rootX] = rootY"),
    "grow-y": locate(JAVA, "size[rootY] += size[rootX]"),
    "link-y": locate(JAVA, "parent[rootY] = rootX"),
    "grow-x": locate(JAVA, "size[rootX] += size[rootY]"),
    "connected-sig": locate(JAVA, "boolean connected(int x, int y)"),
    "connected-return": locate(JAVA, "return find(x) == find(y)"),
  },
  python: {
    ctor: locate(PYTHON, "def __init__(self, n)"),
    "alloc-parent": locate(PYTHON, "self.parent = [None] * n"),
    "alloc-size": locate(PYTHON, "self.size = [None] * n"),
    "init-for": locate(PYTHON, "for i in range(n)"),
    "parent-self": locate(PYTHON, "self.parent[i] = i"),
    "size-one": locate(PYTHON, "self.size[i] = 1"),
    "find-if": locate(PYTHON, "if self.parent[x] == x"),
    "find-return-root": locate(PYTHON, "return x"),
    "find-call": locate(PYTHON, "self.parent[x] = self.find(self.parent[x])"),
    "find-assign": locate(PYTHON, "self.parent[x] = self.find(self.parent[x])"),
    "find-return": locate(PYTHON, "return self.parent[x]"),
    "union-sig": locate(PYTHON, "def union(self, x, y)"),
    "root-x": locate(PYTHON, "root_x = self.find(x)"),
    "root-y": locate(PYTHON, "root_y = self.find(y)"),
    "same-if": locate(PYTHON, "if root_x == root_y"),
    "same-return": locate(PYTHON, "return", true),
    "size-if": locate(PYTHON, "if self.size[root_x] < self.size[root_y]"),
    "link-x": locate(PYTHON, "self.parent[root_x] = root_y"),
    "grow-y": locate(PYTHON, "self.size[root_y] += self.size[root_x]"),
    "link-y": locate(PYTHON, "self.parent[root_y] = root_x"),
    "grow-x": locate(PYTHON, "self.size[root_x] += self.size[root_y]"),
    "connected-sig": locate(PYTHON, "def connected(self, x, y)"),
    "connected-return": locate(PYTHON, "return self.find(x) == self.find(y)"),
  },
};

function name(index: number) {
  return LABEL[index];
}

function emptyVars(): Vars {
  return { i: null, x: null, y: null, rootX: null, rootY: null };
}

const FRAMES: Frame[] = (() => {
  const frames: Frame[] = [];
  let parent: Array<number | null> | null = null;
  let size: Array<number | null> | null = null;
  let vars = emptyVars();
  let call = "DSU(8)";

  function snap(
    marks: Mark[],
    note: string,
    focus: number | null,
    active: Array<keyof Vars>,
    changed: Change | null,
  ) {
    frames.push({
      marks,
      call,
      note,
      parent: parent ? [...parent] : null,
      size: size ? [...size] : null,
      focus,
      vars: { ...vars },
      active,
      changed,
    });
  }

  snap(["ctor"], "Build a `DSU` covering `A` through `H` — eight vertices, each its own set.", null, [], null);
  parent = Array(N).fill(null);
  snap(["alloc-parent"], "`parent` is allocated with one slot per vertex; the loop still needs to fill it in.", null, [], null);
  size = Array(N).fill(null);
  snap(["alloc-size"], "`size` is allocated with one slot per vertex; the loop still needs to fill it in.", null, [], null);

  for (let i = 0; i < N; i++) {
    vars = { ...vars, i };
    parent[i] = i;
    size[i] = 1;
    snap(
      ["init-for", "parent-self", "size-one"],
      `Make \`${name(i)}\` its own root: \`parent[${name(i)}] = ${name(i)}\` and \`size[${name(i)}] = 1\`.`,
      i,
      ["i"],
      { parent: i, size: i },
    );
  }
  vars = emptyVars();

  function find(x: number): number {
    vars = { ...vars, x };
    const previous = parent![x] as number;
    if (previous === x) {
      snap(
        ["find-if", "find-return-root"],
        `\`parent[${name(x)}] = ${name(x)}\`, so \`${name(x)}\` is already a root — return it.`,
        x,
        ["x"],
        null,
      );
      return x;
    }
    snap(
      ["find-call"],
      `\`${name(x)}\` is not a root; recurse with \`find(parent[${name(x)}])\` = \`find(${name(previous)})\`.`,
      x,
      ["x"],
      null,
    );
    const root = find(previous);
    vars = { ...vars, x };
    parent![x] = root;
    const moved = previous !== root;
    snap(
      ["find-assign"],
      moved
        ? `Path compression: point \`${name(x)}\` straight at the root with \`parent[${name(x)}] = ${name(root)}\`.`
        : `\`parent[${name(x)}]\` already points at the root \`${name(root)}\`; nothing to rewrite.`,
      x,
      ["x"],
      moved ? { parent: x, size: null } : null,
    );
    snap(["find-return"], `\`find(${name(x)})\` returns the root \`${name(root)}\`.`, x, ["x"], null);
    return root;
  }

  function union(a: number, b: number) {
    call = `union(${name(a)}, ${name(b)})`;
    vars = { i: null, x: a, y: b, rootX: null, rootY: null };
    snap(
      ["union-sig"],
      `\`union(${name(a)}, ${name(b)})\` merges the two sets by linking their roots.`,
      null,
      ["x", "y"],
      null,
    );
    const rootX = find(a);
    vars = { i: null, x: a, y: b, rootX, rootY: null };
    snap(["root-x"], `\`find(${name(a)})\` returns \`${name(rootX)}\`; save it in \`rootX\`.`, rootX, ["rootX"], null);
    const rootY = find(b);
    vars = { i: null, x: a, y: b, rootX, rootY };
    snap(["root-y"], `\`find(${name(b)})\` returns \`${name(rootY)}\`; save it in \`rootY\`.`, rootY, ["rootY"], null);
    snap(
      ["same-if"],
      rootX === rootY
        ? `Both roots are \`${name(rootX)}\` — \`${name(a)}\` and \`${name(b)}\` are already in the same set.`
        : `Roots differ: \`rootX = ${name(rootX)}\` and \`rootY = ${name(rootY)}\`, so the two trees must be merged.`,
      null,
      ["rootX", "rootY"],
      null,
    );
    if (rootX === rootY) {
      snap(
        ["same-return"],
        "Already in one set, so `union` returns early without touching `parent` or `size`.",
        null,
        ["rootX", "rootY"],
        null,
      );
      return;
    }
    const sizeX = size![rootX] as number;
    const sizeY = size![rootY] as number;
    snap(
      ["size-if"],
      `Compare tree sizes: \`size[${name(rootX)}] = ${sizeX}\` and \`size[${name(rootY)}] = ${sizeY}\`.`,
      null,
      ["rootX", "rootY"],
      null,
    );
    if (sizeX < sizeY) {
      parent![rootX] = rootY;
      snap(
        ["link-x"],
        `\`${name(rootX)}\`'s tree is smaller; attach it under \`${name(rootY)}\` with \`parent[${name(rootX)}] = ${name(rootY)}\`.`,
        rootX,
        ["rootX"],
        { parent: rootX, size: null },
      );
      size![rootY] = sizeY + sizeX;
      snap(
        ["grow-y"],
        `Merged tree now has \`${sizeY + sizeX}\` vertices: \`size[${name(rootY)}] = ${sizeY + sizeX}\`.`,
        rootY,
        ["rootY"],
        { parent: null, size: rootY },
      );
      return;
    }
    parent![rootY] = rootX;
    snap(
      ["link-y"],
      `\`${name(rootX)}\`'s tree is larger; attach \`${name(rootY)}\` under it with \`parent[${name(rootY)}] = ${name(rootX)}\`.`,
      rootY,
      ["rootY"],
      { parent: rootY, size: null },
    );
    size![rootX] = sizeX + sizeY;
    snap(
      ["grow-x"],
      `Merged tree now has \`${sizeX + sizeY}\` vertices: \`size[${name(rootX)}] = ${sizeX + sizeY}\`.`,
      rootX,
      ["rootX"],
      { parent: null, size: rootX },
    );
  }

  function connected(a: number, b: number) {
    call = `connected(${name(a)}, ${name(b)})`;
    vars = { i: null, x: a, y: b, rootX: null, rootY: null };
    snap(
      ["connected-sig"],
      `\`connected(${name(a)}, ${name(b)})\` compares the roots of \`${name(a)}\` and \`${name(b)}\`.`,
      null,
      ["x", "y"],
      null,
    );
    const left = find(a);
    vars = { ...vars, x: a, y: b };
    const right = find(b);
    vars = { ...vars, x: a, y: b };
    snap(
      ["connected-return"],
      left === right
        ? `Both \`find\` calls return \`${name(left)}\`, so \`connected\` returns \`true\`.`
        : `\`find(${name(a)}) = ${name(left)}\` but \`find(${name(b)}) = ${name(right)}\` — different roots, so \`connected\` returns \`false\`.`,
      null,
      ["x", "y"],
      null,
    );
    return left === right;
  }

  union(0, 1);
  union(0, 2);
  union(3, 4);
  union(5, 6);
  union(5, 7);
  const apart = connected(2, 7);
  union(4, 0);
  union(1, 4);
  union(0, 5);
  const together = connected(7, 2);
  const last = frames[frames.length - 1];
  if (
    last.parent?.join(",") !== "0,0,0,0,0,0,5,0" ||
    last.size?.join(",") !== "8,1,1,2,1,3,1,1" ||
    apart ||
    !together
  ) {
    throw new Error(`DSU dry run ended in an unexpected state: ${last.parent?.join(",")} ${last.size?.join(",")}`);
  }
  return frames;
})();

function colorize(text: string, language: Language): ReactNode {
  const commentAt = text.indexOf(language === "python" ? "#" : "//");
  const code = commentAt >= 0 ? text.slice(0, commentAt) : text;
  const comment = commentAt >= 0 ? text.slice(commentAt) : "";
  const keywords =
    language === "python"
      ? /\b(class|def|if|else|for|in|return)\b/g
      : /\b(class|int|void|boolean|if|else|for|new|return)\b/g;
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

function variableName(key: keyof Vars, language: Language) {
  if (language === "java") return key;
  if (key === "rootX") return "root_x";
  if (key === "rootY") return "root_y";
  return key;
}

function pointer(from: { x: number; y: number }, to: { x: number; y: number }, toRoot: boolean) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const endGap = toRoot ? 20 : 15;
  return {
    x1: from.x + (dx / length) * 8,
    y1: from.y + (dy / length) * 8,
    x2: to.x - (dx / length) * endGap,
    y2: to.y - (dy / length) * endGap,
  };
}

function layout(parent: Array<number | null>) {
  const kids: number[][] = Array.from({ length: N }, () => []);
  const roots: number[] = [];
  for (let index = 0; index < N; index++) {
    const value = parent[index];
    if (value === null) continue;
    if (value === index) roots.push(index);
    else kids[value].push(index);
  }
  const pos: Array<{ x: number; y: number } | null> = Array(N).fill(null);
  const unit = 64;
  function width(index: number): number {
    if (kids[index].length === 0) return 1;
    return kids[index].reduce((sum, child) => sum + width(child), 0);
  }
  function place(index: number, left: number, y: number) {
    const span = width(index);
    pos[index] = { x: left + (span * unit) / 2, y };
    let cursor = left;
    for (const child of kids[index]) {
      place(child, cursor, y + 82);
      cursor += width(child) * unit;
    }
  }
  let cursor = 0;
  for (const root of roots) {
    place(root, cursor, 52);
    cursor += width(root) * unit + 20;
  }
  const placed = pos.filter((point): point is { x: number; y: number } => point !== null);
  if (placed.length === 0) return { pos, width: 520, height: 220 };
  const minX = Math.min(...placed.map((point) => point.x));
  const maxX = Math.max(...placed.map((point) => point.x));
  const maxY = Math.max(...placed.map((point) => point.y));
  const shift = 48 - minX;
  return {
    pos: pos.map((point) => (point ? { x: point.x + shift, y: point.y } : null)),
    width: Math.max(520, maxX + shift + 56),
    height: Math.max(220, maxY + 56),
  };
}

function badge(marks: Mark[]): Kind {
  if (marks.some((mark) => mark.startsWith("find"))) return "Find";
  if (marks.some((mark) => mark === "link-x" || mark === "link-y" || mark === "grow-x" || mark === "grow-y")) return "Link";
  if (marks.some((mark) => mark === "union-sig" || mark === "root-x" || mark === "root-y" || mark === "same-if" || mark === "same-return" || mark === "size-if")) {
    return "Union";
  }
  if (marks.some((mark) => mark.startsWith("connected"))) return "Check";
  return "Setup";
}

export default function DsuImplementationVisualizer() {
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
  const activeLines = frame.marks.map((mark) => LINE[language][mark]);
  const tree = frame.parent ? layout(frame.parent) : { pos: Array(N).fill(null), width: 520, height: 220 };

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
    const lines = FRAMES[index].marks.map((mark) => LINE[language][mark]);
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

  const kind = badge(frame.marks);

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
        style={{ "--dsu-split": `${split}%` } as CSSProperties}
        className={`flex min-h-0 flex-col min-[720px]:flex-row ${fullscreen ? "flex-1" : "min-[720px]:h-[720px]"}`}
      >
        <div
          ref={scrollerRef}
          className="max-h-[280px] min-h-0 overflow-auto bg-neutral-50 min-[720px]:max-h-none min-[720px]:w-[var(--dsu-split)] min-[720px]:shrink-0"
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
            <svg viewBox={`0 0 ${tree.width} ${tree.height}`} className="block h-full w-full" role="img" aria-label={`${frame.call}. ${frame.note}`}>
              <rect width={tree.width} height={tree.height} fill="#eef1f4" />
              <defs>
                <marker id="dsu-code-arrow-gray" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0 0 L8 4 L0 8 Z" fill="#a1a1aa" />
                </marker>
                <marker id="dsu-code-arrow-orange" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0 0 L8 4 L0 8 Z" fill={ROOT} />
                </marker>
              </defs>
              {frame.parent
                ? LABEL.map((label, node) => {
                    const from = tree.pos[node];
                    const parentIndex = frame.parent?.[node];
                    if (!from || parentIndex === null || parentIndex === undefined || parentIndex === node) return null;
                    const to = tree.pos[parentIndex];
                    if (!to) return null;
                    const line = pointer(from, to, frame.parent?.[parentIndex] === parentIndex);
                    const fresh = frame.changed?.parent === node;
                    return (
                      <line
                        key={`${label}-${parentIndex}`}
                        x1={line.x1}
                        y1={line.y1}
                        x2={line.x2}
                        y2={line.y2}
                        stroke={fresh ? ROOT : "#c4c4c8"}
                        strokeWidth="2.75"
                        strokeLinecap="round"
                        markerEnd={fresh ? "url(#dsu-code-arrow-orange)" : "url(#dsu-code-arrow-gray)"}
                      />
                    );
                  })
                : null}
              {LABEL.map((label, node) => {
                const point = tree.pos[node];
                if (!point) return null;
                const isRoot = frame.parent?.[node] === node;
                const current = frame.focus === node;
                const hasChild = frame.parent?.some((value, index) => index !== node && value === node) ?? false;
                const labelX = isRoot || !hasChild ? point.x : point.x + 16;
                const labelY = isRoot ? point.y - 16 : hasChild ? point.y + 4 : point.y + 22;
                const anchor = isRoot || !hasChild ? "middle" : "start";
                return (
                  <g key={label}>
                    {current ? <circle cx={point.x} cy={point.y} r={isRoot ? 16 : 13} fill="none" stroke="#10b981" strokeWidth="1.75" /> : null}
                    {isRoot ? <circle cx={point.x} cy={point.y} r="11" fill="none" stroke={ROOT} strokeWidth="1.75" /> : null}
                    <circle cx={point.x} cy={point.y} r="6" fill={isRoot ? ROOT : "#4f46e5"} />
                    <circle cx={point.x} cy={point.y} r="2.2" fill="#ffffff" />
                    {isRoot ? (
                      <text x={point.x} y={point.y - 32} textAnchor="middle" fontFamily={FONT} fontSize="11" fontWeight="700" fill={current ? "#047857" : ROOT_TEXT}>
                        root
                      </text>
                    ) : null}
                    <text
                      x={labelX}
                      y={labelY}
                      textAnchor={anchor}
                      fontFamily={FONT}
                      fontSize="15"
                      fontWeight="600"
                      fill={current ? "#047857" : isRoot ? ROOT_TEXT : "#171717"}
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div id="dsu-state-panel" className="shrink-0 border-t border-neutral-200 px-3 py-3">
            <div className="divide-y divide-neutral-200">
              <div className="flex flex-col gap-1.5 pb-2.5" aria-live="polite">
                <div className="flex items-center gap-2">
                  <span
                    className="text-[10.5px] font-semibold uppercase tracking-[0.1em]"
                    style={{ color: TONES[kind].badgeText }}
                  >
                    {kind}
                  </span>
                  <span className="h-px flex-1" style={{ background: TONES[kind].border }} />
                </div>
                <p className="min-h-[3em] text-[13px] leading-[1.5] tracking-[0.005em] text-neutral-700 line-clamp-2">
                  {renderNote(frame.note)}
                </p>
              </div>
              <div className="py-2.5">
                <GutterRow label="input">
                  <InputRow call={frame.call} />
                </GutterRow>
              </div>
              <div className="py-2.5">
                <GutterRow label="variables">
                  <StateVars vars={frame.vars} active={frame.active} parent={frame.parent} language={language} />
                </GutterRow>
              </div>
              <div className="py-2.5">
                <ArraySection
                  label="parent"
                  values={frame.parent}
                  focus={frame.focus}
                  changed={frame.changed?.parent ?? null}
                  rootsFrom={frame.parent}
                  showHeader
                  showFooter
                  highlightRoots
                  renderValue={(v) => LABEL[v]}
                />
              </div>
              <div className="py-2.5">
                <ArraySection
                  label="size"
                  values={frame.size}
                  focus={frame.focus}
                  changed={frame.changed?.size ?? null}
                  rootsFrom={frame.parent}
                  showHeader={false}
                  showFooter
                  highlightRoots={false}
                  renderValue={(v) => String(v)}
                />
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

const INPUTS = FRAMES.reduce<string[]>((list, frame) => {
  if (list[list.length - 1] !== frame.call) list.push(frame.call);
  return list;
}, []);

function InputRow({ call }: { call: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLSpanElement>(null);
  const current = INPUTS.indexOf(call);

  useEffect(() => {
    const chip = activeRef.current;
    const scroller = scrollerRef.current;
    if (!chip || !scroller) return;
    const chipRect = chip.getBoundingClientRect();
    const scrollerRect = scroller.getBoundingClientRect();
    if (chipRect.left < scrollerRect.left) scroller.scrollLeft -= scrollerRect.left - chipRect.left + 4;
    else if (chipRect.right > scrollerRect.right) scroller.scrollLeft += chipRect.right - scrollerRect.right + 4;
  }, [call]);

  return (
    <div
      ref={scrollerRef}
      className="flex gap-0.5 overflow-x-auto [&::-webkit-scrollbar]:hidden"
      style={{ scrollbarWidth: "none" }}
    >
      {INPUTS.map((item, index) => {
        const active = index === current;
        const done = index < current;
        return (
          <span
            key={item}
            ref={active ? activeRef : null}
            className={
              "shrink-0 whitespace-nowrap rounded px-1.5 py-[2px] font-mono text-[11px] " +
              (active
                ? "bg-indigo-50 font-semibold text-indigo-700"
                : done
                ? "text-neutral-500"
                : "text-neutral-300")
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
  return (
    <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
      {children}
    </div>
  );
}

function renderNote(text: string): ReactNode {
  const parts = text.split("`");
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <code
        key={index}
        className="rounded-[4px] bg-neutral-100 px-1 py-[1px] font-mono text-[11.5px] font-medium text-neutral-800"
      >
        {part}
      </code>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

function StateVars({
  vars,
  active,
  parent,
  language,
}: {
  vars: Vars;
  active: Array<keyof Vars>;
  parent: Array<number | null> | null;
  language: Language;
}) {
  return (
    <div
      className="grid min-w-0 items-stretch gap-1.5"
      style={{ gridTemplateColumns: "minmax(0, 0.7fr) 1px minmax(0, 2fr) 1px minmax(0, 2fr)" }}
    >
      <VarCell varKey="i" value={vars.i} active={active.includes("i")} parent={parent} language={language} />
      <div className="bg-neutral-200" />
      <VarPair from="x" to="rootX" vars={vars} active={active} parent={parent} language={language} />
      <div className="bg-neutral-200" />
      <VarPair from="y" to="rootY" vars={vars} active={active} parent={parent} language={language} />
    </div>
  );
}

function VarPair({
  from,
  to,
  vars,
  active,
  parent,
  language,
}: {
  from: "x" | "y";
  to: "rootX" | "rootY";
  vars: Vars;
  active: Array<keyof Vars>;
  parent: Array<number | null> | null;
  language: Language;
}) {
  const linked = vars[to] !== null;
  return (
    <div className="flex min-w-0 flex-1 items-stretch gap-1">
      <VarCell varKey={from} value={vars[from]} active={active.includes(from)} parent={parent} language={language} />
      <span
        className="flex w-2.5 shrink-0 items-center justify-center text-[11px]"
        style={{ color: linked ? "#c2410c" : "#d4d4d8" }}
        aria-hidden="true"
      >
        →
      </span>
      <VarCell varKey={to} value={vars[to]} active={active.includes(to)} parent={parent} language={language} />
    </div>
  );
}

function VarCell({
  varKey,
  value,
  active,
  parent,
  language,
}: {
  varKey: keyof Vars;
  value: number | null;
  active: boolean;
  parent: Array<number | null> | null;
  language: Language;
}) {
  const known = value !== null;
  const isRoot = known && parent?.[value] === value;
  const labelColor = active ? "#047857" : isRoot ? ROOT_TEXT : "#737373";
  return (
    <div
      className="flex h-9 min-w-0 flex-1 items-center justify-between gap-1 rounded-md px-1.5"
      style={{
        background: active ? "#ecfdf5" : isRoot ? "#fff7ed" : "transparent",
      }}
    >
      <span className="shrink-0 font-mono text-[10px] font-medium" style={{ color: labelColor }}>
        {variableName(varKey, language)}
      </span>
      <span
        className="shrink-0 text-[14px] font-bold leading-none"
        style={{ color: !known ? "#d4d4d8" : active ? "#047857" : isRoot ? ROOT_TEXT : "#171717" }}
      >
        {known ? name(value) : "—"}
      </span>
    </div>
  );
}

function ArraySection({
  label,
  values,
  focus,
  changed,
  rootsFrom,
  showHeader,
  showFooter,
  highlightRoots,
  renderValue,
}: {
  label: string;
  values: Array<number | null> | null;
  focus: number | null;
  changed: number | null;
  rootsFrom: Array<number | null> | null;
  showHeader: boolean;
  showFooter: boolean;
  highlightRoots: boolean;
  renderValue: (value: number) => string;
}) {
  const n = LABEL.length;
  const vals: Array<number | null> = values ?? Array<number | null>(n).fill(null);
  const gridStyle = {
    gridTemplateColumns: `4.5rem repeat(${n}, minmax(1.7rem, 1fr))`,
  } as const;
  return (
    <div className="grid items-center gap-x-3 gap-y-1" style={gridStyle}>
      {showHeader ? (
        <>
          <div />
          {Array.from({ length: n }, (_, node) => {
            const current = focus === node;
            const rootCell = rootsFrom?.[node] === node;
            return (
              <div
                key={`h-${node}`}
                className="text-center text-[12px] font-semibold"
                style={{ color: current ? "#047857" : rootCell ? ROOT_TEXT : "#525252" }}
              >
                {LABEL[node]}
              </div>
            );
          })}
        </>
      ) : null}
      <SectionLabel>{label}</SectionLabel>
      {vals.map((value, node) => (
        <ArrayCell
          key={`c-${node}`}
          display={value === null ? "—" : renderValue(value)}
          unset={value === null}
          current={focus === node}
          wrote={changed === node}
          rootCell={highlightRoots && value === node}
        />
      ))}
      {showFooter ? (
        <>
          <div />
          {Array.from({ length: n }, (_, node) => {
            const current = focus === node;
            return (
              <div
                key={`f-${node}`}
                className="text-center font-mono text-[10px]"
                style={{ color: current ? "#10b981" : "#a3a3a3" }}
              >
                {node}
              </div>
            );
          })}
        </>
      ) : null}
    </div>
  );
}

function ArrayCell({
  display,
  unset,
  current,
  wrote,
  rootCell,
}: {
  display: string;
  unset: boolean;
  current: boolean;
  wrote: boolean;
  rootCell: boolean;
}) {
  return (
    <div
      className="flex h-9 items-center justify-center rounded-md border font-mono text-[13px] font-bold"
      style={{
        color: unset ? "#d4d4d8" : wrote ? "#4338ca" : rootCell ? ROOT_TEXT : "#171717",
        background: current ? "#ecfdf5" : wrote ? "#eef2ff" : rootCell ? "#fff7ed" : "#ffffff",
        borderColor: current ? "#10b981" : wrote ? "#c7d2fe" : rootCell ? "#fdba74" : "#e5e7eb",
        boxShadow: current ? "0 0 0 2px #a7f3d0" : "none",
      }}
    >
      {display}
    </div>
  );
}
