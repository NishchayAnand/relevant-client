"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { GripVertical, Maximize2, Minimize2, Pause, Play, RotateCcw } from "lucide-react";
import { LanguageMenu, type Language } from "./dijkstra-code-visualizer";

const N = 11;
const VB_W = 1240;
const VB_H = 700;
const VIEW = { x: 0, y: 0, width: VB_W, height: VB_H };
const MIN_ZOOM = 1;
const MAX_ZOOM = 2.25;
const ZOOM_STEP = 0.25;
const SPLIT_MIN = 30;
const SPLIT_MAX = 70;
const ROUTE = "#4f46e5";
const ROUTE_TEXT = "#4338ca";
const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";

const NAME = ["Substation", "Rampura", "Kheda", "Devpur", "Amli", "Sitapur", "Bhavli", "Nandgaon", "Chandod", "Vadgam", "Paldi"];
const SHORT = ["Sub", "Ram", "Khe", "Dev", "Aml", "Sit", "Bha", "Nan", "Cha", "Vad", "Pal"];
const POS = [
  { x: 450, y: 310 },
  { x: 210, y: 118 },
  { x: 210, y: 292 },
  { x: 210, y: 478 },
  { x: 420, y: 578 },
  { x: 640, y: 108 },
  { x: 760, y: 286 },
  { x: 980, y: 128 },
  { x: 760, y: 508 },
  { x: 1020, y: 478 },
  { x: 1140, y: 246 },
];
const LABEL_AT: Array<{ index: number; x: number; y: number; anchor: "above" | "below" | "left" | "right" }> = [
  { index: 1, x: 210, y: 96, anchor: "above" },
  { index: 5, x: 640, y: 86, anchor: "above" },
  { index: 7, x: 980, y: 106, anchor: "above" },
  { index: 2, x: 188, y: 292, anchor: "left" },
  { index: 3, x: 188, y: 478, anchor: "left" },
  { index: 0, x: 472, y: 352, anchor: "right" },
  { index: 6, x: 780, y: 318, anchor: "right" },
  { index: 10, x: 1162, y: 246, anchor: "right" },
  { index: 4, x: 420, y: 598, anchor: "below" },
  { index: 8, x: 760, y: 528, anchor: "below" },
  { index: 9, x: 1020, y: 498, anchor: "below" },
];

type Edge = { src: number; dest: number; weight: number };
type Offer = { src: number; dest: number; weight: number; id: number; seq: number };
type Mark = "start" | "graph" | "seed" | "pick" | "skip" | "grow" | "push" | "stop" | "print";
type Kind = "start" | "graph" | "seed" | "add" | "skip" | "done";

type Step = {
  kind: Kind;
  marks: Mark[];
  caption: string;
  progress: string;
  tree: number[] | null;
  fringe: Offer[] | null;
  mst: Offer[];
  cost: number | null;
  current: number | null;
  fresh: number[];
};

const INPUT: Edge[] = [
  { src: 0, dest: 5, weight: 8 },
  { src: 1, dest: 2, weight: 2 },
  { src: 6, dest: 10, weight: 10 },
  { src: 0, dest: 2, weight: 3 },
  { src: 4, dest: 6, weight: 6 },
  { src: 10, dest: 9, weight: 3 },
  { src: 0, dest: 3, weight: 9 },
  { src: 2, dest: 3, weight: 4 },
  { src: 5, dest: 7, weight: 6 },
  { src: 5, dest: 6, weight: 2 },
  { src: 4, dest: 8, weight: 9 },
  { src: 6, dest: 7, weight: 4 },
  { src: 0, dest: 1, weight: 6 },
  { src: 3, dest: 4, weight: 3 },
  { src: 7, dest: 10, weight: 7 },
  { src: 8, dest: 9, weight: 4 },
  { src: 0, dest: 6, weight: 5 },
  { src: 6, dest: 8, weight: 3 },
];

const TONES: Record<Kind, { badgeText: string; border: string }> = {
  start: { badgeText: "#475569", border: "#e2e8f0" },
  graph: { badgeText: "#4338ca", border: "#c7d2fe" },
  seed: { badgeText: "#475569", border: "#e2e8f0" },
  add: { badgeText: "#047857", border: "#bbf7d0" },
  skip: { badgeText: "#be123c", border: "#fecdd3" },
  done: { badgeText: "#6d28d9", border: "#ddd6fe" },
};

const JAVA = [
  "class Edge {",
  "    String src;",
  "    String dest;",
  "    int weight;",
  "    int order;",
  "",
  "    Edge(String src, String dest, int weight) {",
  "        this.src = src;",
  "        this.dest = dest;",
  "        this.weight = weight;",
  "    }",
  "}",
  "",
  "public class PrimMST {",
  "",
  "    static void findMST(",
  "        List<String> places,",
  "        List<Edge> edges",
  "    ) {",
  "",
  "        Map<String, List<Edge>> graph =",
  "            new HashMap<>();",
  "",
  "        for (String place : places) {",
  "            graph.put(place, new ArrayList<>());",
  "        }",
  "",
  "        for (Edge edge : edges) {",
  "            graph.get(edge.src).add(edge);",
  "            graph.get(edge.dest).add(new Edge(",
  "                edge.dest, edge.src, edge.weight",
  "            ));",
  "        }",
  "",
  "        String start = places.get(0);",
  "        PriorityQueue<Edge> fringe =",
  "            new PriorityQueue<>(",
  "            (a, b) -> a.weight != b.weight",
  "                ? a.weight - b.weight",
  "                : a.order - b.order",
  "        );",
  "        Set<String> inTree = new HashSet<>();",
  "        int order = 0;",
  "",
  "        inTree.add(start);",
  "",
  "        for (Edge edge : graph.get(start)) {",
  "            edge.order = order++;",
  "            fringe.add(edge);",
  "        }",
  "",
  "        int mstCost = 0;",
  "        List<Edge> mstEdges = new ArrayList<>();",
  "",
  "        while (!fringe.isEmpty()",
  "            && mstEdges.size() < places.size() - 1) {",
  "",
  "            Edge edge = fringe.poll();",
  "",
  "            if (inTree.contains(edge.dest)) {",
  "                continue;",
  "            }",
  "",
  "            inTree.add(edge.dest);",
  "            mstCost += edge.weight;",
  "            mstEdges.add(edge);",
  "",
  "            for (Edge next : graph.get(edge.dest)) {",
  "                if (!inTree.contains(next.dest)) {",
  "                    next.order = order++;",
  "                    fringe.add(next);",
  "                }",
  "            }",
  "        }",
  "",
  "        if (mstEdges.size() != places.size() - 1) {",
  "            System.out.println(\"MST does not exist\");",
  "            return;",
  "        }",
  "",
  "        System.out.println(",
  "            \"Minimum MST Cost: \" + mstCost",
  "        );",
  "    }",
  "}",
];

const PYTHON = [
  "import heapq",
  "",
  "",
  "class Edge:",
  "    def __init__(",
  "        self, src: str, dest: str, weight: int",
  "    ):",
  "        self.src = src",
  "        self.dest = dest",
  "        self.weight = weight",
  "",
  "",
  "def find_mst(places: list[str], edges: list[Edge]):",
  "",
  "    graph = {place: [] for place in places}",
  "",
  "    for edge in edges:",
  "        graph[edge.src].append(edge)",
  "        graph[edge.dest].append(",
  "            Edge(edge.dest, edge.src, edge.weight)",
  "        )",
  "",
  "    start = places[0]",
  "    fringe = []",
  "    in_tree = {start}",
  "    seq = 0",
  "",
  "    for edge in graph[start]:",
  "        heapq.heappush(",
  "            fringe, (edge.weight, seq, edge)",
  "        )",
  "        seq += 1",
  "",
  "    mst_cost = 0",
  "    mst_edges = []",
  "",
  "    while (",
  "        fringe",
  "        and len(mst_edges) < len(places) - 1",
  "    ):",
  "        _, _, edge = heapq.heappop(fringe)",
  "",
  "        if edge.dest in in_tree:",
  "            continue",
  "",
  "        in_tree.add(edge.dest)",
  "        mst_cost += edge.weight",
  "        mst_edges.append(edge)",
  "",
  "        for nxt in graph[edge.dest]:",
  "            if nxt.dest not in in_tree:",
  "                heapq.heappush(",
  "                    fringe, (nxt.weight, seq, nxt)",
  "                )",
  "                seq += 1",
  "",
  "    if len(mst_edges) != len(places) - 1:",
  "        print(\"MST does not exist\")",
  "        return",
  "",
  "    print(\"Minimum MST Cost: \" + str(mst_cost))",
];

const CODE: Record<Language, string[]> = { java: JAVA, python: PYTHON };

const SNIPPETS: Record<Language, Record<Mark, string[]>> = {
  java: {
    start: ["static void findMST(", "List<String> places,", "List<Edge> edges"],
    graph: ["for (String place : places)", "graph.put(place, new ArrayList<>());", "for (Edge edge : edges)", "edge.dest, edge.src, edge.weight"],
    seed: ["String start = places.get(0);", "inTree.add(start);", "for (Edge edge : graph.get(start))", "edge.order = order++;", "fringe.add(edge);"],
    pick: ["Edge edge = fringe.poll();"],
    skip: ["if (inTree.contains(edge.dest))", "continue;"],
    grow: ["inTree.add(edge.dest);", "mstCost += edge.weight;", "mstEdges.add(edge);"],
    push: ["for (Edge next : graph.get(edge.dest))", "next.order = order++;", "fringe.add(next);"],
    stop: ["mstEdges.size() < places.size() - 1"],
    print: ["Minimum MST Cost: \" + mstCost"],
  },
  python: {
    start: ["def find_mst(places: list[str], edges: list[Edge]):"],
    graph: ["graph = {place: [] for place in places}", "for edge in edges:", "Edge(edge.dest, edge.src, edge.weight)"],
    seed: ["start = places[0]", "in_tree = {start}", "for edge in graph[start]:", "fringe, (edge.weight, seq, edge)"],
    pick: ["_, _, edge = heapq.heappop(fringe)"],
    skip: ["if edge.dest in in_tree:", "continue"],
    grow: ["in_tree.add(edge.dest)", "mst_cost += edge.weight", "mst_edges.append(edge)"],
    push: ["for nxt in graph[edge.dest]:", "fringe, (nxt.weight, seq, nxt)"],
    stop: ["and len(mst_edges) < len(places) - 1"],
    print: ["print(\"Minimum MST Cost: \" + str(mst_cost))"],
  },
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

const STEPS: Step[] = (() => {
  const adj: Array<Array<Omit<Offer, "seq">>> = Array.from({ length: N }, () => []);
  INPUT.forEach((edge, id) => {
    adj[edge.src].push({ src: edge.src, dest: edge.dest, weight: edge.weight, id });
    adj[edge.dest].push({ src: edge.dest, dest: edge.src, weight: edge.weight, id });
  });
  const tree: number[] = [];
  const fringe: Offer[] = [];
  const mst: Offer[] = [];
  let seq = 0;
  let cost = 0;
  let ready = false;
  const steps: Step[] = [];

  function offerFrom(node: number) {
    const fresh: number[] = [];
    for (const edge of adj[node]) {
      if (tree.includes(edge.dest)) continue;
      const item = { ...edge, seq: seq++ };
      fringe.push(item);
      fresh.push(item.seq);
    }
    return fresh;
  }

  function push(partial: Omit<Step, "tree" | "fringe" | "mst" | "cost">) {
    fringe.sort((a, b) => a.weight - b.weight || a.seq - b.seq);
    steps.push({
      ...partial,
      tree: ready ? [...tree] : null,
      fringe: ready ? fringe.map((item) => ({ ...item })) : null,
      mst: ready ? mst.map((item) => ({ ...item })) : [],
      cost: ready ? cost : null,
    });
  }

  push({
    kind: "start",
    marks: ["start"],
    caption: "`findMST` receives the place names and the cables. The tree has not been started.",
    progress: "Before the tree starts",
    current: null,
    fresh: [],
  });

  push({
    kind: "graph",
    marks: ["graph"],
    caption: "Each cable is stored from both villages, so the tree can grow across it either way.",
    progress: "Build the adjacency lists",
    current: null,
    fresh: [],
  });

  tree.push(0);
  ready = true;
  push({
    kind: "seed",
    marks: ["seed"],
    caption: "The tree starts at `Substation`. Cables leaving it become the fringe.",
    progress: "Start at the substation",
    current: null,
    fresh: offerFrom(0),
  });

  while (fringe.length > 0 && mst.length < N - 1) {
    const edge = fringe.shift();
    if (!edge) break;
    if (tree.includes(edge.dest)) {
      push({
        kind: "skip",
        marks: ["pick", "skip"],
        caption: `\`${NAME[edge.src]}–${NAME[edge.dest]}\` leads to a place already in the tree, so it is skipped.`,
        progress: `Skip ${NAME[edge.src]} to ${NAME[edge.dest]}`,
        current: edge.id,
        fresh: [],
      });
      continue;
    }
    tree.push(edge.dest);
    cost += edge.weight;
    mst.push(edge);
    const last = mst.length === N - 1;
    push({
      kind: "add",
      marks: last ? ["pick", "grow", "push", "stop"] : ["pick", "grow", "push"],
      caption: last
        ? `\`${NAME[edge.src]}–${NAME[edge.dest]}\` joins the last place. \`mstCost\` is \`${cost}\`.`
        : `\`${NAME[edge.src]}–${NAME[edge.dest]}\` is the cheapest cable leaving the tree. \`mstCost\` is \`${cost}\`.`,
      progress: `Add ${NAME[edge.src]} to ${NAME[edge.dest]}`,
      current: edge.id,
      fresh: offerFrom(edge.dest),
    });
  }

  push({
    kind: "done",
    marks: ["print"],
    caption: `Every place is in the tree. The minimum cost is \`${cost}\`.`,
    progress: "Print the cost",
    current: null,
    fresh: [],
  });

  if (tree.length !== N || mst.length !== N - 1 || cost !== 33) {
    throw new Error(`Prim dry run ended with ${tree.length} places, ${mst.length} edges, and cost ${cost}`);
  }
  return steps;
})();

function clampZoom(value: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
}

function clampOrigin(x: number, y: number, width: number, height: number) {
  const loX = Math.min(VIEW.x, VIEW.x + VIEW.width - width);
  const hiX = Math.max(VIEW.x, VIEW.x + VIEW.width - width);
  const loY = Math.min(VIEW.y, VIEW.y + VIEW.height - height);
  const hiY = Math.max(VIEW.y, VIEW.y + VIEW.height - height);
  return {
    x: Math.min(hiX, Math.max(loX, x)),
    y: Math.min(hiY, Math.max(loY, y)),
  };
}

function colorize(text: string, language: Language): ReactNode {
  const commentAt = text.indexOf(language === "python" ? "#" : "//");
  const code = commentAt >= 0 ? text.slice(0, commentAt) : text;
  const comment = commentAt >= 0 ? text.slice(commentAt) : "";
  const keywords =
    language === "python"
      ? /\b(class|def|if|else|for|in|return|and|not|while|import|str|int)\b/g
      : /\b(class|int|void|if|else|for|new|return|static|public|String|while)\b/g;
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

function edgeKey(edge: Edge) {
  return edge.src < edge.dest ? `${edge.src}|${edge.dest}` : `${edge.dest}|${edge.src}`;
}

function pillAt(edge: Edge) {
  const a = POS[edge.src];
  const b = POS[edge.dest];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: (a.x + b.x) / 2 + (-dy / length) * 16, y: (a.y + b.y) / 2 + (dx / length) * 16 };
}

export default function PrimCodeVisualizer() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [language, setLanguage] = useState<Language>("java");
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [origin, setOrigin] = useState({ x: VIEW.x, y: VIEW.y });
  const [dragging, setDragging] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [split, setSplit] = useState(50);
  const [resizing, setResizing] = useState(false);
  const drag = useRef<{ pointerId: number; x: number; y: number; originX: number; originY: number } | null>(null);
  const resizingRef = useRef(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const splitRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const snap = STEPS[step];
  const previous = step > 0 ? STEPS[step - 1] : null;
  const done = step === STEPS.length - 1;
  const code = CODE[language];
  const activeLines = snap.marks.flatMap((mark) => LINES[language][mark]);
  const tree = new Set(snap.tree ?? []);
  const taken = new Set(snap.mst.map((edge) => edge.id));
  const currentEdge = snap.current === null ? null : INPUT[snap.current];

  useEffect(() => {
    if (!playing || done) return;
    const timer = setTimeout(() => setStep((value) => Math.min(STEPS.length - 1, value + 1)), 1100);
    return () => clearTimeout(timer);
  }, [playing, done, step]);

  useEffect(() => {
    if (done) setPlaying(false);
  }, [done]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const line = lineRefs.current[Math.min(...activeLines)];
    if (!scroller || !line) return;
    const scrollerRect = scroller.getBoundingClientRect();
    const lineRect = line.getBoundingClientRect();
    if (lineRect.top < scrollerRect.top + 8 || lineRect.bottom > scrollerRect.bottom - 8) {
      scroller.scrollTop += lineRect.top - scrollerRect.top - 24;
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
    setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
  }

  const frameWidth = VIEW.width / zoom;
  const frameHeight = VIEW.height / zoom;

  function changeZoom(direction: 1 | -1) {
    const next = clampZoom(zoom + direction * ZOOM_STEP);
    if (next === zoom) return;
    const centerX = origin.x + frameWidth / 2;
    const centerY = origin.y + frameHeight / 2;
    const nextWidth = VIEW.width / next;
    const nextHeight = VIEW.height / next;
    setZoom(next);
    setOrigin(clampOrigin(centerX - nextWidth / 2, centerY - nextHeight / 2, nextWidth, nextHeight));
  }

  function onPointerDown(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0) return;
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, originX: origin.x, originY: origin.y };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is only available for an active pointer.
    }
    setDragging(true);
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const rect = event.currentTarget.getBoundingClientRect();
    const fit = zoom <= MIN_ZOOM ? Math.min : Math.max;
    const scale = fit(rect.width / frameWidth, rect.height / frameHeight) || 1;
    setOrigin(clampOrigin(start.originX - dx / scale, start.originY - dy / scale, frameWidth, frameHeight));
  }

  function endDrag(event: PointerEvent<SVGSVGElement>) {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  }

  function clampSplit(value: number) {
    return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, value));
  }

  function applySplit(clientX: number) {
    const bounds = splitRef.current?.getBoundingClientRect();
    const codeBounds = scrollerRef.current?.getBoundingClientRect();
    if (!bounds || !codeBounds || Math.abs(codeBounds.top - bounds.top) > 8) return;
    setSplit(clampSplit(((clientX - bounds.left) / bounds.width) * 100));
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
    applySplit(event.clientX);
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

  const joined = snap.kind === "add" ? (snap.tree?.[snap.tree.length - 1] ?? null) : snap.kind === "seed" ? 0 : null;

  return (
    <div
      id="prim-visualizer"
      ref={rootRef}
      className={`not-prose overflow-hidden bg-white ${fullscreen ? "flex h-full w-full flex-col" : "my-6 rounded-2xl border border-neutral-200"}`}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-neutral-200 px-3 py-2">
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
        style={{ "--prim-split": `${split}%` } as CSSProperties}
        className={`flex min-h-0 flex-col min-[520px]:flex-row ${fullscreen ? "flex-1" : "min-[520px]:h-[720px]"}`}
      >
        <div
          ref={scrollerRef}
          className="max-h-[320px] min-h-0 overflow-auto bg-neutral-50 min-[520px]:max-h-none min-[520px]:w-[var(--prim-split)] min-[520px]:shrink-0"
        >
          <div className="w-max min-w-full py-2">
            {code.map((text, lineIndex) => {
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
          className="group relative hidden w-px shrink-0 cursor-col-resize touch-none bg-neutral-200 outline-none min-[520px]:block"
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
        <div className="flex min-h-0 min-w-0 flex-1 flex-col border-t border-neutral-200 min-[520px]:border-t-0">
          <div className="relative min-h-[280px] flex-1 overflow-hidden bg-[#eef1f4]">
            <svg
              viewBox={`${origin.x} ${origin.y} ${frameWidth} ${frameHeight}`}
              preserveAspectRatio={zoom <= MIN_ZOOM ? "xMidYMid meet" : "xMidYMid slice"}
              className={`block h-full w-full touch-none select-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
              role="img"
              aria-label={`${snap.progress}. ${snap.caption.replaceAll("`", "")}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <rect width={VB_W} height={VB_H} fill="#eef1f4" />
              {INPUT.map((edge, index) => {
                const a = POS[edge.src];
                const b = POS[edge.dest];
                const state = taken.has(index) ? "taken" : "waiting";
                return (
                  <line
                    key={`cable-${edgeKey(edge)}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={state === "taken" ? ROUTE : "#c4c4c8"}
                    strokeWidth={state === "taken" ? 8 : 7}
                    strokeLinecap="round"
                  />
                );
              })}
              {currentEdge ? (
                <line
                  x1={POS[currentEdge.src].x}
                  y1={POS[currentEdge.src].y}
                  x2={POS[currentEdge.dest].x}
                  y2={POS[currentEdge.dest].y}
                  stroke={snap.kind === "skip" ? "#e11d48" : ROUTE}
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeDasharray="7 7"
                />
              ) : null}
              {INPUT.map((edge, id) => {
                const spot = pillAt(edge);
                const active = snap.current === id;
                const isTaken = taken.has(id);
                const fill = isTaken ? "#eef2ff" : active && snap.kind === "skip" ? "#fff1f2" : "#ffffff";
                const stroke = isTaken ? "#c7d2fe" : active && snap.kind === "skip" ? "#fda4af" : "#e4e4e7";
                const text = isTaken ? ROUTE_TEXT : active && snap.kind === "skip" ? "#be123c" : "#3f3f46";
                return (
                  <g key={`cost-${edgeKey(edge)}`}>
                    <rect x={spot.x - 22} y={spot.y - 11} width={44} height={22} rx={11} fill={fill} stroke={stroke} />
                    <text x={spot.x} y={spot.y} textAnchor="middle" dominantBaseline="central" fontFamily={FONT} fontSize={14} fontWeight={700} fill={text}>
                      {edge.weight}
                    </text>
                  </g>
                );
              })}
              {POS.map((spot, index) => (
                <g key={NAME[index]}>
                  <circle cx={spot.x} cy={spot.y} r={index === joined ? 11 : 8} fill={tree.has(index) ? ROUTE : "#a1a1aa"} />
                  <circle cx={spot.x} cy={spot.y} r={2.6} fill="#ffffff" />
                </g>
              ))}
              {LABEL_AT.map((label) => (
                <text
                  key={NAME[label.index]}
                  x={label.x}
                  y={label.y}
                  textAnchor={label.anchor === "left" ? "end" : label.anchor === "right" ? "start" : "middle"}
                  dominantBaseline="central"
                  fontFamily={FONT}
                  fontSize={22}
                  fontWeight={600}
                  fill="#27272a"
                >
                  {NAME[label.index]}
                </text>
              ))}
            </svg>
            <div className="absolute bottom-3 right-3 z-10 flex flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white">
              <button
                type="button"
                aria-label="Zoom in"
                disabled={zoom >= MAX_ZOOM}
                onClick={() => changeZoom(1)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center border-b border-neutral-200 text-[16px] leading-none text-neutral-800 disabled:cursor-default disabled:text-neutral-300"
              >
                +
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                disabled={zoom <= MIN_ZOOM}
                onClick={() => changeZoom(-1)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center text-[16px] leading-none text-neutral-800 disabled:cursor-default disabled:text-neutral-300"
              >
                −
              </button>
            </div>
          </div>
          <div id="prim-state-panel" className="shrink-0 border-t border-neutral-200 px-3 py-3">
            <div className="divide-y divide-neutral-200">
              <div className="flex flex-col gap-1.5" aria-live="polite">
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em]" style={{ color: TONES[snap.kind].badgeText }}>
                    {kindLabel(snap.kind)}
                  </span>
                  <span className="h-px flex-1" style={{ background: TONES[snap.kind].border }} />
                </div>
                <p className="min-h-[3em] text-[13px] leading-[1.5] tracking-[0.005em] text-neutral-700 line-clamp-2">{renderNote(snap.caption)}</p>
              </div>
              <div className="py-2.5">
                <GutterRow label={language === "java" ? "inTree" : "in_tree"}>
                  <PlaceRow places={snap.tree} active={joined} />
                </GutterRow>
              </div>
              <div className="py-2.5">
                <GutterRow label="fringe">
                  <FringeRow items={snap.fringe} tree={snap.tree} fresh={snap.fresh} />
                </GutterRow>
              </div>
              <div className="py-2.5">
                <GutterRow label="variables">
                  <div className="grid min-w-0 items-stretch gap-1.5" style={{ gridTemplateColumns: "minmax(0, 1fr) 1px minmax(0, 1fr)" }}>
                    <VarCell
                      name="start"
                      value={snap.tree === null ? null : "Substation"}
                      active={previous?.tree == null && snap.tree != null}
                    />
                    <div className="bg-neutral-200" />
                    <VarCell
                      name={language === "java" ? "mstCost" : "mst_cost"}
                      value={snap.cost === null ? null : String(snap.cost)}
                      active={previous != null && previous.cost !== snap.cost && snap.cost !== null}
                    />
                  </div>
                </GutterRow>
              </div>
              <div className="py-2.5">
                <GutterRow label={language === "java" ? "mstEdges" : "mst_edges"}>
                  <FringeRow
                    items={snap.tree === null ? null : snap.mst}
                    tree={null}
                    fresh={snap.kind === "add" && snap.mst.length > 0 ? [snap.mst[snap.mst.length - 1].seq] : []}
                  />
                </GutterRow>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(0)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700"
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
          {step + 1} / {STEPS.length}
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

function kindLabel(kind: Kind) {
  if (kind === "graph") return "Graph";
  if (kind === "seed") return "Seed";
  if (kind === "add") return "Add";
  if (kind === "skip") return "Skip";
  if (kind === "done") return "Done";
  return "Start";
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

function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-neutral-500">{children}</div>;
}

function GutterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr] items-center gap-x-3">
      <SectionLabel>{label}</SectionLabel>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function EmptyValue({ ready, text }: { ready: boolean; text: string }) {
  return (
    <span className="flex min-h-[18px] items-center font-mono text-[11px]" style={{ color: ready ? "#171717" : "#d4d4d8" }}>
      {ready ? text : "—"}
    </span>
  );
}

function PlaceRow({ places, active }: { places: number[] | null; active: number | null }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const chip = activeRef.current;
    const scroller = scrollerRef.current;
    if (!chip || !scroller) return;
    const chipRect = chip.getBoundingClientRect();
    const scrollerRect = scroller.getBoundingClientRect();
    if (chipRect.right > scrollerRect.right) scroller.scrollLeft += chipRect.right - scrollerRect.right + 4;
  }, [places, active]);
  if (places === null) return <EmptyValue ready={false} text="" />;
  if (places.length === 0) return <EmptyValue ready text="{}" />;
  return (
    <div ref={scrollerRef} className="flex gap-0.5 overflow-x-auto [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none" }}>
      {places.map((place) => {
        const on = place === active;
        return (
          <span
            key={place}
            ref={on ? activeRef : null}
            title={NAME[place]}
            className={`shrink-0 whitespace-nowrap rounded px-1.5 py-[2px] font-mono text-[11px] ${on ? "bg-indigo-50 font-semibold text-indigo-700" : "text-indigo-700"}`}
          >
            {SHORT[place]}
          </span>
        );
      })}
    </div>
  );
}

function FringeRow({ items, tree, fresh }: { items: Offer[] | null; tree: number[] | null; fresh: number[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLSpanElement>(null);
  const freshKey = fresh.join(",");
  useEffect(() => {
    const chip = activeRef.current;
    const scroller = scrollerRef.current;
    if (!chip || !scroller) return;
    const chipRect = chip.getBoundingClientRect();
    const scrollerRect = scroller.getBoundingClientRect();
    if (chipRect.left < scrollerRect.left) scroller.scrollLeft -= scrollerRect.left - chipRect.left + 4;
    else if (chipRect.right > scrollerRect.right) scroller.scrollLeft += chipRect.right - scrollerRect.right + 4;
  }, [items, freshKey]);
  if (items === null) return <EmptyValue ready={false} text="" />;
  if (items.length === 0) return <EmptyValue ready text="[]" />;
  const inside = new Set(tree ?? []);
  const inMst = tree === null;
  const focusSeq = items.find((edge) => fresh.includes(edge.seq))?.seq ?? items[0]?.seq;
  return (
    <div ref={scrollerRef} className="flex gap-0.5 overflow-x-auto [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: "none" }}>
      {items.map((edge) => {
        const stale = tree !== null && inside.has(edge.dest);
        const marked = fresh.includes(edge.seq);
        return (
          <span
            key={edge.seq}
            ref={edge.seq === focusSeq ? activeRef : null}
            title={`${NAME[edge.src]}–${NAME[edge.dest]} · ${edge.weight}`}
            className={
              "shrink-0 whitespace-nowrap rounded px-1.5 py-[2px] font-mono text-[11px] " +
              (marked
                ? "bg-indigo-50 font-semibold text-indigo-700"
                : stale
                  ? "text-neutral-400 line-through"
                  : inMst
                    ? "text-indigo-700"
                    : "text-neutral-600")
            }
          >
            {SHORT[edge.src]}–{SHORT[edge.dest]} · {edge.weight}
          </span>
        );
      })}
    </div>
  );
}

function VarCell({ name, value, active }: { name: string; value: string | null; active: boolean }) {
  return (
    <div className="flex h-9 min-w-0 items-center justify-between gap-1 rounded-md px-1.5" style={{ background: active ? "#ecfdf5" : "transparent" }}>
      <span className="shrink-0 truncate font-mono text-[10px] font-medium" style={{ color: active ? "#047857" : "#737373" }}>
        {name}
      </span>
      <span className="shrink-0 text-[14px] font-bold leading-none" style={{ color: value === null ? "#d4d4d8" : active ? "#047857" : "#171717" }}>
        {value ?? "—"}
      </span>
    </div>
  );
}
