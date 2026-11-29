"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Maximize2, Minimize2, Pause, Play, RotateCcw } from "lucide-react";
import { LanguageMenu, type Language } from "./dijkstra-code-visualizer";

const ROUTE = "#4f46e5";
const ROUTE_TEXT = "#4338ca";
const ROUTE_ACTIVE = "#3730a3";
const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";
const MONO = "var(--font-geist-mono), ui-monospace, monospace";

const V = 6;
// Classic DAG: sources 4 and 5 first → order [4, 5, 2, 0, 3, 1]
const ADJ: number[][] = [[], [], [3], [1], [0, 1], [2, 0]];
const EDGES: Array<[number, number]> = [
  [5, 2],
  [5, 0],
  [4, 0],
  [4, 1],
  [2, 3],
  [3, 1],
];

const POS: Record<number, { x: number; y: number }> = {
  5: { x: 100, y: 58 },
  4: { x: 260, y: 58 },
  2: { x: 70, y: 150 },
  0: { x: 190, y: 150 },
  3: { x: 70, y: 242 },
  1: { x: 190, y: 300 },
};

const VB = { width: 340, height: 360 };
const NODE_R = 18;
const SPLIT_MIN = 30;
const SPLIT_MAX = 65;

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

function port(id: number, side: "out" | "in" | "right" | "left") {
  const p = POS[id];
  if (side === "out") return { x: p.x, y: p.y + NODE_R };
  if (side === "in") return { x: p.x, y: p.y - NODE_R };
  if (side === "right") return { x: p.x + NODE_R, y: p.y };
  return { x: p.x - NODE_R, y: p.y };
}

function edgePath(u: number, v: number) {
  // Long edge 4 → 1 routes around the right so it doesn't cross 0.
  if (u === 4 && v === 1) {
    const from = port(u, "right");
    const to = port(v, "right");
    return `M ${from.x} ${from.y} C ${from.x + 56} ${from.y}, ${to.x + 56} ${to.y}, ${to.x} ${to.y}`;
  }
  const from = port(u, "out");
  const to = port(v, "in");
  const midY = (from.y + to.y) / 2;
  return `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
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
    caption: "Allocate an indegree array. Every vertex starts with zero incoming edges counted.",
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
        caption: `Edge ${u} → ${v} contributes one incoming dependency. indegree[${v}] is now ${indegree[v]}.`,
        progress: `Count edge ${u} → ${v}`,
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
    caption: "Create a FIFO queue for vertices that are ready — those with indegree 0.",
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
      caption: `Check vertex ${i}: indegree[${i}] = ${indegree[i]}.`,
      progress: `Scan vertex ${i}`,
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
        caption: `Vertex ${i} has no prerequisites, so it enters the queue.`,
        progress: `Enqueue ${i}`,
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
    caption: "Allocate the result array that will store the topological ordering.",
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
      caption: `Queue still has ${queue.length} ready ${queue.length === 1 ? "vertex" : "vertices"}. Continue BFS.`,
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
      caption: `Dequeue vertex ${u}. It is safe to process because all of its prerequisites are done.`,
      progress: `Dequeue ${u}`,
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
      caption: `Append ${u} to the topological order. result = [${result.slice(0, index).join(", ")}].`,
      progress: `Place ${u} in result`,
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
        caption: `Look at neighbor ${v} of vertex ${u}.`,
        progress: `Visit edge ${u} → ${v}`,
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
        caption: `Remove the dependency from ${u}. indegree[${v}] is now ${indegree[v]}.`,
        progress: `Decrement indegree[${v}]`,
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
          caption: `Vertex ${v} has no remaining dependencies, so it is ready.`,
          progress: `${v} becomes ready`,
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
          caption: `Enqueue vertex ${v}. It will be processed next when it reaches the front.`,
          progress: `Enqueue ${v}`,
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
    caption: `index (${index}) equals V (${V}), so every vertex was ordered — no cycle.`,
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
    caption: `Return the topological order [${result.join(", ")}].`,
    progress: "Return result",
  });

  return steps;
})();

const KAHN_CODE: Record<Language, string[]> = {
  java: [
    "public int[] topologicalSort(int V, List<List<Integer>> adj) {",
    "",
    "    // Step 1: Calculate indegree of each vertex",
    "    int[] indegree = new int[V];",
    "",
    "    for (int u = 0; u < V; u++) {",
    "        for (int v : adj.get(u)) {",
    "            indegree[v]++;",
    "        }",
    "    }",
    "",
    "    // Step 2: Add all vertices with indegree 0 to queue.",
    "    Queue<Integer> queue = new LinkedList<>();",
    "",
    "    for (int i = 0; i < V; i++) {",
    "        if (indegree[i] == 0) {",
    "            queue.offer(i);",
    "        }",
    "    }",
    "",
    "    // Step 3: Perform BFS",
    "    int[] result = new int[V];",
    "    int index = 0;",
    "",
    "    while (!queue.isEmpty()) {",
    "",
    "        int u = queue.poll();",
    "",
    "        // Add current vertex to topological ordering",
    "        result[index++] = u;",
    "",
    "        // Process all adjacent nodes",
    "        for (int v : adj.get(u)) {",
    "",
    "            // Remove dependency on current vertex",
    "            indegree[v]--;",
    "",
    "            // If no dependency remain, add to queue",
    "            if (indegree[v] == 0) {",
    "                queue.offer(v);",
    "            }",
    "        }",
    "    }",
    "",
    "    // Step 4: Detect cycle",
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
    "    # Step 1: Calculate indegree of each vertex",
    "    indegree = [0] * V",
    "",
    "    for u in range(V):",
    "        for v in adj[u]:",
    "            indegree[v] += 1",
    "",
    "    # Step 2: Add all vertices with indegree 0 to queue.",
    "    queue = collections.deque()",
    "",
    "    for i in range(V):",
    "        if indegree[i] == 0:",
    "            queue.append(i)",
    "",
    "    # Step 3: Perform BFS",
    "    result = [0] * V",
    "    index = 0",
    "",
    "    while queue:",
    "",
    "        u = queue.popleft()",
    "",
    "        # Add current vertex to topological ordering",
    "        result[index] = u",
    "        index += 1",
    "",
    "        # Process all adjacent nodes",
    "        for v in adj[u]:",
    "",
    "            # Remove dependency on current vertex",
    "            indegree[v] -= 1",
    "",
    "            # If no dependency remain, add to queue",
    "            if indegree[v] == 0:",
    "                queue.append(v)",
    "",
    "    # Step 4: Detect cycle",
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
  const [split, setSplit] = useState(48);
  const [resizing, setResizing] = useState(false);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const snap = KAHN_STEPS[step];
  const done = step === KAHN_STEPS.length - 1;
  const activeLines = kahnMarks(snap).flatMap((mark) => KAHN_LINES[language][mark]);
  const status = statusOf(snap.kind);
  const ordered = new Set(snap.result.slice(0, snap.index));
  const queued = new Set(snap.queue);
  const consumed = new Set(snap.consumed);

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

  const hot = status === "process" || status === "ready";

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
        className={`flex min-h-0 flex-col overflow-hidden md:flex-row ${fullscreen ? "flex-1" : "md:h-[620px]"}`}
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
          <div className="relative min-h-[200px] flex-1 overflow-hidden bg-[#eef1f4] md:min-h-0">
            <svg
              viewBox={`0 0 ${VB.width} ${VB.height}`}
              preserveAspectRatio="xMidYMid meet"
              className="absolute inset-0 h-full w-full"
              role="img"
              aria-label={`${snap.progress}. ${snap.caption}`}
            >
              <defs>
                <marker id="kahn-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M0 0 L10 5 L0 10 Z" fill="context-stroke" />
                </marker>
                <marker id="kahn-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M0 0 L10 5 L0 10 Z" fill={ROUTE_ACTIVE} />
                </marker>
                <marker id="kahn-arrow-done" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M0 0 L10 5 L0 10 Z" fill={ROUTE} />
                </marker>
                <filter id="kahn-pin-shadow" x="-120%" y="-120%" width="340%" height="340%" colorInterpolationFilters="sRGB">
                  <feDropShadow dx="0" dy="1.2" stdDeviation="1.5" floodColor="#1e1b4b" floodOpacity="0.35" />
                  <feDropShadow dx="0" dy="0" stdDeviation="2.2" floodColor="#4f46e5" floodOpacity="0.45" />
                </filter>
              </defs>

              {EDGES.map(([u, v]) => {
                const key = edgeKey(u, v);
                const gone = consumed.has(key);
                const active = snap.edge?.[0] === u && snap.edge?.[1] === v;
                return (
                  <path
                    key={key}
                    d={edgePath(u, v)}
                    fill="none"
                    stroke={active ? ROUTE_ACTIVE : gone ? ROUTE : "#c4c4c8"}
                    strokeWidth={active ? 2.4 : gone ? 2 : 1.6}
                    strokeDasharray={active ? "5 4" : undefined}
                    markerEnd={active ? "url(#kahn-arrow-active)" : gone ? "url(#kahn-arrow-done)" : "url(#kahn-arrow)"}
                    opacity={gone && !active ? 0.35 : 1}
                    style={{ transition: "stroke 180ms ease, opacity 180ms ease" }}
                  />
                );
              })}

              {Array.from({ length: V }, (_, id) => {
                const p = POS[id];
                const inResult = ordered.has(id);
                const inQueue = queued.has(id);
                const isCurrent = snap.current === id;
                const isNeighbor = snap.neighbor === id;
                const isScan = snap.scanned === id;
                const fill = inResult ? ROUTE : inQueue ? "#c7d2fe" : "#ffffff";
                const stroke = isCurrent || isNeighbor ? ROUTE_ACTIVE : inResult || inQueue ? ROUTE : "#a3a3a3";
                const text = inResult ? "#ffffff" : inQueue ? ROUTE_TEXT : "#3f3f46";
                return (
                  <g key={id}>
                    {isScan ? (
                      <circle cx={p.x} cy={p.y} r={NODE_R + 7} fill="none" stroke="#737373" strokeWidth={1.4} strokeDasharray="3 3" />
                    ) : null}
                    {isCurrent || isNeighbor ? (
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={NODE_R + 5}
                        fill="none"
                        stroke={isCurrent ? ROUTE_ACTIVE : ROUTE}
                        strokeWidth={1.5}
                        opacity={0.55}
                      />
                    ) : null}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={NODE_R}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={2}
                      filter={inResult || isCurrent ? "url(#kahn-pin-shadow)" : undefined}
                      style={{ transition: "fill 180ms ease, stroke 180ms ease" }}
                    />
                    <text
                      x={p.x}
                      y={p.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontFamily={MONO}
                      fontSize={14}
                      fontWeight={700}
                      fill={text}
                    >
                      {id}
                    </text>
                    <g>
                      <rect
                        x={p.x + 12}
                        y={p.y - 24}
                        width={22}
                        height={16}
                        rx={8}
                        fill={snap.justDecreased === id ? "#eef2ff" : "#ffffff"}
                        stroke={snap.justDecreased === id ? "#c7d2fe" : "#e4e4e7"}
                        strokeWidth={1}
                      />
                      <text
                        x={p.x + 23}
                        y={p.y - 16}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontFamily={FONT}
                        fontSize={10}
                        fontWeight={700}
                        fill={snap.indegree[id] === 0 ? ROUTE_TEXT : "#52525b"}
                      >
                        {snap.indegree[id]}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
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
                  {snap.current === null ? "–" : snap.current}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-neutral-500">v </span>
                <span className={`font-medium ${snap.neighbor === null ? "text-neutral-300" : "text-neutral-800"}`}>
                  {snap.neighbor === null ? "–" : snap.neighbor}
                </span>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11.5px] text-neutral-500">
                <span className="font-medium text-neutral-700">indegree[]</span>
                <span className="tabular-nums">0 means ready</span>
              </div>
              <div className="flex gap-1">
                {snap.indegree.map((value, id) => {
                  const active = snap.justDecreased === id || snap.scanned === id;
                  return (
                    <div
                      key={id}
                      className={`flex min-w-0 flex-1 flex-col items-center rounded-md border px-1 py-0.5 ${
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
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-[12px] font-mono font-bold ${
                          snap.justOffered === id
                            ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                            : index === 0
                              ? "border-indigo-300 bg-indigo-100 text-indigo-800"
                              : "border-neutral-200 bg-neutral-100 text-neutral-600"
                        }`}
                      >
                        {id}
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
              <div className="flex gap-1">
                {Array.from({ length: V }, (_, slot) => {
                  const filled = slot < snap.index;
                  const fresh = filled && slot === snap.index - 1 && snap.kind === "place";
                  return (
                    <div
                      key={slot}
                      title={filled ? String(snap.result[slot]) : "empty"}
                      className={`flex min-w-0 flex-1 flex-col items-center rounded-md border px-1 py-0.5 ${
                        fresh
                          ? "border-indigo-500 bg-indigo-600"
                          : filled
                            ? "border-indigo-300 bg-indigo-100"
                            : "border-neutral-200 bg-neutral-50"
                      }`}
                    >
                      <span className={`text-[9px] font-mono ${fresh ? "text-indigo-200" : "text-neutral-400"}`}>{slot}</span>
                      <span
                        className={`text-[12px] font-mono font-bold tabular-nums ${
                          fresh ? "text-white" : filled ? "text-indigo-800" : "text-neutral-300"
                        }`}
                      >
                        {filled ? snap.result[slot] : "·"}
                      </span>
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
