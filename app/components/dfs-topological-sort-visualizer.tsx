"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Maximize2, Minimize2, Pause, Play, RotateCcw } from "lucide-react";
import { LanguageMenu, type Language } from "./dijkstra-code-visualizer";

const ROUTE = "#4f46e5";
const ROUTE_TEXT = "#4338ca";
const ROUTE_ACTIVE = "#3730a3";
const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";
const MONO = "var(--font-geist-mono), ui-monospace, monospace";

const TASK_IDS = [
  "account",
  "holdings",
  "quote",
  "market",
  "power",
  "limits",
  "lock",
  "risk",
  "build",
  "submit",
  "confirm",
] as const;
type TaskId = (typeof TASK_IDS)[number];

const LABEL: Record<TaskId, string> = {
  account: "Validate account",
  holdings: "Fetch holdings",
  quote: "Fetch quote",
  market: "Market status",
  power: "Buying power",
  limits: "Position limits",
  lock: "Lock symbol",
  risk: "Risk check",
  build: "Build order",
  submit: "Submit order",
  confirm: "Confirm fill",
};

const SHORT: Record<TaskId, string> = {
  account: "Account",
  holdings: "Holdings",
  quote: "Quote",
  market: "Market",
  power: "Power",
  limits: "Limits",
  lock: "Lock",
  risk: "Risk",
  build: "Build",
  submit: "Submit",
  confirm: "Confirm",
};

const STOCK_EDGES: Array<[TaskId, TaskId]> = [
  ["account", "power"],
  ["quote", "power"],
  ["account", "limits"],
  ["holdings", "limits"],
  ["market", "limits"],
  ["quote", "lock"],
  ["market", "lock"],
  ["power", "risk"],
  ["limits", "risk"],
  ["lock", "build"],
  ["risk", "submit"],
  ["build", "submit"],
  ["submit", "confirm"],
];

const BOX_W = 140;
const BOX_H = 42;
const BOX_POS: Record<TaskId, { x: number; y: number }> = {
  account: { x: 16, y: 6 },
  holdings: { x: 16, y: 54 },
  quote: { x: 16, y: 102 },
  market: { x: 16, y: 150 },
  power: { x: 204, y: 30 },
  limits: { x: 204, y: 78 },
  lock: { x: 204, y: 126 },
  risk: { x: 392, y: 54 },
  build: { x: 392, y: 126 },
  submit: { x: 580, y: 90 },
  confirm: { x: 768, y: 90 },
};

const VB = { width: 924, height: 198 };
const V = TASK_IDS.length;
const ADJ: number[][] = TASK_IDS.map(() => [] as number[]);
const EDGES: Array<[number, number]> = STOCK_EDGES.map(([from, to]) => {
  const u = TASK_IDS.indexOf(from);
  const v = TASK_IDS.indexOf(to);
  ADJ[u].push(v);
  return [u, v];
});

const SPLIT_MIN = 30;
const SPLIT_MAX = 65;

function taskName(id: number) {
  return LABEL[TASK_IDS[id]];
}

function taskShort(id: number) {
  return SHORT[TASK_IDS[id]];
}

function vertexLabel(id: number) {
  return `${id} · ${taskShort(id)}`;
}

type DfsKind =
  | "alloc_visited"
  | "alloc_stack"
  | "outer_scan"
  | "call_dfs"
  | "mark"
  | "scan"
  | "skip"
  | "recurse"
  | "push"
  | "alloc_result"
  | "pop"
  | "ret";

type DfsStep = {
  visited: boolean[];
  stack: number[];
  path: number[];
  result: number[];
  index: number;
  current: number | null;
  neighbor: number | null;
  edge: [number, number] | null;
  scanned: number | null;
  justPushed: number | null;
  justPopped: number | null;
  kind: DfsKind;
  caption: string;
  progress: string;
};

function port(id: TaskId, side: "left" | "right", shift = 0) {
  const box = BOX_POS[id];
  const y = box.y + BOX_H / 2 + shift;
  return side === "left" ? { x: box.x, y } : { x: box.x + BOX_W, y };
}

function bend(from: { x: number; y: number }, to: { x: number; y: number }) {
  const mid = (from.x + to.x) / 2;
  return `M ${from.x} ${from.y} C ${mid} ${from.y}, ${mid} ${to.y}, ${to.x} ${to.y}`;
}

function stockEdgePath(from: TaskId, to: TaskId) {
  if (to === "limits" && from === "account") return bend(port(from, "right"), port(to, "left", -8));
  if (to === "limits" && from === "holdings") return bend(port(from, "right"), port(to, "left"));
  if (to === "limits" && from === "market") return bend(port(from, "right"), port(to, "left", 8));
  if (to === "power" && from === "account") return bend(port(from, "right"), port(to, "left", -6));
  if (to === "power" && from === "quote") return bend(port(from, "right"), port(to, "left", 6));
  if (to === "lock" && from === "quote") return bend(port(from, "right"), port(to, "left", -6));
  if (to === "lock" && from === "market") return bend(port(from, "right"), port(to, "left", 6));
  if (to === "risk" && from === "power") return bend(port(from, "right"), port(to, "left", -6));
  if (to === "risk" && from === "limits") return bend(port(from, "right"), port(to, "left", 6));
  if (to === "submit" && from === "risk") return bend(port(from, "right"), port(to, "left", -6));
  if (to === "submit" && from === "build") return bend(port(from, "right"), port(to, "left", 6));
  return bend(port(from, "right"), port(to, "left"));
}

const DFS_STEPS: DfsStep[] = (() => {
  const visited = Array(V).fill(false);
  const stack: number[] = [];
  const path: number[] = [];
  const result: number[] = [];
  const steps: DfsStep[] = [];
  let index = 0;

  function push(partial: Omit<DfsStep, "visited" | "stack" | "path" | "result" | "index">) {
    steps.push({
      ...partial,
      visited: [...visited],
      stack: [...stack],
      path: [...path],
      result: [...result],
      index,
    });
  }

  push({
    current: null,
    neighbor: null,
    edge: null,
    scanned: null,
    justPushed: null,
    justPopped: null,
    kind: "alloc_visited",
    caption: "Allocate visited[]. Every task starts unvisited.",
    progress: "Allocate visited[]",
  });

  push({
    current: null,
    neighbor: null,
    edge: null,
    scanned: null,
    justPushed: null,
    justPopped: null,
    kind: "alloc_stack",
    caption: "Allocate a stack. Vertices are pushed after all of their dependents are explored.",
    progress: "Allocate the stack",
  });

  function dfs(u: number) {
    path.push(u);
    visited[u] = true;
    push({
      current: u,
      neighbor: null,
      edge: null,
      scanned: null,
      justPushed: null,
      justPopped: null,
      kind: "mark",
      caption: `Mark ${taskName(u)} as visited and begin exploring its dependents.`,
      progress: `Visit ${taskShort(u)}`,
    });

    for (const v of ADJ[u]) {
      push({
        current: u,
        neighbor: v,
        edge: [u, v],
        scanned: null,
        justPushed: null,
        justPopped: null,
        kind: "scan",
        caption: `From ${taskShort(u)}, look at dependent ${taskName(v)}.`,
        progress: `Edge ${taskShort(u)} → ${taskShort(v)}`,
      });

      if (visited[v]) {
        push({
          current: u,
          neighbor: v,
          edge: [u, v],
          scanned: null,
          justPushed: null,
          justPopped: null,
          kind: "skip",
          caption: `${taskShort(v)} is already visited, so skip this recursive call.`,
          progress: `Skip ${taskShort(v)}`,
        });
        continue;
      }

      push({
        current: u,
        neighbor: v,
        edge: [u, v],
        scanned: null,
        justPushed: null,
        justPopped: null,
        kind: "recurse",
        caption: `${taskShort(v)} is unvisited — recurse into dfs(${v}).`,
        progress: `Recurse into ${taskShort(v)}`,
      });
      dfs(v);
    }

    stack.push(u);
    push({
      current: u,
      neighbor: null,
      edge: null,
      scanned: null,
      justPushed: u,
      justPopped: null,
      kind: "push",
      caption: `All dependents of ${taskShort(u)} are done. Push ${taskShort(u)} onto the stack.`,
      progress: `Push ${taskShort(u)}`,
    });
    path.pop();
  }

  for (let i = 0; i < V; i++) {
    push({
      current: null,
      neighbor: null,
      edge: null,
      scanned: i,
      justPushed: null,
      justPopped: null,
      kind: "outer_scan",
      caption: `Outer loop checks task ${vertexLabel(i)}. visited[${i}] = ${visited[i]}.`,
      progress: `Scan ${taskShort(i)}`,
    });

    if (!visited[i]) {
      push({
        current: i,
        neighbor: null,
        edge: null,
        scanned: i,
        justPushed: null,
        justPopped: null,
        kind: "call_dfs",
        caption: `${taskShort(i)} is unvisited — start a DFS from this task.`,
        progress: `dfs(${i})`,
      });
      dfs(i);
    }
  }

  push({
    current: null,
    neighbor: null,
    edge: null,
    scanned: null,
    justPushed: null,
    justPopped: null,
    kind: "alloc_result",
    caption: "Allocate result[]. Pop the stack to reverse finishing order into a topological order.",
    progress: "Allocate result[]",
  });

  while (stack.length > 0) {
    const u = stack.pop()!;
    result[index] = u;
    index++;
    push({
      current: u,
      neighbor: null,
      edge: null,
      scanned: null,
      justPushed: null,
      justPopped: u,
      kind: "pop",
      caption: `Pop ${taskShort(u)} from the stack into result[${index - 1}].`,
      progress: `Pop ${taskShort(u)}`,
    });
  }

  push({
    current: null,
    neighbor: null,
    edge: null,
    scanned: null,
    justPushed: null,
    justPopped: null,
    kind: "ret",
    caption: `Return the execution order [${result.map(taskShort).join(", ")}].`,
    progress: "Return result",
  });

  return steps;
})();

const DFS_CODE: Record<Language, string[]> = {
  java: [
    "public int[] topologicalSort(int V, List<List<Integer>> adj) {",
    "",
    "    // Track which vertices have already been explored.",
    "    boolean[] visited = new boolean[V];",
    "    // Vertices are pushed after all dependents are explored.",
    "    Stack<Integer> stack = new Stack<>();",
    "",
    "    // Start a DFS from every unvisited vertex.",
    "    for (int i = 0; i < V; i++) {",
    "        if (!visited[i]) {",
    "            dfs(i, adj, visited, stack);",
    "        }",
    "    }",
    "",
    "    // Popping the stack reverses finishing times",
    "    // into a valid topological order.",
    "    int[] result = new int[V];",
    "    int index = 0;",
    "",
    "    while (!stack.isEmpty()) {",
    "        result[index++] = stack.pop();",
    "    }",
    "",
    "    return result;",
    "}",
    "",
    "private void dfs(",
    "        int u,",
    "        List<List<Integer>> adj,",
    "        boolean[] visited,",
    "        Stack<Integer> stack) {",
    "",
    "    // Mark u so we never start another DFS from it.",
    "    visited[u] = true;",
    "",
    "    // Recurse into every unvisited dependent of u.",
    "    for (int v : adj.get(u)) {",
    "        if (!visited[v]) {",
    "            dfs(v, adj, visited, stack);",
    "        }",
    "    }",
    "",
    "    // u finishes only after all dependents finish.",
    "    stack.push(u);",
    "}",
  ],
  python: [
    "def topological_sort(V, adj):",
    "",
    "    # Track which vertices have already been explored.",
    "    visited = [False] * V",
    "    # Vertices are pushed after all dependents are explored.",
    "    stack = []",
    "",
    "    def dfs(u):",
    "        # Mark u so we never start another DFS from it.",
    "        visited[u] = True",
    "",
    "        # Recurse into every unvisited dependent of u.",
    "        for v in adj[u]:",
    "            if not visited[v]:",
    "                dfs(v)",
    "",
    "        # u finishes only after all dependents finish.",
    "        stack.append(u)",
    "",
    "    # Start a DFS from every unvisited vertex.",
    "    for i in range(V):",
    "        if not visited[i]:",
    "            dfs(i)",
    "",
    "    # Popping the stack reverses finishing times",
    "    # into a valid topological order.",
    "    result = [0] * V",
    "    index = 0",
    "",
    "    while stack:",
    "        result[index] = stack.pop()",
    "        index += 1",
    "",
    "    return result",
  ],
};

const DFS_SNIPPETS: Record<Language, Record<DfsKind, string[]>> = {
  java: {
    alloc_visited: ["boolean[] visited = new boolean[V]"],
    alloc_stack: ["Stack<Integer> stack = new Stack<>()"],
    outer_scan: ["for (int i = 0; i < V; i++)", "if (!visited[i])"],
    call_dfs: ["dfs(i, adj, visited, stack)"],
    mark: ["visited[u] = true"],
    scan: ["for (int v : adj.get(u))"],
    skip: ["if (!visited[v])"],
    recurse: ["dfs(v, adj, visited, stack)"],
    push: ["stack.push(u)"],
    alloc_result: ["int[] result = new int[V]", "int index = 0"],
    pop: ["result[index++] = stack.pop()"],
    ret: ["return result;"],
  },
  python: {
    alloc_visited: ["visited = [False] * V"],
    alloc_stack: ["stack = []"],
    outer_scan: ["for i in range(V):", "if not visited[i]:"],
    call_dfs: ["dfs(i)"],
    mark: ["visited[u] = True"],
    scan: ["for v in adj[u]:"],
    skip: ["if not visited[v]:"],
    recurse: ["dfs(v)"],
    push: ["stack.append(u)"],
    alloc_result: ["result = [0] * V", "index = 0"],
    pop: ["result[index] = stack.pop()", "index += 1"],
    ret: ["return result"],
  },
};

const DFS_LINES = Object.fromEntries(
  (Object.keys(DFS_CODE) as Language[]).map((language) => [
    language,
    Object.fromEntries(
      (Object.keys(DFS_SNIPPETS[language]) as DfsKind[]).map((mark) => [
        mark,
        DFS_SNIPPETS[language][mark].map((snippet) => {
          // Prefer the last match for dfs(v) / dfs(i) so recurse and call_dfs differ.
          let found = -1;
          DFS_CODE[language].forEach((line, index) => {
            if (line.includes(snippet)) found = index;
          });
          if (mark === "call_dfs") {
            found = DFS_CODE[language].findIndex((line) => line.includes(snippet));
          }
          if (found === -1) throw new Error(`Missing ${language} code line: ${snippet}`);
          return found;
        }),
      ]),
    ),
  ]),
) as Record<Language, Record<DfsKind, number[]>>;

function dfsMarks(item: DfsStep): DfsKind[] {
  if (item.kind === "skip") return ["scan", "skip"];
  if (item.kind === "recurse") return ["scan", "skip", "recurse"];
  if (item.kind === "call_dfs") return ["outer_scan", "call_dfs"];
  return [item.kind];
}

function colorizeCode(text: string, language: Language): ReactNode {
  const commentAt = text.indexOf(language === "python" ? "#" : "//");
  const code = commentAt >= 0 ? text.slice(0, commentAt) : text;
  const comment = commentAt >= 0 ? text.slice(commentAt) : "";
  const keywords =
    language === "python"
      ? /\b(def|while|for|in|if|not|return|range|True|False)\b/g
      : /\b(public|private|void|int|boolean|while|for|if|new|return)\b/g;
  const parts: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = keywords.exec(code)) !== null) {
    if (match.index > last) parts.push(code.slice(last, match.index));
    parts.push(
      <span key={`${match.index}-${match[0]}`} style={{ color: ROUTE }}>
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

function statusOf(kind: DfsKind) {
  if (kind === "mark" || kind === "push" || kind === "pop") return "process";
  if (kind === "recurse" || kind === "call_dfs") return "recurse";
  if (kind === "scan" || kind === "skip" || kind === "outer_scan") return "scan";
  if (kind === "ret") return "done";
  return "setup";
}

export function DfsTopologicalSortVisualizer() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [language, setLanguage] = useState<Language>("java");
  const scrollerRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const splitRef = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(44);
  const [resizing, setResizing] = useState(false);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const snap = DFS_STEPS[step];
  const done = step === DFS_STEPS.length - 1;
  const activeLines = dfsMarks(snap).flatMap((mark) => DFS_LINES[language][mark]);
  const status = statusOf(snap.kind);
  const visitedSet = new Set(snap.visited.flatMap((value, id) => (value ? [id] : [])));
  const pathSet = new Set(snap.path);
  const stacked = new Set(snap.stack);
  const ordered = new Set(snap.result.slice(0, snap.index));
  const hot = status === "process" || status === "recurse";

  useEffect(() => {
    if (!playing || done) return;
    const timer = setTimeout(() => setStep((value) => Math.min(DFS_STEPS.length - 1, value + 1)), 420);
    return () => clearTimeout(timer);
  }, [playing, done, step]);

  useEffect(() => {
    if (done) setPlaying(false);
  }, [done]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const line = lineRefs.current[Math.min(...activeLines)];
    if (!scroller || !line) return;
    const lineTop = line.offsetTop;
    const lineBottom = lineTop + line.offsetHeight * Math.max(1, activeLines.length);
    if (lineTop < scroller.scrollTop || lineBottom > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTo({ top: Math.max(0, lineTop - 24) });
    }
  }, [step, language]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => void;
    };
    const current = document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
    if (current) {
      if (document.exitFullscreen) void document.exitFullscreen();
      else doc.webkitExitFullscreen?.();
      return;
    }
    if (root.requestFullscreen) void root.requestFullscreen();
    else root.webkitRequestFullscreen?.();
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
    setResizing(true);
  }

  function onSplitMove(event: PointerEvent<HTMLDivElement>) {
    if (!resizing) return;
    const rect = splitRef.current?.getBoundingClientRect();
    if (!rect) return;
    setSplit(clampSplit(((event.clientX - rect.left) / rect.width) * 100));
  }

  function onSplitUp() {
    setResizing(false);
  }

  function onSplitKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setSplit((value) => clampSplit(value + (event.key === "ArrowLeft" ? -5 : 5)));
  }

  function goTo(next: number) {
    setPlaying(false);
    setStep(Math.max(0, Math.min(DFS_STEPS.length - 1, next)));
  }

  return (
    <div
      ref={rootRef}
      className={`not-prose flex flex-col overflow-hidden bg-white ${
        fullscreen ? "h-full w-full" : "my-6 rounded-2xl border border-neutral-200"
      }`}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-neutral-200 px-3 py-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">Language</span>
        <LanguageMenu language={language} onChange={setLanguage} portalRoot={fullscreen ? rootRef.current : null} />
        <span className="hidden text-[12px] text-neutral-400 sm:inline">Stock order workflow · DFS · V = {V}</span>
        <button
          type="button"
          aria-label={fullscreen ? "Exit full screen" : "Full screen"}
          aria-pressed={fullscreen}
          onClick={toggleFullscreen}
          className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50"
        >
          {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
      </div>

      <div
        ref={splitRef}
        style={{ "--dfs-split": `${split}%` } as CSSProperties}
        className={`flex min-h-0 flex-col overflow-hidden md:flex-row ${fullscreen ? "flex-1" : "md:h-[700px]"}`}
      >
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden md:w-[var(--dfs-split)] md:shrink-0">
          <div ref={scrollerRef} className="relative max-h-[280px] min-h-0 flex-1 overflow-auto bg-neutral-50 md:max-h-none">
            <div className="w-max min-w-full py-2">
              {DFS_CODE[language].map((text, lineIndex) => {
                const active = activeLines.includes(lineIndex);
                return (
                  <div
                    key={lineIndex}
                    ref={(element) => {
                      lineRefs.current[lineIndex] = element;
                    }}
                    className="flex w-max min-w-full items-start pr-3 text-[11.5px] leading-[18px]"
                    style={{ background: active ? "#eef2ff" : "#fafafa" }}
                  >
                    <span
                      className="sticky left-0 w-8 shrink-0 select-none pr-2 text-right font-mono tabular-nums"
                      style={{
                        color: active ? ROUTE_TEXT : "#a3a3a3",
                        background: active ? "#eef2ff" : "#fafafa",
                        boxShadow: active ? `inset 2px 0 0 ${ROUTE}` : "none",
                      }}
                    >
                      {lineIndex + 1}
                    </span>
                    <span className="whitespace-pre font-mono text-neutral-800">
                      {text.length > 0 ? colorizeCode(text, language) : " "}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panels"
          aria-valuemin={SPLIT_MIN}
          aria-valuemax={SPLIT_MAX}
          aria-valuenow={Math.round(split)}
          tabIndex={0}
          onPointerDown={onSplitDown}
          onPointerMove={onSplitMove}
          onPointerUp={onSplitUp}
          onPointerCancel={onSplitUp}
          onKeyDown={onSplitKey}
          className="group relative hidden w-px shrink-0 cursor-col-resize touch-none bg-neutral-200 outline-none md:block"
        >
          <span className="absolute inset-y-0 -left-1.5 -right-1.5" />
          <span
            className={`absolute left-1/2 top-1/2 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors ${
              resizing ? "bg-indigo-500" : "bg-neutral-300 group-hover:bg-neutral-400 group-focus-visible:bg-indigo-500"
            }`}
          />
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border-t border-neutral-200 md:border-t-0">
          <div className="relative min-h-[140px] flex-1 overflow-hidden bg-[#f8fafc] md:min-h-0">
            <div className="absolute inset-0 overflow-x-auto overflow-y-hidden">
              <svg
                viewBox={`0 0 ${VB.width} ${VB.height}`}
                preserveAspectRatio="xMidYMid meet"
                className="block h-full min-w-[640px] w-full"
                role="img"
                aria-label={`${snap.progress}. ${snap.caption}`}
              >
                <defs>
                  <marker id="dfs-stock-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                    <path d="M0 0 L10 5 L0 10 Z" fill="context-stroke" />
                  </marker>
                </defs>

                {EDGES.map(([u, v]) => {
                  const from = TASK_IDS[u];
                  const to = TASK_IDS[v];
                  const active = snap.edge?.[0] === u && snap.edge?.[1] === v;
                  const onPath = pathSet.has(u) && pathSet.has(v);
                  return (
                    <path
                      key={`${u}->${v}`}
                      d={stockEdgePath(from, to)}
                      fill="none"
                      stroke={active ? ROUTE_ACTIVE : onPath ? ROUTE : "#d4d4d8"}
                      strokeWidth={active ? 2.2 : onPath ? 1.9 : 1.6}
                      strokeDasharray={active ? "5 4" : undefined}
                      markerEnd="url(#dfs-stock-arrow)"
                      style={{ transition: "stroke 180ms ease" }}
                    />
                  );
                })}

                {TASK_IDS.map((id, index) => {
                  const box = BOX_POS[id];
                  const isVisited = visitedSet.has(index);
                  const onPath = pathSet.has(index);
                  const isCurrent = snap.current === index;
                  const isNeighbor = snap.neighbor === index;
                  const isScan = snap.scanned === index;
                  const onStack = stacked.has(index);
                  const inResult = ordered.has(index);
                  const fill = isCurrent ? ROUTE : inResult || onStack ? "#eef2ff" : "#ffffff";
                  const stroke = isCurrent || isNeighbor ? ROUTE_ACTIVE : onPath || onStack || inResult ? ROUTE : isScan ? "#737373" : isVisited ? "#c7d2fe" : "#e4e4e7";
                  const name = isCurrent ? "#ffffff" : onPath || onStack || inResult || isNeighbor ? "#312e81" : "#52525b";
                  const indexColor = isCurrent ? "#c7d2fe" : "#a3a3a3";
                  return (
                    <g key={id}>
                      {onPath || isScan ? (
                        <rect
                          x={box.x - 4}
                          y={box.y - 4}
                          width={BOX_W + 8}
                          height={BOX_H + 8}
                          rx={14}
                          fill="none"
                          stroke={isScan ? "#a3a3a3" : "#c7d2fe"}
                          strokeDasharray="3 3"
                        />
                      ) : null}
                      <rect
                        x={box.x}
                        y={box.y}
                        width={BOX_W}
                        height={BOX_H}
                        rx={12}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isCurrent || isNeighbor || onPath ? 1.75 : 1}
                        style={{ transition: "fill 180ms ease, stroke 180ms ease" }}
                      />
                      <text
                        x={box.x + BOX_W / 2}
                        y={box.y + 17}
                        textAnchor="middle"
                        fontFamily={FONT}
                        fontSize={12}
                        fontWeight={600}
                        fill={name}
                      >
                        {LABEL[id]}
                      </text>
                      <text
                        x={box.x + BOX_W / 2}
                        y={box.y + 31}
                        textAnchor="middle"
                        fontFamily={MONO}
                        fontSize={10.5}
                        fontWeight={700}
                        fill={indexColor}
                      >
                        {index}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="shrink-0 space-y-2 border-t border-neutral-200 px-3 py-2.5">
            <div className="flex items-center gap-3" aria-live="polite">
              <span
                className={`w-[84px] shrink-0 whitespace-nowrap rounded-md py-1 text-center text-[10.5px] font-semibold uppercase tracking-wide ${
                  hot ? "bg-indigo-50 text-indigo-700" : "bg-neutral-100 text-neutral-500"
                }`}
              >
                {status}
              </span>
              <p className="flex h-[2.5lh] min-w-0 flex-1 items-center text-[12.5px] leading-snug text-neutral-800">
                <span className="line-clamp-2">{snap.caption}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
              <div className="min-w-0">
                <span className="text-[11px] text-neutral-500">u </span>
                <span className={`font-medium ${snap.current === null ? "text-neutral-300" : "text-neutral-800"}`}>
                  {snap.current === null ? "–" : vertexLabel(snap.current)}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-neutral-500">v </span>
                <span className={`font-medium ${snap.neighbor === null ? "text-neutral-300" : "text-neutral-800"}`}>
                  {snap.neighbor === null ? "–" : vertexLabel(snap.neighbor)}
                </span>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11.5px] text-neutral-500">
                <span className="font-medium text-neutral-700">visited[]</span>
                <span className="tabular-nums">
                  {snap.visited.filter(Boolean).length} of {V}
                </span>
              </div>
              <div className="flex gap-1 overflow-x-auto">
                {snap.visited.map((value, id) => {
                  const active =
                    snap.scanned === id ||
                    (snap.current === id && (snap.kind === "mark" || snap.kind === "call_dfs")) ||
                    (snap.neighbor === id && (snap.kind === "scan" || snap.kind === "skip" || snap.kind === "recurse"));
                  return (
                    <div
                      key={id}
                      title={taskName(id)}
                      className={`flex w-10 shrink-0 flex-col items-center rounded-md border px-0.5 py-0.5 ${
                        active
                          ? "border-indigo-300 bg-indigo-50"
                          : value
                            ? "border-indigo-200 bg-indigo-50/60"
                            : "border-neutral-200 bg-neutral-50"
                      }`}
                    >
                      <span className="text-[9px] font-mono text-neutral-400">{id}</span>
                      <span
                        className={`text-[11px] font-mono font-bold ${
                          active || value ? "text-indigo-700" : "text-neutral-400"
                        }`}
                      >
                        {value ? "T" : "F"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11.5px] text-neutral-500">
                <span className="font-medium text-neutral-700">DFS path</span>
                <span className="tabular-nums">{snap.path.length === 0 ? "empty" : `depth ${snap.path.length}`}</span>
              </div>
              <div className="flex h-7 items-center gap-1 overflow-x-auto">
                {snap.path.length === 0 ? (
                  <span className="text-[12px] text-neutral-300">–</span>
                ) : (
                  snap.path.map((id, index) => (
                    <span key={`${id}-${index}`} className="inline-flex items-center gap-1">
                      {index > 0 ? <span className="text-[10px] text-neutral-400">→</span> : null}
                      <span
                        title={taskName(id)}
                        className={`inline-flex h-7 shrink-0 items-center rounded-md border px-1.5 text-[11px] font-medium ${
                          index === snap.path.length - 1
                            ? "border-indigo-300 bg-indigo-100 text-indigo-800"
                            : "border-neutral-200 bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        <span className="mr-1 font-mono text-[10px] text-neutral-400">{id}</span>
                        {taskShort(id)}
                      </span>
                    </span>
                  ))
                )}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11.5px] text-neutral-500">
                <span className="font-medium text-neutral-700">Stack</span>
                <span className="tabular-nums">{snap.stack.length === 0 ? "empty" : `${snap.stack.length} · top →`}</span>
              </div>
              <div className="flex h-7 items-center gap-1 overflow-x-auto">
                {snap.stack.length === 0 ? (
                  <span className="text-[12px] text-neutral-300">–</span>
                ) : (
                  [...snap.stack].reverse().map((id, index) => (
                    <span
                      key={`${id}-${index}`}
                      title={taskName(id)}
                      className={`inline-flex h-7 shrink-0 items-center rounded-md border px-1.5 text-[11px] font-medium ${
                        snap.justPushed === id
                          ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                          : index === 0
                            ? "border-indigo-300 bg-indigo-100 text-indigo-800"
                            : "border-neutral-200 bg-neutral-100 text-neutral-600"
                      }`}
                    >
                      <span className="mr-1 font-mono text-[10px] text-neutral-400">{id}</span>
                      {taskShort(id)}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11.5px] text-neutral-500">
                <span className="font-medium text-neutral-700">result[]</span>
                <span className="tabular-nums">
                  {snap.index} of {V}
                </span>
              </div>
              <div className="flex gap-1 overflow-x-auto pb-0.5">
                {Array.from({ length: V }, (_, slot) => {
                  const filled = slot < snap.index;
                  const fresh = filled && slot === snap.index - 1 && snap.kind === "pop";
                  const value = filled ? snap.result[slot] : null;
                  return (
                    <div
                      key={slot}
                      title={value === null ? "empty" : taskName(value)}
                      className={`flex h-7 min-w-[52px] shrink-0 items-center justify-center rounded-md border px-1 text-[11px] font-medium ${
                        fresh
                          ? "border-indigo-500 bg-indigo-600 text-white"
                          : filled
                            ? "border-indigo-300 bg-indigo-100 text-indigo-800"
                            : "border-neutral-200 bg-neutral-50 text-neutral-300"
                      }`}
                    >
                      {value === null ? (
                        <span className="font-mono text-neutral-300">·</span>
                      ) : (
                        <>
                          <span className={`mr-1 font-mono text-[10px] ${fresh ? "text-indigo-200" : "text-neutral-400"}`}>{value}</span>
                          {taskShort(value)}
                        </>
                      )}
                    </div>
                  );
                })}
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
            disabled={step === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700 disabled:text-neutral-300"
          >
            <RotateCcw size={12} />
            Reset
          </button>
          <button
            type="button"
            onClick={() => {
              if (done) {
                setStep(0);
                setPlaying(true);
                return;
              }
              setPlaying((value) => !value);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700"
          >
            {playing && !done ? <Pause size={12} /> : <Play size={12} />}
            {done ? "Replay" : playing ? "Pause" : "Play"}
          </button>
        </div>
        <span className="text-[12px] tabular-nums text-neutral-500">
          {step + 1} / {DFS_STEPS.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(step - 1)}
            disabled={step === 0}
            className="inline-flex items-center rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700 disabled:text-neutral-300"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => goTo(step + 1)}
            disabled={done}
            className="inline-flex items-center rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1.5 text-[12px] font-medium leading-none text-indigo-700 disabled:border-neutral-200 disabled:bg-white disabled:text-neutral-300"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

export default DfsTopologicalSortVisualizer;
