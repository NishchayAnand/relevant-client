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
const BOX_H = 46;
const BOX_POS: Record<TaskId, { x: number; y: number }> = {
  account: { x: 16, y: 14 },
  holdings: { x: 16, y: 76 },
  quote: { x: 16, y: 138 },
  market: { x: 16, y: 200 },
  power: { x: 204, y: 45 },
  limits: { x: 204, y: 107 },
  lock: { x: 204, y: 169 },
  risk: { x: 392, y: 76 },
  build: { x: 392, y: 169 },
  submit: { x: 580, y: 122 },
  confirm: { x: 768, y: 122 },
};

const VB = { width: 924, height: 260 };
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

type KahnKind =
  | "alloc"
  | "count"
  | "queue_alloc"
  | "seed_scan"
  | "seed_offer"
  | "result_alloc"
  | "loop"
  | "poll"
  | "place"
  | "scan"
  | "dec"
  | "ready"
  | "offer"
  | "cycle"
  | "ret";

type KahnStep = {
  indegree: number[];
  queue: number[];
  result: number[];
  index: number;
  current: number | null;
  neighbor: number | null;
  edge: [number, number] | null;
  scanned: number | null;
  justOffered: number | null;
  justDecreased: number | null;
  consumed: string[];
  kind: KahnKind;
  caption: string;
  progress: string;
};

function edgeKey(u: number, v: number) {
  return `${u}->${v}`;
}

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

const KAHN_STEPS: KahnStep[] = (() => {
  const indegree = Array(V).fill(0);
  const queue: number[] = [];
  const result: number[] = [];
  const consumed: string[] = [];
  const steps: KahnStep[] = [];
  let index = 0;

  function push(partial: Omit<KahnStep, "indegree" | "queue" | "result" | "index" | "consumed">) {
    steps.push({
      ...partial,
      indegree: [...indegree],
      queue: [...queue],
      result: [...result],
      index,
      consumed: [...consumed],
    });
  }

  push({
    current: null,
    neighbor: null,
    edge: null,
    scanned: null,
    justOffered: null,
    justDecreased: null,
    kind: "alloc",
    caption: "Allocate indegree[] for every order-execution task. Each starts with zero counted dependencies.",
    progress: "Allocate indegree[]",
  });

  for (let u = 0; u < V; u++) {
    for (const v of ADJ[u]) {
      indegree[v]++;
      push({
        current: u,
        neighbor: v,
        edge: [u, v],
        scanned: null,
        justOffered: null,
        justDecreased: v,
        kind: "count",
        caption: `${taskShort(u)} → ${taskShort(v)} adds one dependency. indegree[${v}] (${taskShort(v)}) is now ${indegree[v]}.`,
        progress: `Count ${taskShort(u)} → ${taskShort(v)}`,
      });
    }
  }

  push({
    current: null,
    neighbor: null,
    edge: null,
    scanned: null,
    justOffered: null,
    justDecreased: null,
    kind: "queue_alloc",
    caption: "Create a FIFO queue for tasks that are ready — those with indegree 0.",
    progress: "Allocate the queue",
  });

  for (let i = 0; i < V; i++) {
    push({
      current: null,
      neighbor: null,
      edge: null,
      scanned: i,
      justOffered: null,
      justDecreased: null,
      kind: "seed_scan",
      caption: `Check task ${vertexLabel(i)}: indegree[${i}] = ${indegree[i]}.`,
      progress: `Scan ${taskShort(i)}`,
    });
    if (indegree[i] === 0) {
      queue.push(i);
      push({
        current: null,
        neighbor: null,
        edge: null,
        scanned: i,
        justOffered: i,
        justDecreased: null,
        kind: "seed_offer",
        caption: `${taskName(i)} has no prerequisites, so task ${i} enters the queue.`,
        progress: `Enqueue ${taskShort(i)}`,
      });
    }
  }

  push({
    current: null,
    neighbor: null,
    edge: null,
    scanned: null,
    justOffered: null,
    justDecreased: null,
    kind: "result_alloc",
    caption: "Allocate result[] to store a valid execution order for the trading workflow.",
    progress: "Allocate result[]",
  });

  while (queue.length > 0) {
    push({
      current: null,
      neighbor: null,
      edge: null,
      scanned: null,
      justOffered: null,
      justDecreased: null,
      kind: "loop",
      caption: `Queue still has ${queue.length} ready ${queue.length === 1 ? "task" : "tasks"}. Continue BFS.`,
      progress: "Check the queue",
    });

    const u = queue.shift()!;
    push({
      current: u,
      neighbor: null,
      edge: null,
      scanned: null,
      justOffered: null,
      justDecreased: null,
      kind: "poll",
      caption: `Dequeue ${taskName(u)}. All of its prerequisites are already done.`,
      progress: `Dequeue ${taskShort(u)}`,
    });

    result[index] = u;
    index++;
    push({
      current: u,
      neighbor: null,
      edge: null,
      scanned: null,
      justOffered: null,
      justDecreased: null,
      kind: "place",
      caption: `Append ${taskShort(u)} to the order. result = [${result.slice(0, index).map(taskShort).join(", ")}].`,
      progress: `Place ${taskShort(u)}`,
    });

    for (const v of ADJ[u]) {
      push({
        current: u,
        neighbor: v,
        edge: [u, v],
        scanned: null,
        justOffered: null,
        justDecreased: null,
        kind: "scan",
        caption: `Look at dependent task ${taskName(v)}.`,
        progress: `Visit ${taskShort(u)} → ${taskShort(v)}`,
      });

      indegree[v]--;
      consumed.push(edgeKey(u, v));
      push({
        current: u,
        neighbor: v,
        edge: [u, v],
        scanned: null,
        justOffered: null,
        justDecreased: v,
        kind: "dec",
        caption: `Remove the dependency from ${taskShort(u)}. indegree[${v}] (${taskShort(v)}) is now ${indegree[v]}.`,
        progress: `Decrement ${taskShort(v)}`,
      });

      if (indegree[v] === 0) {
        push({
          current: u,
          neighbor: v,
          edge: [u, v],
          scanned: null,
          justOffered: null,
          justDecreased: v,
          kind: "ready",
          caption: `${taskName(v)} has no remaining dependencies, so it is ready.`,
          progress: `${taskShort(v)} becomes ready`,
        });
        queue.push(v);
        push({
          current: u,
          neighbor: v,
          edge: [u, v],
          scanned: null,
          justOffered: v,
          justDecreased: v,
          kind: "offer",
          caption: `Enqueue ${taskShort(v)}. It will run when it reaches the front of the queue.`,
          progress: `Enqueue ${taskShort(v)}`,
        });
      }
    }
  }

  push({
    current: null,
    neighbor: null,
    edge: null,
    scanned: null,
    justOffered: null,
    justDecreased: null,
    kind: "cycle",
    caption: `index (${index}) equals V (${V}), so every task was ordered — no cycle in the workflow.`,
    progress: "Check for a cycle",
  });

  push({
    current: null,
    neighbor: null,
    edge: null,
    scanned: null,
    justOffered: null,
    justDecreased: null,
    kind: "ret",
    caption: `Return the execution order [${result.map(taskShort).join(", ")}].`,
    progress: "Return result",
  });

  return steps;
})();

const KAHN_CODE: Record<Language, string[]> = {
  java: [
    "public int[] topologicalSort(int V, List<List<Integer>> adj) {",
    "",
    "    // Step 1: Count prerequisites for each vertex.",
    "    // indegree[v] = number of incoming edges to v.",
    "    int[] indegree = new int[V];",
    "",
    "    for (int u = 0; u < V; u++) {",
    "        for (int v : adj.get(u)) {",
    "            indegree[v]++;",
    "        }",
    "    }",
    "",
    "    // Step 2: Seed the queue with ready vertices.",
    "    // A vertex is ready when it has no remaining prerequisites.",
    "    Queue<Integer> queue = new LinkedList<>();",
    "",
    "    for (int i = 0; i < V; i++) {",
    "        if (indegree[i] == 0) {",
    "            queue.offer(i);",
    "        }",
    "    }",
    "",
    "    // Step 3: Process ready vertices in BFS order.",
    "    // Each processed vertex can unlock its dependents.",
    "    int[] result = new int[V];",
    "    int index = 0;",
    "",
    "    while (!queue.isEmpty()) {",
    "",
    "        // u is safe to run: every prerequisite is already done.",
    "        int u = queue.poll();",
    "",
    "        // Append u to the topological order.",
    "        result[index++] = u;",
    "",
    "        // Satisfy one prerequisite for each neighbor of u.",
    "        for (int v : adj.get(u)) {",
    "",
    "            indegree[v]--;",
    "",
    "            // v becomes ready once all of its prerequisites are done.",
    "            if (indegree[v] == 0) {",
    "                queue.offer(v);",
    "            }",
    "        }",
    "    }",
    "",
    "    // Step 4: If fewer than V vertices were ordered, a cycle exists.",
    "    if (index != V) {",
    "        return new int[0];",
    "    }",
    "",
    "    return result;",
    "}",
  ],
  python: [
    "def topological_sort(V, adj):",
    "",
    "    # Step 1: Count prerequisites for each vertex.",
    "    # indegree[v] = number of incoming edges to v.",
    "    indegree = [0] * V",
    "",
    "    for u in range(V):",
    "        for v in adj[u]:",
    "            indegree[v] += 1",
    "",
    "    # Step 2: Seed the queue with ready vertices.",
    "    # A vertex is ready when it has no remaining prerequisites.",
    "    queue = collections.deque()",
    "",
    "    for i in range(V):",
    "        if indegree[i] == 0:",
    "            queue.append(i)",
    "",
    "    # Step 3: Process ready vertices in BFS order.",
    "    # Each processed vertex can unlock its dependents.",
    "    result = [0] * V",
    "    index = 0",
    "",
    "    while queue:",
    "",
    "        # u is safe to run: every prerequisite is already done.",
    "        u = queue.popleft()",
    "",
    "        # Append u to the topological order.",
    "        result[index] = u",
    "        index += 1",
    "",
    "        # Satisfy one prerequisite for each neighbor of u.",
    "        for v in adj[u]:",
    "",
    "            indegree[v] -= 1",
    "",
    "            # v becomes ready once all of its prerequisites are done.",
    "            if indegree[v] == 0:",
    "                queue.append(v)",
    "",
    "    # Step 4: If fewer than V vertices were ordered, a cycle exists.",
    "    if index != V:",
    "        return []",
    "",
    "    return result",
  ],
};

const KAHN_SNIPPETS: Record<Language, Record<KahnKind, string[]>> = {
  java: {
    alloc: ["int[] indegree = new int[V]"],
    count: ["for (int u = 0; u < V; u++)", "for (int v : adj.get(u))", "indegree[v]++"],
    queue_alloc: ["Queue<Integer> queue = new LinkedList<>()"],
    seed_scan: ["for (int i = 0; i < V; i++)", "if (indegree[i] == 0)"],
    seed_offer: ["queue.offer(i)"],
    result_alloc: ["int[] result = new int[V]", "int index = 0"],
    loop: ["while (!queue.isEmpty())"],
    poll: ["int u = queue.poll()"],
    place: ["result[index++] = u"],
    scan: ["for (int v : adj.get(u))"],
    dec: ["indegree[v]--"],
    ready: ["if (indegree[v] == 0)"],
    offer: ["queue.offer(v)"],
    cycle: ["if (index != V)"],
    ret: ["return result;"],
  },
  python: {
    alloc: ["indegree = [0] * V"],
    count: ["for u in range(V):", "for v in adj[u]:", "indegree[v] += 1"],
    queue_alloc: ["queue = collections.deque()"],
    seed_scan: ["for i in range(V):", "if indegree[i] == 0:"],
    seed_offer: ["queue.append(i)"],
    result_alloc: ["result = [0] * V", "index = 0"],
    loop: ["while queue:"],
    poll: ["u = queue.popleft()"],
    place: ["result[index] = u", "index += 1"],
    scan: ["for v in adj[u]:"],
    dec: ["indegree[v] -= 1"],
    ready: ["if indegree[v] == 0:"],
    offer: ["queue.append(v)"],
    cycle: ["if index != V:"],
    ret: ["return result"],
  },
};

const KAHN_LINES = Object.fromEntries(
  (Object.keys(KAHN_CODE) as Language[]).map((language) => [
    language,
    Object.fromEntries(
      (Object.keys(KAHN_SNIPPETS[language]) as KahnKind[]).map((mark) => [
        mark,
        KAHN_SNIPPETS[language][mark].map((snippet) => {
          const index = KAHN_CODE[language].findIndex((line) => line.includes(snippet));
          if (index === -1) throw new Error(`Missing ${language} code line: ${snippet}`);
          return index;
        }),
      ]),
    ),
  ]),
) as Record<Language, Record<KahnKind, number[]>>;

function kahnMarks(item: KahnStep): KahnKind[] {
  if (item.kind === "count") return ["count"];
  if (item.kind === "seed_scan") return ["seed_scan"];
  if (item.kind === "seed_offer") return ["seed_scan", "seed_offer"];
  if (item.kind === "ready") return ["scan", "dec", "ready"];
  if (item.kind === "offer") return ["scan", "dec", "ready", "offer"];
  if (item.kind === "dec") return ["scan", "dec"];
  return [item.kind];
}

function colorizeCode(text: string, language: Language): ReactNode {
  const commentAt = text.indexOf(language === "python" ? "#" : "//");
  const code = commentAt >= 0 ? text.slice(0, commentAt) : text;
  const comment = commentAt >= 0 ? text.slice(commentAt) : "";
  const keywords =
    language === "python"
      ? /\b(def|while|for|in|if|return|range)\b/g
      : /\b(public|int|while|for|if|new|return)\b/g;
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

function statusOf(kind: KahnKind) {
  if (kind === "poll" || kind === "place") return "process";
  if (kind === "dec" || kind === "ready" || kind === "offer" || kind === "seed_offer") return "ready";
  if (kind === "count" || kind === "scan" || kind === "seed_scan") return "scan";
  if (kind === "ret") return "done";
  return "setup";
}

export function KahnsAlgorithmVisualizer() {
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
  const snap = KAHN_STEPS[step];
  const done = step === KAHN_STEPS.length - 1;
  const activeLines = kahnMarks(snap).flatMap((mark) => KAHN_LINES[language][mark]);
  const status = statusOf(snap.kind);
  const ordered = new Set(snap.result.slice(0, snap.index));
  const queued = new Set(snap.queue);
  const consumed = new Set(snap.consumed);
  const hot = status === "process" || status === "ready";

  useEffect(() => {
    if (!playing || done) return;
    const timer = setTimeout(() => setStep((value) => Math.min(KAHN_STEPS.length - 1, value + 1)), 420);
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
    setStep(Math.max(0, Math.min(KAHN_STEPS.length - 1, next)));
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
        <span className="hidden text-[12px] text-neutral-400 sm:inline">Stock order workflow · V = {V}</span>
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
        style={{ "--kahn-split": `${split}%` } as CSSProperties}
        className={`flex min-h-0 flex-col overflow-hidden md:flex-row ${fullscreen ? "flex-1" : "md:h-[680px]"}`}
      >
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden md:w-[var(--kahn-split)] md:shrink-0">
          <div ref={scrollerRef} className="relative max-h-[280px] min-h-0 flex-1 overflow-auto bg-neutral-50 md:max-h-none">
            <div className="w-max min-w-full py-2">
              {KAHN_CODE[language].map((text, lineIndex) => {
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
          <div className="relative min-h-[180px] flex-1 overflow-hidden bg-[#f8fafc] md:min-h-0">
            <div className="absolute inset-0 overflow-x-auto overflow-y-hidden">
              <svg
                viewBox={`0 0 ${VB.width} ${VB.height}`}
                preserveAspectRatio="xMidYMid meet"
                className="block h-full min-w-[640px] w-full"
                role="img"
                aria-label={`${snap.progress}. ${snap.caption}`}
              >
                <defs>
                  <marker id="kahn-stock-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                    <path d="M0 0 L10 5 L0 10 Z" fill="context-stroke" />
                  </marker>
                </defs>

                {EDGES.map(([u, v]) => {
                  const from = TASK_IDS[u];
                  const to = TASK_IDS[v];
                  const key = edgeKey(u, v);
                  const gone = consumed.has(key);
                  const active = !gone && snap.edge?.[0] === u && snap.edge?.[1] === v;
                  return (
                    <path
                      key={key}
                      d={stockEdgePath(from, to)}
                      fill="none"
                      stroke={active ? ROUTE_ACTIVE : "#d4d4d8"}
                      strokeWidth={active ? 2.2 : 1.6}
                      strokeDasharray={active ? "5 4" : undefined}
                      markerEnd={gone ? undefined : "url(#kahn-stock-arrow)"}
                      opacity={gone ? 0 : 1}
                      style={{ transition: "stroke 180ms ease, opacity 280ms ease" }}
                    />
                  );
                })}

                {TASK_IDS.map((id, index) => {
                  const box = BOX_POS[id];
                  const inResult = ordered.has(index);
                  const inQueue = queued.has(index);
                  const isCurrent = snap.current === index;
                  const isNeighbor = snap.neighbor === index;
                  const isScan = snap.scanned === index;
                  const degree = snap.indegree[index];
                  const degreeFresh = snap.justDecreased === index;
                  const fill = isCurrent ? ROUTE : inResult ? "#eef2ff" : "#ffffff";
                  const stroke = isCurrent || isNeighbor ? ROUTE_ACTIVE : inResult || inQueue ? ROUTE : isScan ? "#737373" : "#e4e4e7";
                  const name = isCurrent ? "#ffffff" : inResult || inQueue || isNeighbor ? "#312e81" : "#52525b";
                  const indexColor = isCurrent ? "#c7d2fe" : "#a3a3a3";
                  const badgeX = box.x + BOX_W - 2;
                  const badgeY = box.y + 2;
                  return (
                    <g key={id}>
                      {inQueue || isScan ? (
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
                        strokeWidth={isCurrent || isNeighbor || inQueue ? 1.75 : 1}
                        style={{ transition: "fill 180ms ease, stroke 180ms ease" }}
                      />
                      <text
                        x={box.x + BOX_W / 2}
                        y={box.y + 19}
                        textAnchor="middle"
                        fontFamily={FONT}
                        fontSize={12.5}
                        fontWeight={600}
                        fill={name}
                      >
                        {LABEL[id]}
                      </text>
                      <text
                        x={box.x + BOX_W / 2}
                        y={box.y + 34}
                        textAnchor="middle"
                        fontFamily={MONO}
                        fontSize={11}
                        fontWeight={700}
                        fill={indexColor}
                      >
                        {index}
                      </text>
                      <g style={{ transition: "transform 180ms ease" }}>
                        <circle
                          cx={badgeX}
                          cy={badgeY}
                          r={degreeFresh ? 11 : 10}
                          fill={degreeFresh ? ROUTE : degree === 0 ? "#eef2ff" : "#ffffff"}
                          stroke={degreeFresh ? ROUTE_ACTIVE : degree === 0 ? "#c7d2fe" : "#d4d4d8"}
                          strokeWidth={1.5}
                          style={{ transition: "fill 180ms ease, stroke 180ms ease, r 180ms ease" }}
                        />
                        <text
                          x={badgeX}
                          y={badgeY}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontFamily={MONO}
                          fontSize={11}
                          fontWeight={700}
                          fill={degreeFresh ? "#ffffff" : degree === 0 ? ROUTE_TEXT : "#3f3f46"}
                        >
                          {degree}
                        </text>
                      </g>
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
                <span className="font-medium text-neutral-700">indegree[]</span>
                <span className="tabular-nums">0 means ready</span>
              </div>
              <div className="flex gap-1 overflow-x-auto">
                {snap.indegree.map((value, id) => {
                  const active = snap.justDecreased === id || snap.scanned === id;
                  return (
                    <div
                      key={id}
                      title={taskName(id)}
                      className={`flex w-10 shrink-0 flex-col items-center rounded-md border px-0.5 py-0.5 ${
                        active
                          ? "border-indigo-300 bg-indigo-50"
                          : value === 0
                            ? "border-indigo-200 bg-indigo-50/60"
                            : "border-neutral-200 bg-neutral-50"
                      }`}
                    >
                      <span className="text-[9px] font-mono text-neutral-400">{id}</span>
                      <span
                        className={`text-[12px] font-mono font-bold tabular-nums ${
                          active || value === 0 ? "text-indigo-700" : "text-neutral-700"
                        }`}
                      >
                        {value}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11.5px] text-neutral-500">
                <span className="font-medium text-neutral-700">Queue</span>
                <span className="tabular-nums">{snap.queue.length === 0 ? "empty" : snap.queue.length}</span>
              </div>
              <div className="flex h-7 items-center gap-1 overflow-x-auto">
                {snap.queue.length === 0 ? (
                  <span className="text-[12px] text-neutral-300">–</span>
                ) : (
                  <>
                    <span className="shrink-0 text-[10px] text-neutral-400">front →</span>
                    {snap.queue.map((id, index) => (
                      <span
                        key={`${id}-${index}`}
                        title={taskName(id)}
                        className={`inline-flex h-7 shrink-0 items-center rounded-md border px-1.5 text-[11px] font-medium ${
                          snap.justOffered === id
                            ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                            : index === 0
                              ? "border-indigo-300 bg-indigo-100 text-indigo-800"
                              : "border-neutral-200 bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        <span className="mr-1 font-mono text-[10px] text-neutral-400">{id}</span>
                        {taskShort(id)}
                      </span>
                    ))}
                  </>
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
                  const fresh = filled && slot === snap.index - 1 && snap.kind === "place";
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
          {step + 1} / {KAHN_STEPS.length}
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

export default KahnsAlgorithmVisualizer;
