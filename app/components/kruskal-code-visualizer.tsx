"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

const N = 6;
const ROUTE = "#4f46e5";
const ROUTE_TEXT = "#4338ca";
const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";
const PALETTE = ["#4f46e5", "#0f766e", "#c2410c", "#7e22ce"];

const NAME = ["Substation", "Kheda", "Rampura", "Bhavli", "Sitapur", "Amli"];
const POS = [
  { x: 230, y: 214 },
  { x: 92, y: 214 },
  { x: 92, y: 78 },
  { x: 392, y: 214 },
  { x: 392, y: 78 },
  { x: 548, y: 214 },
];

type Edge = { src: number; dest: number; weight: number };
type Status = "waiting" | "taken" | "skipped";
type Mark = "init" | "sort" | "scan" | "cycle" | "link-right" | "link-left" | "record" | "stop" | "print";
type Kind = "init" | "sort" | "take" | "cycle" | "done";

type Step = {
  kind: Kind;
  marks: Mark[];
  caption: string;
  progress: string;
  parent: number[];
  size: number[];
  color: string[];
  order: number[];
  status: Status[];
  current: number | null;
  cost: number;
  selected: number;
};

const INPUT: Edge[] = [
  { src: 0, dest: 3, weight: 5 },
  { src: 1, dest: 2, weight: 2 },
  { src: 0, dest: 1, weight: 3 },
  { src: 3, dest: 4, weight: 2 },
  { src: 0, dest: 2, weight: 6 },
  { src: 3, dest: 5, weight: 6 },
];

const JAVA = [
  "class Edge {",
  "    int src;",
  "    int dest;",
  "    int weight;",
  "",
  "    Edge(int src, int dest, int weight) {",
  "        this.src = src;",
  "        this.dest = dest;",
  "        this.weight = weight;",
  "    }",
  "}",
  "",
  "class DSU {",
  "    int[] parent;",
  "    int[] size;",
  "",
  "    DSU(int n) {",
  "        parent = new int[n];",
  "        size = new int[n];",
  "",
  "        for (int i = 0; i < n; i++) {",
  "            parent[i] = i;",
  "            size[i] = 1;",
  "        }",
  "    }",
  "",
  "    // Find ultimate parent with path compression",
  "    int find(int node) {",
  "        if (parent[node] != node) {",
  "            parent[node] = find(parent[node]);",
  "        }",
  "",
  "        return parent[node];",
  "    }",
  "",
  "    // Merge two components using union by size",
  "    boolean union(int u, int v) {",
  "        int rootU = find(u);",
  "        int rootV = find(v);",
  "",
  "        // Same component: adding this edge creates a cycle",
  "        if (rootU == rootV) {",
  "            return false;",
  "        }",
  "",
  "        // Attach smaller component to larger component",
  "        if (size[rootU] < size[rootV]) {",
  "            parent[rootU] = rootV;",
  "            size[rootV] += size[rootU];",
  "        } else {",
  "            parent[rootV] = rootU;",
  "            size[rootU] += size[rootV];",
  "        }",
  "",
  "        return true;",
  "    }",
  "}",
  "",
  "public class KruskalMST {",
  "",
  "    static void findMST(int V, List<Edge> edges) {",
  "",
  "        // Step 1: Sort edges by increasing weight",
  "        edges.sort(Comparator.comparingInt(e -> e.weight));",
  "",
  "        // Step 2: Initialize DSU",
  "        DSU dsu = new DSU(V);",
  "",
  "        int mstCost = 0;",
  "        int edgesSelected = 0;",
  "",
  "        List<Edge> mstEdges = new ArrayList<>();",
  "",
  "        // Step 3: Process edges in increasing order",
  "        for (Edge edge : edges) {",
  "",
  "            // Step 4: Include edge only if it connects",
  "            // two different components",
  "            if (dsu.union(edge.src, edge.dest)) {",
  "",
  "                mstCost += edge.weight;",
  "                edgesSelected++;",
  "                mstEdges.add(edge);",
  "",
  "                // Step 5: MST requires exactly V - 1 edges",
  "                if (edgesSelected == V - 1) {",
  "                    break;",
  "                }",
  "            }",
  "        }",
  "",
  "        // Step 6: Check whether the graph is connected",
  "        if (edgesSelected != V - 1) {",
  "            System.out.println(\"MST does not exist\");",
  "            return;",
  "        }",
  "",
  "        // Print selected MST edges",
  "        System.out.println(\"Edges in MST:\");",
  "",
  "        for (Edge edge : mstEdges) {",
  "            System.out.println(",
  "                edge.src + \" - \" + edge.dest",
  "                + \" : \" + edge.weight",
  "            );",
  "        }",
  "",
  "        System.out.println(\"Minimum MST Cost: \" + mstCost);",
  "    }",
  "}",
];

const SNIPPETS: Record<Mark, string[]> = {
  init: ["DSU dsu = new DSU(V);", "for (int i = 0; i < n; i++)", "parent[i] = i;", "size[i] = 1;"],
  sort: ["edges.sort(Comparator.comparingInt(e -> e.weight));"],
  scan: ["for (Edge edge : edges)", "if (dsu.union(edge.src, edge.dest))"],
  cycle: ["if (rootU == rootV)", "return false;"],
  "link-right": ["parent[rootU] = rootV;", "size[rootV] += size[rootU];"],
  "link-left": ["parent[rootV] = rootU;", "size[rootU] += size[rootV];"],
  record: ["mstCost += edge.weight;", "edgesSelected++;", "mstEdges.add(edge);"],
  stop: ["if (edgesSelected == V - 1)", "break;"],
  print: ["System.out.println(\"Edges in MST:\");", "System.out.println(\"Minimum MST Cost: \" + mstCost);"],
};

const LINES: Record<Mark, number[]> = Object.fromEntries(
  (Object.keys(SNIPPETS) as Mark[]).map((mark) => [
    mark,
    SNIPPETS[mark].map((snippet) => {
      const index = JAVA.findIndex((line) => line.includes(snippet));
      if (index === -1) throw new Error(`Missing code line: ${snippet}`);
      return index;
    }),
  ]),
) as Record<Mark, number[]>;

function edgeName(edge: Edge) {
  return `${NAME[edge.src]} to ${NAME[edge.dest]}`;
}

function edgeKey(edge: Edge) {
  return edge.src < edge.dest ? `${edge.src}|${edge.dest}` : `${edge.dest}|${edge.src}`;
}

const STEPS: Step[] = (() => {
  const parent = Array.from({ length: N }, (_, index) => index);
  const size = Array.from({ length: N }, () => 1);
  const color = Array.from({ length: N }, () => "#a1a1aa");
  const rootColor = new Map<number, string>();
  let palette = 0;
  const status: Status[] = Array.from({ length: INPUT.length }, () => "waiting");
  const inputOrder = INPUT.map((_, index) => index);
  const sorted = [...inputOrder].sort((a, b) => INPUT[a].weight - INPUT[b].weight || a - b);
  let cost = 0;
  let selected = 0;
  const steps: Step[] = [];

  function find(node: number): number {
    if (parent[node] !== node) parent[node] = find(parent[node]);
    return parent[node];
  }

  function rootOf(node: number) {
    let cursor = node;
    while (parent[cursor] !== cursor) cursor = parent[cursor];
    return cursor;
  }

  function paint(root: number) {
    const kept = size[root] === N ? ROUTE : (rootColor.get(root) ?? PALETTE[palette++]);
    rootColor.set(root, kept);
    for (let index = 0; index < N; index += 1) {
      if (rootOf(index) === root) color[index] = kept;
    }
  }

  function push(partial: Omit<Step, "parent" | "size" | "color" | "status" | "cost" | "selected">) {
    steps.push({
      ...partial,
      parent: [...parent],
      size: [...size],
      color: [...color],
      status: [...status],
      cost,
      selected,
    });
  }

  push({
    kind: "init",
    marks: ["init"],
    caption: "Each place starts as its own group. parent[i] is i, and size[i] is 1.",
    progress: "Initialize DSU",
    order: inputOrder,
    current: null,
  });

  push({
    kind: "sort",
    marks: ["sort"],
    caption: "The edges are sorted by weight, so the cheapest cable is considered first.",
    progress: "Sort the edges",
    order: sorted,
    current: null,
  });

  for (const index of sorted) {
    const edge = INPUT[index];
    const rootU = find(edge.src);
    const rootV = find(edge.dest);
    if (rootU === rootV) {
      status[index] = "skipped";
      push({
        kind: "cycle",
        marks: ["scan", "cycle"],
        caption: `${edgeName(edge)} weighs ${edge.weight}, but ${NAME[edge.src]} and ${NAME[edge.dest]} are already in one group. union returns false, so the edge is skipped.`,
        progress: `Skip ${edgeName(edge)}`,
        order: sorted,
        current: index,
      });
      continue;
    }
    let link: "link-left" | "link-right";
    if (size[rootU] < size[rootV]) {
      parent[rootU] = rootV;
      size[rootV] += size[rootU];
      link = "link-right";
      paint(rootV);
    } else {
      parent[rootV] = rootU;
      size[rootU] += size[rootV];
      link = "link-left";
      paint(rootU);
    }
    cost += edge.weight;
    selected += 1;
    status[index] = "taken";
    const marks: Mark[] = ["scan", link, "record"];
    let caption = `${edgeName(edge)} weighs ${edge.weight} and joins two groups. It is added, and the cost is now ${cost}.`;
    if (selected === N - 1) {
      marks.push("stop");
      caption = `${edgeName(edge)} weighs ${edge.weight} and joins the last two groups. ${N - 1} edges connect ${N} places, so the loop stops. The cost is ${cost}.`;
    }
    push({
      kind: "take",
      marks,
      caption,
      progress: `Add ${edgeName(edge)}`,
      order: sorted,
      current: index,
    });
    if (selected === N - 1) break;
  }

  push({
    kind: "done",
    marks: ["print"],
    caption: `The selected edges connect every place. The minimum cost is ${cost}.`,
    progress: "Print the tree",
    order: sorted,
    current: null,
  });

  if (selected !== N - 1 || cost !== 18) throw new Error(`Kruskal dry run ended at ${selected} edges and cost ${cost}`);
  return steps;
})();

function colorize(text: string): ReactNode {
  const commentAt = text.indexOf("//");
  const code = commentAt >= 0 ? text.slice(0, commentAt) : text;
  const comment = commentAt >= 0 ? text.slice(commentAt) : "";
  const keywords = /\b(class|int|void|boolean|if|else|for|new|return|static|public)\b/g;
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

function pillAt(edge: Edge) {
  const a = POS[edge.src];
  const b = POS[edge.dest];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: (a.x + b.x) / 2 + (-dy / length) * 16, y: (a.y + b.y) / 2 + (dx / length) * 16 };
}

export default function KruskalCodeVisualizer() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const snap = STEPS[step];
  const done = step === STEPS.length - 1;
  const activeLines = snap.marks.flatMap((mark) => LINES[mark]);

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
    const lineTop = line.offsetTop;
    const lineBottom = lineTop + line.offsetHeight * Math.max(activeLines.length, 1);
    if (lineTop < scroller.scrollTop || lineBottom > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTo({ top: Math.max(0, lineTop - 24) });
    }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  function goTo(next: number) {
    setPlaying(false);
    setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
  }

  const currentEdge = snap.current === null ? null : INPUT[snap.current];

  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div className="flex items-center gap-2 border-b border-neutral-200 px-3 py-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">Java</span>
        <span className="text-[12px] text-neutral-500">Kruskal on six places from the cable map</span>
      </div>
      <div className="flex flex-col min-[520px]:h-[640px] min-[520px]:flex-row">
        <div ref={scrollerRef} className="max-h-[320px] min-h-0 overflow-auto bg-neutral-50 min-[520px]:max-h-none min-[520px]:w-1/2 min-[520px]:shrink-0 min-[520px]:border-r min-[520px]:border-neutral-200">
          <div className="w-max min-w-full py-2">
            {JAVA.map((text, lineIndex) => {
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
                  <span className="whitespace-pre font-mono text-neutral-800">{text.length > 0 ? colorize(text) : " "}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col border-t border-neutral-200 min-[520px]:border-t-0">
          <div className="relative min-h-[280px] flex-1 bg-[#eef1f4]">
            <svg viewBox="0 0 640 360" className="block h-full w-full" role="img" aria-label={`${snap.progress}. ${snap.caption}`}>
              {INPUT.map((edge, index) => {
                const a = POS[edge.src];
                const b = POS[edge.dest];
                const state = snap.status[index];
                const active = snap.current === index;
                return (
                  <line
                    key={`cable-${edgeKey(edge)}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={state === "taken" ? ROUTE : "#c4c4c8"}
                    strokeWidth={state === "taken" ? 7 : 6}
                    strokeLinecap="round"
                    opacity={active && state !== "taken" ? 0.35 : 1}
                  />
                );
              })}
              {currentEdge ? (
                <line
                  x1={POS[currentEdge.src].x}
                  y1={POS[currentEdge.src].y}
                  x2={POS[currentEdge.dest].x}
                  y2={POS[currentEdge.dest].y}
                  stroke={snap.kind === "cycle" ? "#e11d48" : ROUTE}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray="7 7"
                />
              ) : null}
              {INPUT.map((edge, index) => {
                const spot = pillAt(edge);
                const state = snap.status[index];
                const active = snap.current === index;
                const fill = state === "taken" ? "#eef2ff" : active && snap.kind === "cycle" ? "#fff1f2" : "#ffffff";
                const stroke = state === "taken" ? "#c7d2fe" : active && snap.kind === "cycle" ? "#fda4af" : "#e4e4e7";
                const text = state === "taken" ? ROUTE_TEXT : active && snap.kind === "cycle" ? "#be123c" : "#3f3f46";
                return (
                  <g key={`cost-${edgeKey(edge)}`}>
                    <rect x={spot.x - 16} y={spot.y - 9} width={32} height={18} rx={9} fill={fill} stroke={stroke} />
                    <text x={spot.x} y={spot.y} textAnchor="middle" dominantBaseline="central" fontFamily={FONT} fontSize={11} fontWeight={700} fill={text}>
                      {edge.weight}
                    </text>
                  </g>
                );
              })}
              {POS.map((spot, index) => (
                <g key={NAME[index]}>
                  <circle cx={spot.x} cy={spot.y} r={8} fill={snap.color[index]} />
                  <circle cx={spot.x} cy={spot.y} r={2.4} fill="#ffffff" />
                  <text
                    x={spot.x}
                    y={index === 2 || index === 4 ? spot.y - 18 : spot.y + 22}
                    textAnchor="middle"
                    fontFamily={FONT}
                    fontSize={12}
                    fontWeight={600}
                    fill="#27272a"
                  >
                    {NAME[index]}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <div className="shrink-0 space-y-3 border-t border-neutral-200 px-3 py-3">
            <div className="flex items-center gap-3" aria-live="polite">
              <span className="w-[88px] shrink-0 rounded-md bg-indigo-50 py-1 text-center text-[10.5px] font-semibold uppercase tracking-wide text-indigo-700">
                {snap.kind === "cycle" ? "Skip" : snap.kind === "take" ? "Add" : snap.kind === "done" ? "Done" : "Setup"}
              </span>
              <p className="min-w-0 flex-1 text-[12.5px] leading-snug text-neutral-800">{snap.caption}</p>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-[11.5px] text-neutral-500">
                <span className="font-medium text-neutral-700">{snap.kind === "init" ? "Edges" : "Sorted edges"}</span>
                <span className="tabular-nums">
                  cost {snap.cost} · {snap.selected} of {N - 1}
                </span>
              </div>
              <div className="flex gap-1 overflow-x-auto">
                {snap.order.map((index) => {
                  const edge = INPUT[index];
                  const state = snap.status[index];
                  const active = snap.current === index;
                  return (
                    <span
                      key={`${edge.src}-${edge.dest}`}
                      className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                        active
                          ? snap.kind === "cycle"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-indigo-50 text-indigo-700"
                          : state === "taken"
                            ? "bg-indigo-50 text-indigo-700"
                            : state === "skipped"
                              ? "bg-neutral-50 text-neutral-400 line-through"
                              : "bg-neutral-100 text-neutral-600"
                      }`}
                    >
                      {edge.weight}
                    </span>
                  );
                })}
              </div>
            </div>
            <p className="text-[11px] text-neutral-500">0 Substation · 1 Kheda · 2 Rampura · 3 Bhavli · 4 Sitapur · 5 Amli</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
              <div className="min-w-0">
                <dt className="text-[11px] text-neutral-500">parent</dt>
                <dd className="truncate font-medium text-neutral-800">{snap.parent.join(" ")}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] text-neutral-500">size</dt>
                <dd className="truncate font-medium text-neutral-800">{snap.size.join(" ")}</dd>
              </div>
            </dl>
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
