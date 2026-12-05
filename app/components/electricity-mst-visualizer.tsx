"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

const VB_W = 1240;
const VB_H = 700;
const VIEW = { x: 0, y: 0, width: VB_W, height: VB_H };
const MIN_ZOOM = 1;
const MAX_ZOOM = 2.25;
const ZOOM_STEP = 0.25;

const CABLE = "#c4c4c8";
const HINT = "#d97706";
const CHEAP = "#059669";
const ROUTE = "#4f46e5";
const ROUTE_TEXT = "#4338ca";
const ROUTE_ACTIVE = "#3730a3";
const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";

const IDS = [
  "sub",
  "rampura",
  "kheda",
  "devpur",
  "amli",
  "sitapur",
  "bhavli",
  "nandgaon",
  "chandod",
  "vadgam",
  "paldi",
] as const;

type Id = (typeof IDS)[number];
type Selection = Id | "all";
type Anchor = "above" | "below" | "left" | "right";
type Kind = "source" | "village";

const POS: Record<Id, { x: number; y: number }> = {
  rampura: { x: 210, y: 118 },
  kheda: { x: 210, y: 292 },
  devpur: { x: 210, y: 478 },
  amli: { x: 420, y: 578 },
  sub: { x: 450, y: 310 },
  sitapur: { x: 640, y: 108 },
  bhavli: { x: 760, y: 286 },
  nandgaon: { x: 980, y: 128 },
  chandod: { x: 760, y: 508 },
  vadgam: { x: 1020, y: 478 },
  paldi: { x: 1140, y: 246 },
};

type Cable = {
  u: Id;
  v: Id;
  cost: number;
  points: Array<[number, number]>;
};

function cable(u: Id, v: Id, cost: number, bends: Array<[number, number]> = []): Cable {
  return {
    u,
    v,
    cost,
    points: [[POS[u].x, POS[u].y], ...bends, [POS[v].x, POS[v].y]],
  };
}

const CABLES: Cable[] = [
  cable("rampura", "kheda", 2),
  cable("sitapur", "bhavli", 2),
  cable("sub", "kheda", 3),
  cable("devpur", "amli", 3),
  cable("bhavli", "chandod", 3),
  cable("paldi", "vadgam", 3),
  cable("kheda", "devpur", 4),
  cable("bhavli", "nandgaon", 4),
  cable("chandod", "vadgam", 4),
  cable("sub", "bhavli", 5),
  cable("sub", "rampura", 6),
  cable("sitapur", "nandgaon", 6),
  cable("amli", "bhavli", 6),
  cable("nandgaon", "paldi", 7),
  cable("sub", "sitapur", 8),
  cable("sub", "devpur", 9),
  cable("amli", "chandod", 9),
  cable("bhavli", "paldi", 10),
];

const LABELS: Array<{ id: Id; lines: string[]; x: number; y: number; anchor: Anchor; kind: Kind }> = [
  { id: "rampura", lines: ["Rampura"], x: 210, y: 96, anchor: "above", kind: "village" },
  { id: "sitapur", lines: ["Sitapur"], x: 640, y: 86, anchor: "above", kind: "village" },
  { id: "nandgaon", lines: ["Nandgaon"], x: 980, y: 106, anchor: "above", kind: "village" },
  { id: "kheda", lines: ["Kheda"], x: 188, y: 292, anchor: "left", kind: "village" },
  { id: "devpur", lines: ["Devpur"], x: 188, y: 478, anchor: "left", kind: "village" },
  { id: "sub", lines: ["Substation"], x: 472, y: 352, anchor: "right", kind: "source" },
  { id: "bhavli", lines: ["Bhavli"], x: 780, y: 318, anchor: "right", kind: "village" },
  { id: "paldi", lines: ["Paldi"], x: 1162, y: 246, anchor: "right", kind: "village" },
  { id: "amli", lines: ["Amli"], x: 420, y: 598, anchor: "below", kind: "village" },
  { id: "chandod", lines: ["Chandod"], x: 760, y: 528, anchor: "below", kind: "village" },
  { id: "vadgam", lines: ["Vadgam"], x: 1020, y: 498, anchor: "below", kind: "village" },
];

const PLACE: Record<Id, string> = Object.fromEntries(LABELS.map((label) => [label.id, label.lines.join(" ")])) as Record<Id, string>;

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

function edgeKey(u: Id, v: Id) {
  return u < v ? `${u}|${v}` : `${v}|${u}`;
}

function pathD(points: Array<[number, number]>) {
  return points.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
}

function edgeAnchor(points: Array<[number, number]>, fraction: number) {
  let total = 0;
  const lengths: number[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const len = Math.hypot(points[index + 1][0] - points[index][0], points[index + 1][1] - points[index][1]);
    lengths.push(len);
    total += len;
  }
  let remain = total * fraction;
  for (let index = 0; index < lengths.length; index += 1) {
    if (remain <= lengths[index] || index === lengths.length - 1) {
      const len = lengths[index] || 1;
      const t = lengths[index] === 0 ? 0 : remain / lengths[index];
      const [x0, y0] = points[index];
      const [x1, y1] = points[index + 1];
      return {
        x: x0 + (x1 - x0) * t,
        y: y0 + (y1 - y0) * t,
        nx: -(y1 - y0) / len,
        ny: (x1 - x0) / len,
      };
    }
    remain -= lengths[index];
  }
  return { x: points[0][0], y: points[0][1], nx: 0, ny: -1 };
}

function kruskal(cables: Cable[]) {
  const parent = Object.fromEntries(IDS.map((id) => [id, id])) as Record<Id, Id>;
  const find = (node: Id): Id => {
    let cursor = node;
    while (parent[cursor] !== cursor) {
      parent[cursor] = parent[parent[cursor]];
      cursor = parent[cursor];
    }
    return cursor;
  };
  const chosen: Cable[] = [];
  for (const item of [...cables].sort((a, b) => a.cost - b.cost)) {
    const rootU = find(item.u);
    const rootV = find(item.v);
    if (rootU === rootV) continue;
    parent[rootU] = rootV;
    chosen.push(item);
    if (chosen.length === IDS.length - 1) break;
  }
  return chosen;
}

const TREE = kruskal(CABLES);
const TREE_KEYS = new Set(TREE.map((item) => edgeKey(item.u, item.v)));

const SUPPLY = (() => {
  const next = new Map<Id, Id[]>();
  for (const id of IDS) next.set(id, []);
  for (const item of TREE) {
    next.get(item.u)?.push(item.v);
    next.get(item.v)?.push(item.u);
  }
  const parent = Object.fromEntries(IDS.map((id) => [id, null])) as Record<Id, Id | null>;
  const seen = new Set<Id>(["sub"]);
  const queue: Id[] = ["sub"];
  while (queue.length > 0) {
    const node = queue.shift() as Id;
    for (const other of next.get(node) ?? []) {
      if (seen.has(other)) continue;
      seen.add(other);
      parent[other] = node;
      queue.push(other);
    }
  }
  if (seen.size !== IDS.length) throw new Error("The chosen cables do not reach every village");
  const nodes = Object.fromEntries(IDS.map((id) => [id, [] as Id[]])) as Record<Id, Id[]>;
  const keys = Object.fromEntries(IDS.map((id) => [id, [] as string[]])) as Record<Id, string[]>;
  for (const id of IDS) {
    const path: Id[] = [];
    let cursor: Id | null = id;
    const guard = new Set<Id>();
    while (cursor && !guard.has(cursor)) {
      guard.add(cursor);
      path.push(cursor);
      cursor = parent[cursor];
    }
    path.reverse();
    nodes[id] = path;
    keys[id] = path.slice(0, -1).map((node, index) => edgeKey(node, path[index + 1]));
  }
  return { nodes, keys };
})();

const CLOTH = (() => {
  let seed = 41;
  const rnd = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const tracks: Array<{ d: string; width: number }> = [];
  const add = (x0: number, y0: number, x1: number, y1: number, width: number) => {
    const points: Array<[number, number]> = [[x0, y0]];
    if (rnd() < 0.35) {
      const t = 0.3 + rnd() * 0.4;
      points.push([x0 + (x1 - x0) * t + (rnd() - 0.5) * 14, y0 + (y1 - y0) * t + (rnd() - 0.5) * 14]);
    }
    points.push([x1, y1]);
    tracks.push({ d: pathD(points), width });
  };
  const xs: number[] = [];
  for (let x = -20; x < VB_W + 40; x += 46 + rnd() * 70) xs.push(x);
  const ys: number[] = [];
  for (let y = -16; y < VB_H + 30; y += 36 + rnd() * 52) ys.push(y);
  const jx = xs.map(() => ys.map(() => (rnd() - 0.5) * 18));
  const jy = xs.map(() => ys.map(() => (rnd() - 0.5) * 14));
  const px = (i: number, j: number) => xs[i] + jx[i][j];
  const py = (i: number, j: number) => ys[j] + jy[i][j];
  for (let j = 0; j < ys.length; j += 1) {
    for (let i = 0; i < xs.length - 1; i += 1) {
      if (rnd() < 0.24) continue;
      add(px(i, j), py(i, j), px(i + 1, j), py(i + 1, j), rnd() < 0.12 ? 1.4 : 0.9);
    }
  }
  for (let i = 0; i < xs.length; i += 1) {
    for (let j = 0; j < ys.length - 1; j += 1) {
      if (rnd() < 0.3) continue;
      add(px(i, j), py(i, j), px(i, j + 1), py(i, j + 1), rnd() < 0.1 ? 1.3 : 0.85);
    }
  }
  return tracks;
})();

const PILL_AT: Record<string, { x: number; y: number }> = (() => {
  const fontSize = 15;
  const lineH = 16;
  const nameBoxes = LABELS.map((label) => {
    const block = label.lines.length * lineH + (label.kind === "source" ? lineH : 0);
    const firstY =
      label.anchor === "above"
        ? label.y - block + 12
        : label.anchor === "below"
          ? label.y + 14
          : label.y - ((label.lines.length - 1) * lineH) / 2;
    const width = Math.max(...label.lines.map((line) => line.length), label.kind === "source" ? 4 : 0) * fontSize * 0.58;
    const x = label.anchor === "left" ? label.x - width : label.anchor === "right" ? label.x : label.x - width / 2;
    const y = firstY - fontSize * 0.85;
    return { x: x - 6, y: y - 4, x2: x + width + 6, y2: y + block + 4 };
  });
  const pins = IDS.map((id) => POS[id]);
  const hits = (x: number, y: number, box: { x: number; y: number; x2: number; y2: number }) =>
    x - 22 < box.x2 && x + 22 > box.x && y - 10 < box.y2 && y + 10 > box.y;
  const placed: Array<[number, number]> = [];
  const spots: Record<string, { x: number; y: number }> = {};
  const lengthOf = (points: Array<[number, number]>) =>
    points.slice(0, -1).reduce((sum, point, index) => sum + Math.hypot(points[index + 1][0] - point[0], points[index + 1][1] - point[1]), 0);
  for (const item of [...CABLES].sort((a, b) => lengthOf(a.points) - lengthOf(b.points))) {
    let best = { x: 0, y: 0 };
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const fraction of [0.5, 0.36, 0.64, 0.28, 0.72]) {
      const anchor = edgeAnchor(item.points, fraction);
      for (const sign of [1, -1]) {
        const x = anchor.x + anchor.nx * 16 * sign;
        const y = anchor.y + anchor.ny * 16 * sign;
        let score = 14 - Math.abs(fraction - 0.5) * 16;
        if (x < 26 || y < 18 || x > VB_W - 26 || y > VB_H - 18) score -= 800;
        if (nameBoxes.some((box) => hits(x, y, box))) score -= 600;
        let nearestPin = Number.POSITIVE_INFINITY;
        for (const pin of pins) nearestPin = Math.min(nearestPin, Math.hypot(pin.x - x, pin.y - y));
        if (nearestPin < 26) score -= (26 - nearestPin) * 18;
        let nearestLabel = Number.POSITIVE_INFINITY;
        for (const [bx, by] of placed) nearestLabel = Math.min(nearestLabel, Math.hypot(bx - x, by - y));
        if (nearestLabel < 46) score -= (46 - nearestLabel) * 12;
        score += Math.min(nearestPin, 70);
        score += Math.min(nearestLabel, 80);
        if (score > bestScore) {
          bestScore = score;
          best = { x, y };
        }
      }
    }
    spots[edgeKey(item.u, item.v)] = best;
    placed.push([best.x, best.y]);
  }
  return spots;
})();

const GROUP_COLOR = ["#4f46e5", "#0f766e", "#c2410c", "#be123c", "#1d4ed8", "#7e22ce", "#3f6212", "#a16207", "#0e7490", "#9d174d"];

type Stage = "intro" | "build" | "stop" | "done";
type Verdict = "take" | "cost" | "cycle";
type Offer = { cable: Cable; verdict: Verdict };
type Feedback = {
  good: boolean;
  kind: "take" | "cost" | "cycle" | "stop";
  title: string;
  body: string;
  key: string;
  action: string;
};

const CABLE_BY_KEY = Object.fromEntries(CABLES.map((item) => [edgeKey(item.u, item.v), item])) as Record<string, Cable>;

function lakh(cost: number) {
  return `₹${cost} lakh`;
}

function cableName(item: Cable) {
  return `${PLACE[item.u]} to ${PLACE[item.v]}`;
}

function compareCables(a: Cable, b: Cable) {
  return a.cost - b.cost || edgeKey(a.u, a.v).localeCompare(edgeKey(b.u, b.v));
}

function joinNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

function viaPhrase(path: Id[]) {
  const via = path.slice(1, -1).map((id) => PLACE[id]);
  if (via.length === 0) return "";
  if (via.length === 1) return ` through ${via[0]}`;
  if (via.length === 2) return ` through ${via[0]} and ${via[1]}`;
  return ` through ${via.slice(0, -1).join(", ")}, and ${via[via.length - 1]}`;
}

function forest(chosen: Cable[]) {
  const parent = Object.fromEntries(IDS.map((id) => [id, id])) as Record<Id, Id>;
  const size = Object.fromEntries(IDS.map((id) => [id, 1])) as Record<Id, number>;
  const rootColor: Partial<Record<Id, string>> = {};
  let paletteAt = 0;
  const find = (node: Id): Id => {
    let cursor = node;
    while (parent[cursor] !== cursor) {
      parent[cursor] = parent[parent[cursor]];
      cursor = parent[cursor];
    }
    return cursor;
  };
  for (const edge of chosen) {
    const rootU = find(edge.u);
    const rootV = find(edge.v);
    if (rootU === rootV) continue;
    const colorU = rootColor[rootU] ?? null;
    const colorV = rootColor[rootV] ?? null;
    let kept: string;
    if (colorU && colorV) kept = size[rootU] < size[rootV] ? colorV : colorU;
    else if (colorU) kept = colorU;
    else if (colorV) kept = colorV;
    else {
      kept = GROUP_COLOR[paletteAt % GROUP_COLOR.length];
      paletteAt += 1;
    }
    if (size[rootU] < size[rootV]) {
      parent[rootU] = rootV;
      size[rootV] += size[rootU];
      rootColor[rootV] = kept;
    } else {
      parent[rootV] = rootU;
      size[rootU] += size[rootV];
      rootColor[rootU] = kept;
    }
  }
  const colorOf = Object.fromEntries(IDS.map((id) => [id, rootColor[find(id)] ?? null])) as Record<Id, string | null>;
  const groups = new Set(IDS.map((id) => find(id))).size;
  return { find, colorOf, groups };
}

function pathBetween(chosen: Cable[], start: Id, goal: Id) {
  const next = new Map<Id, Id[]>();
  for (const id of IDS) next.set(id, []);
  for (const edge of chosen) {
    next.get(edge.u)?.push(edge.v);
    next.get(edge.v)?.push(edge.u);
  }
  const prev = new Map<Id, Id | null>([[start, null]]);
  const queue: Id[] = [start];
  while (queue.length > 0) {
    const node = queue.shift() as Id;
    if (node === goal) break;
    for (const other of next.get(node) ?? []) {
      if (prev.has(other)) continue;
      prev.set(other, node);
      queue.push(other);
    }
  }
  const path: Id[] = [];
  if (!prev.has(goal)) return path;
  let cursor: Id | null = goal;
  while (cursor) {
    path.push(cursor);
    cursor = prev.get(cursor) ?? null;
  }
  path.reverse();
  return path;
}

function edgesAlong(path: Id[]) {
  const keys = new Set<string>();
  for (let index = 0; index < path.length - 1; index += 1) keys.add(edgeKey(path[index], path[index + 1]));
  return keys;
}

function cheapestSafe(chosen: Cable[], find: (id: Id) => Id) {
  const used = new Set(chosen.map((item) => edgeKey(item.u, item.v)));
  const safe = CABLES.filter((item) => !used.has(edgeKey(item.u, item.v)) && find(item.u) !== find(item.v)).sort(compareCables);
  if (safe.length === 0) return [];
  return safe.filter((item) => item.cost === safe[0].cost);
}

function cheapestRemaining(chosen: Cable[]) {
  const used = new Set(chosen.map((item) => edgeKey(item.u, item.v)));
  return CABLES.filter((item) => !used.has(edgeKey(item.u, item.v))).sort(compareCables)[0] ?? null;
}

function costNote(wrong: Cable, good: Cable[]) {
  const names = joinNames(good.map((item) => cableName(item)));
  if (good.length === 1) {
    return `${cableName(wrong)} costs ${lakh(wrong.cost)}. ${names} costs ${lakh(good[0].cost)} and still joins two separate groups. Lay the cheaper cable first.`;
  }
  return `${cableName(wrong)} costs ${lakh(wrong.cost)}. ${names} each cost ${lakh(good[0].cost)} and still join separate groups. Lay one of those first.`;
}

function cycleNote(edge: Cable, path: Id[]) {
  return `${PLACE[edge.u]} and ${PLACE[edge.v]} are already connected${viaPhrase(path)}. This cable would close a loop, add ${lakh(edge.cost)}, and bring power to nobody new.`;
}

function MapLabel({
  lines,
  x,
  y,
  anchor,
  kind,
  active,
  dim,
  onClick,
}: {
  lines: string[];
  x: number;
  y: number;
  anchor: Anchor;
  kind: Kind;
  active: boolean;
  dim: boolean;
  onClick?: (event: { stopPropagation: () => void }) => void;
}) {
  const textAnchor = anchor === "left" ? "end" : anchor === "right" ? "start" : "middle";
  const lineH = 16;
  const extra = kind === "source" ? lineH : 0;
  const block = lines.length * lineH + extra;
  const firstY = anchor === "above" ? y - block + 12 : anchor === "below" ? y + 14 : y - ((lines.length - 1) * lineH) / 2;
  const nameFill = dim ? "#d4d4d8" : active ? ROUTE_ACTIVE : "#171717";
  const noteFill = dim ? "#e4e4e7" : active ? ROUTE_ACTIVE : ROUTE_TEXT;
  const fontSize = 15;
  const longest = Math.max(...lines.map((line) => line.length), kind === "source" ? 4 : 0);
  const textWidth = longest * fontSize * 0.62;
  const hitX = anchor === "left" ? x - textWidth - 8 : anchor === "right" ? x - 8 : x - textWidth / 2 - 8;
  const hitY = firstY - fontSize;
  const hitW = textWidth + 16;
  const hitH = block + 8;

  return (
    <g
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-pressed={onClick ? active : undefined}
      style={{ cursor: onClick ? "pointer" : "default" }}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                event.stopPropagation();
                onClick(event);
              }
            }
          : undefined
      }
    >
      {onClick ? <rect x={hitX} y={hitY} width={hitW} height={hitH} fill="transparent" /> : null}
      <text x={x} y={firstY} textAnchor={textAnchor} fontFamily={FONT} fontSize={fontSize} fontWeight={600} fill={nameFill}>
        {lines.map((line, index) => (
          <tspan key={line} x={x} dy={index === 0 ? 0 : lineH}>
            {line}
          </tspan>
        ))}
        {kind === "source" ? (
          <tspan x={x} dy={15} fontSize={11} fontWeight={600} fill={noteFill}>
            GRID
          </tspan>
        ) : null}
      </text>
    </g>
  );
}

function boltPath(cx: number, cy: number) {
  return `M ${cx - 1.1} ${cy - 6.4} L ${cx - 4.6} ${cy + 0.2} H ${cx - 0.7} L ${cx + 1.5} ${cy + 6.4} L ${cx + 4.8} ${cy - 0.5} H ${cx + 0.9} Z`;
}

function FeedbackPop({ feedback, onDismiss }: { feedback: Feedback; onDismiss: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const good = feedback.good;
  const eyebrow = feedback.kind === "stop" ? "Leave it out" : good ? "Good choice" : "Choose again";
  useEffect(() => {
    cardRef.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/40 p-3" onClick={(event) => event.stopPropagation()}>
      <div
        ref={cardRef}
        key={`${feedback.kind}-${feedback.key}`}
        role="dialog"
        aria-labelledby="mst-feedback-title"
        className={`mst-choice-pop w-full max-w-sm rounded-2xl border bg-white px-3.5 py-3 shadow-xl ${good ? "border-indigo-200" : "border-rose-200"}`}
      >
        <p className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${good ? "text-indigo-700" : "text-rose-700"}`}>{eyebrow}</p>
        <h3 id="mst-feedback-title" className="mt-1 text-[15px] font-semibold text-neutral-950">
          {feedback.title}
        </h3>
        <p className="mt-1.5 text-[13px] leading-snug text-neutral-600">{feedback.body}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="mt-3 w-full cursor-pointer rounded-full bg-neutral-950 px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-neutral-800"
        >
          {feedback.action}
        </button>
      </div>
    </div>
  );
}

function StartPop({ onStart }: { onStart: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    cardRef.current?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/40 p-3" onClick={(event) => event.stopPropagation()}>
      <div
        ref={cardRef}
        role="dialog"
        aria-labelledby="mst-start-title"
        className="mst-choice-pop w-full max-w-sm rounded-2xl border border-neutral-200 bg-white px-3.5 py-3 shadow-xl"
      >
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">The objective</div>
        <div id="mst-start-title" className="mt-2 border-l-2 border-indigo-400 pl-3 text-[15px] font-semibold leading-snug text-neutral-950">
          Connect every village to the electricity network while minimizing the total cable installation cost.
        </div>
        <button
          type="button"
          onClick={onStart}
          className="mt-3 w-full cursor-pointer rounded-full bg-neutral-950 px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-neutral-800"
        >
          Start
        </button>
      </div>
    </div>
  );
}

export default function ElectricityMstVisualizer() {
  const [stage, setStage] = useState<Stage>("intro");
  const [chosenKeys, setChosenKeys] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [selected, setSelected] = useState<Selection>("all");
  const [zoom, setZoom] = useState(1);
  const [origin, setOrigin] = useState({ x: VIEW.x, y: VIEW.y });
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ pointerId: number; x: number; y: number; originX: number; originY: number } | null>(null);
  const moved = useRef(false);
  const suppressClick = useRef(false);

  const chosen = chosenKeys.map((key) => CABLE_BY_KEY[key]);
  const pending = feedback?.good ? CABLE_BY_KEY[feedback.key] : null;
  const displayChosen = pending ? [...chosen, pending] : chosen;
  const grown = forest(displayChosen);
  const find = forest(chosen).find;
  const safeNow = stage === "build" ? cheapestSafe(chosen, find) : [];
  const temptation = stage === "stop" ? cheapestRemaining(chosen) : null;
  const chosenSet = new Set(displayChosen.map((item) => edgeKey(item.u, item.v)));
  const rejected = feedback && !feedback.good ? CABLE_BY_KEY[feedback.key] : null;
  const cyclePathKeys =
    rejected && (feedback?.kind === "cycle" || feedback?.kind === "stop")
      ? edgesAlong(pathBetween(chosen, rejected.u, rejected.v))
      : new Set<string>();
  const hintKeys = new Set(safeNow.map((item) => edgeKey(item.u, item.v)));
  const opening = stage === "build" && chosenKeys.length === 0;
  const hotKeys = new Set<string>();
  if (stage === "build") {
    for (const item of CABLES) {
      const key = edgeKey(item.u, item.v);
      if (!chosenSet.has(key)) hotKeys.add(key);
    }
  }
  if (!feedback && stage === "stop" && temptation) hotKeys.add(edgeKey(temptation.u, temptation.v));
  const activeKeys = selected === "all" ? TREE_KEYS : new Set(SUPPLY.keys[selected]);
  const frameWidth = VIEW.width / zoom;
  const frameHeight = VIEW.height / zoom;
  const frame = { x: origin.x, y: origin.y, width: frameWidth, height: frameHeight };
  const laidKeys = new Set(chosenKeys);
  const cycleLeft =
    stage === "build" && CABLES.some((item) => !laidKeys.has(edgeKey(item.u, item.v)) && find(item.u) === find(item.v));
  const cheapPhrase =
    safeNow.length === 0
      ? ""
      : safeNow.length === 1
        ? `${cableName(safeNow[0])} is shown in a different color because it is the cheapest, at ${lakh(safeNow[0].cost)}`
        : `${joinNames(safeNow.map(cableName))} are shown in a different color because they are the cheapest, at ${lakh(safeNow[0].cost)}`;
  const question =
    stage === "stop"
      ? "Every village is already on one network. Should the highlighted cable be added?"
      : opening && safeNow.length > 0
        ? `Every cable can be laid. ${cheapPhrase}. Which cable should be laid first?`
        : cycleLeft
          ? `Some highlighted cables join places that are already connected. ${cheapPhrase}. Which cable should still be laid?`
          : safeNow.length > 0
            ? `Every highlighted cable joins separate groups. ${cheapPhrase}. Which one should be laid first?`
            : "Which highlighted cable should be laid first?";
  const hint =
    stage === "done"
      ? "Click a village to see the cables that connect it to the substation. Costs are in ₹ lakh."
      : "Click any highlighted cable. Cables in a different color are the cheapest ones still open. A shared color is already one group. A hollow dot is still on its own. Costs are in ₹ lakh.";
  const mapLabel = [
    stage === "intro"
      ? "Connect every village to the electricity network while minimizing the total cable installation cost."
      : stage === "done"
        ? "The finished cable network."
        : question,
    "Drag to move the map.",
  ].join(" ");

  const ringColor = new Map<Id, string>();
  for (const item of safeNow) {
    ringColor.set(item.u, CHEAP);
    ringColor.set(item.v, CHEAP);
  }
  if (!feedback && stage === "stop" && temptation) {
    ringColor.set(temptation.u, HINT);
    ringColor.set(temptation.v, HINT);
  }
  if (feedback) {
    const item = CABLE_BY_KEY[feedback.key];
    const color = feedback.good ? ROUTE : "#e11d48";
    ringColor.set(item.u, color);
    ringColor.set(item.v, color);
  }

  function toneFor(item: Cable) {
    const key = edgeKey(item.u, item.v);
    if (stage === "done") {
      if (activeKeys.has(key)) return "laid" as const;
      return selected === "all" ? ("idle" as const) : ("quiet" as const);
    }
    if (rejected && key === edgeKey(rejected.u, rejected.v)) return "bad" as const;
    if (chosenSet.has(key)) return "laid" as const;
    if (hintKeys.has(key)) return "cheap" as const;
    if (hotKeys.has(key)) return "hot" as const;
    return "idle" as const;
  }

  function laidStroke(item: Cable) {
    if (stage === "done" || grown.groups === 1) return ROUTE;
    return grown.colorOf[item.u] ?? ROUTE;
  }

  function dimmed(id: Id) {
    if (stage === "done") return selected !== "all" && id !== "sub" && !SUPPLY.nodes[selected].includes(id);
    return false;
  }

  function fillFor(id: Id) {
    if (dimmed(id)) return "#d4d4d8";
    if (stage === "done" || (displayChosen.length > 0 && grown.groups === 1)) return ROUTE;
    return grown.colorOf[id] ?? (id === "sub" ? "#71717a" : "#a1a1aa");
  }

  function restart() {
    setStage("build");
    setChosenKeys([]);
    setFeedback(null);
    setSelected("all");
  }

  function dismissFeedback() {
    if (!feedback) return;
    if (feedback.kind === "stop") {
      setFeedback(null);
      setSelected("all");
      setStage("done");
      return;
    }
    if (feedback.good) {
      const next = [...chosenKeys, feedback.key];
      setChosenKeys(next);
      setFeedback(null);
      if (next.length === IDS.length - 1) setStage("stop");
      return;
    }
    setFeedback(null);
  }

  function chooseOffer(offer: Offer) {
    if (stage !== "build" || feedback) return;
    const key = edgeKey(offer.cable.u, offer.cable.v);
    if (offer.verdict === "take") {
      const finishes = chosenKeys.length + 1 === IDS.length - 1;
      setFeedback({
        good: true,
        kind: "take",
        title: cableName(offer.cable),
        body: finishes
          ? `${cableName(offer.cable)} joins the last two groups, and ${lakh(offer.cable.cost)} is the lowest cost that does that. Every village is now on one network.`
          : `${cableName(offer.cable)} joins two separate groups, and ${lakh(offer.cable.cost)} is the lowest cost that does that right now.`,
        key,
        action: finishes ? "Continue" : "Next cable",
      });
      return;
    }
    setFeedback({
      good: false,
      kind: offer.verdict,
      title: cableName(offer.cable),
      body:
        offer.verdict === "cycle"
          ? cycleNote(offer.cable, pathBetween(chosen, offer.cable.u, offer.cable.v))
          : costNote(
              offer.cable,
              cheapestSafe(chosen, find),
            ),
      key,
      action: "Choose again",
    });
  }

  function pressCable(item: Cable) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (feedback) return;
    if (stage === "build") {
      if (find(item.u) === find(item.v)) {
        chooseOffer({ cable: item, verdict: "cycle" });
        return;
      }
      const lowest = cheapestSafe(chosen, find)[0]?.cost;
      chooseOffer({ cable: item, verdict: item.cost === lowest ? "take" : "cost" });
      return;
    }
    if (stage === "stop" && temptation && edgeKey(temptation.u, temptation.v) === edgeKey(item.u, item.v)) {
      setFeedback({
        good: false,
        kind: "stop",
        title: cableName(temptation),
        body: `${cycleNote(temptation, pathBetween(chosen, temptation.u, temptation.v))} The ${IDS.length - 1} cables already link all ${IDS.length} places.`,
        key: edgeKey(temptation.u, temptation.v),
        action: "Leave it out",
      });
    }
  }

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
    moved.current = false;
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, originX: origin.x, originY: origin.y };
    setDragging(true);
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!moved.current) {
      if (Math.hypot(dx, dy) < 5) return;
      moved.current = true;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Capture is only available for an active pointer.
      }
    }
    const rect = event.currentTarget.getBoundingClientRect();
    setOrigin(clampOrigin(start.originX - (dx / rect.width) * frameWidth, start.originY - (dy / rect.height) * frameHeight, frameWidth, frameHeight));
  }

  function endDrag(event: PointerEvent<SVGSVGElement>) {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    if (moved.current) suppressClick.current = true;
    drag.current = null;
    moved.current = false;
    setDragging(false);
  }

  function choose(id: Id) {
    if (stage !== "done") return;
    setSelected(id === "sub" || selected === id ? "all" : id);
  }

  const picking =
    stage === "build"
      ? CABLES.filter((item) => !laidKeys.has(edgeKey(item.u, item.v)))
      : stage === "stop" && temptation
        ? [temptation]
        : [];

  return (
    <div
      className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white"
      data-stage={stage}
      onClick={() => {
        if (stage !== "done") return;
        if (suppressClick.current) {
          suppressClick.current = false;
          return;
        }
        setSelected("all");
      }}
    >
      <style>{`
        @keyframes mst-route-march {
          to { stroke-dashoffset: -40; }
        }
        .mst-route-march {
          animation: mst-route-march 1.15s linear infinite;
        }
        @keyframes mst-choice-pop {
          from { opacity: 0; transform: translateY(8px) scale(0.98); }
          to { opacity: 1; transform: none; }
        }
        .mst-choice-pop {
          animation: mst-choice-pop 280ms ease-out;
        }
        @media (prefers-reduced-motion: reduce) {
          .mst-route-march, .mst-choice-pop { animation: none; }
        }
      `}</style>
      <div className="relative">
        <svg
          viewBox={`${frame.x} ${frame.y} ${frame.width} ${frame.height}`}
          className={`block h-auto w-full touch-none select-none ${stage === "intro" ? "opacity-40" : ""} ${dragging ? "cursor-grabbing [&_*]:cursor-grabbing" : "cursor-grab"}`}
          role="group"
          aria-label={mapLabel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <defs>
            <filter id="mst-pin-shadow" x="-120%" y="-120%" width="340%" height="340%" colorInterpolationFilters="sRGB">
              <feDropShadow dx="0" dy="1.2" stdDeviation="1.5" floodColor="#1e1b4b" floodOpacity="0.4" />
              <feDropShadow dx="0" dy="0" stdDeviation="2.6" floodColor="#4f46e5" floodOpacity="0.55" />
            </filter>
          </defs>
          <rect width={VB_W} height={VB_H} fill="#eef1f4" />
          <g pointerEvents="none" opacity={0.55}>
            {CLOTH.map((track, index) => (
              <path key={`track-${index}`} d={track.d} fill="none" stroke="#ffffff" strokeWidth={track.width} strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </g>

          {CABLES.map((item) => {
            const tone = toneFor(item);
            return (
              <path
                key={`cable-${item.u}-${item.v}`}
                d={pathD(item.points)}
                fill="none"
                stroke={tone === "quiet" ? "#ececee" : CABLE}
                strokeWidth={8}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <title>{`${cableName(item)}, ${lakh(item.cost)}`}</title>
              </path>
            );
          })}
          {CABLES.map((item) => {
            if (!cyclePathKeys.has(edgeKey(item.u, item.v))) return null;
            return (
              <path
                key={`loop-${item.u}-${item.v}`}
                d={pathD(item.points)}
                fill="none"
                stroke="#fda4af"
                strokeWidth={9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
          {CABLES.map((item) => {
            const tone = toneFor(item);
            if (tone !== "laid" && tone !== "preview") return null;
            return (
              <path
                key={`used-${item.u}-${item.v}`}
                d={pathD(item.points)}
                fill="none"
                stroke={tone === "preview" ? ROUTE : laidStroke(item)}
                strokeWidth={3.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
          {CABLES.map((item) => {
            const tone = toneFor(item);
            if (tone !== "hot" && tone !== "cheap" && tone !== "bad") return null;
            return (
              <path
                key={`hot-${item.u}-${item.v}`}
                d={pathD(item.points)}
                fill="none"
                stroke={tone === "bad" ? "#e11d48" : tone === "cheap" ? CHEAP : HINT}
                strokeWidth={3.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={tone === "bad" ? undefined : "7 9"}
                className={tone === "bad" ? undefined : "mst-route-march"}
              />
            );
          })}

          {CABLES.map((item) => {
            const tone = toneFor(item);
            const spot = PILL_AT[edgeKey(item.u, item.v)];
            const laid = laidStroke(item);
            const groupText = laid === ROUTE ? ROUTE_TEXT : laid;
            let fill = "#ffffff";
            let stroke = "#e4e4e7";
            let text = "#3f3f46";
            if (tone === "quiet") {
              fill = "#f8f8f9";
              stroke = "#ececee";
              text = "#d4d4d8";
            } else if (tone === "cheap") {
              fill = "#ecfdf5";
              stroke = "#6ee7b7";
              text = "#047857";
            } else if (tone === "hot") {
              fill = "#fffbeb";
              stroke = "#fcd34d";
              text = "#b45309";
            } else if (tone === "bad") {
              fill = "#fff1f2";
              stroke = "#fda4af";
              text = "#be123c";
            } else if (tone === "preview") {
              stroke = "#c7d2fe";
              text = ROUTE_TEXT;
            } else if (tone === "laid") {
              stroke = groupText;
              text = groupText;
            }
            const width = 40;
            const height = 16;
            return (
              <g key={`cost-${item.u}-${item.v}`} pointerEvents="none">
                <rect x={spot.x - width / 2} y={spot.y - height / 2} width={width} height={height} rx={8} fill={fill} stroke={stroke} strokeWidth={1} />
                <text
                  x={spot.x}
                  y={spot.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily={FONT}
                  fontSize={11}
                  fontWeight={700}
                  fill={text}
                >
                  {`₹${item.cost}`}
                </text>
              </g>
            );
          })}

          {IDS.map((id) => {
            const fill = fillFor(id);
            const glow = fill === ROUTE ? "url(#mst-pin-shadow)" : undefined;
            if (id === "sub") {
              return (
                <g key={id} pointerEvents="none">
                  <rect x={POS.sub.x - 10} y={POS.sub.y - 10} width={20} height={20} rx={4} fill={fill} filter={glow} />
                  <path d={boltPath(POS.sub.x, POS.sub.y)} fill="#ffffff" />
                </g>
              );
            }
            return (
              <g key={id} pointerEvents="none">
                <circle cx={POS[id].x} cy={POS[id].y} r={6.5} fill={fill} filter={glow} />
                <circle cx={POS[id].x} cy={POS[id].y} r={2.2} fill="#ffffff" />
              </g>
            );
          })}
          {IDS.map((id) => {
            const color = ringColor.get(id);
            if (!color) return null;
            return <circle key={`ring-${id}`} cx={POS[id].x} cy={POS[id].y} r={14} fill="none" stroke={color} strokeWidth={1.6} pointerEvents="none" />;
          })}

          {LABELS.map((label) => (
            <MapLabel
              key={label.id}
              lines={label.lines}
              x={label.x}
              y={label.y}
              anchor={label.anchor}
              kind={label.kind}
              active={stage === "done" && selected === label.id}
              dim={dimmed(label.id)}
              onClick={
                stage === "done"
                  ? (event) => {
                      event.stopPropagation();
                      if (suppressClick.current) {
                        suppressClick.current = false;
                        return;
                      }
                      choose(label.id);
                    }
                  : undefined
              }
            />
          ))}
          {stage === "done" &&
            IDS.map((id) => (
              <circle
                key={`hit-${id}`}
                cx={POS[id].x}
                cy={POS[id].y}
                r={22}
                fill="transparent"
                className="cursor-pointer"
                onClick={(event) => {
                  event.stopPropagation();
                  if (suppressClick.current) {
                    suppressClick.current = false;
                    return;
                  }
                  choose(id);
                }}
              />
            ))}
          {picking.map((item) => (
            <path
              key={`pick-${item.u}-${item.v}`}
              d={pathD(item.points)}
              fill="none"
              stroke="transparent"
              strokeWidth={18}
              role="button"
              tabIndex={0}
              aria-label={`${cableName(item)}, ${lakh(item.cost)}`}
              className="cursor-pointer"
              onClick={(event) => {
                event.stopPropagation();
                pressCable(item);
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                event.stopPropagation();
                pressCable(item);
              }}
            />
          ))}
        </svg>
        {stage !== "intro" && (chosenKeys.length > 0 || stage !== "build") ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              restart();
            }}
            className="absolute right-3 top-3 z-10 cursor-pointer rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 shadow-sm hover:bg-neutral-50"
          >
            {stage === "done" ? "Plan again" : "Start over"}
          </button>
        ) : null}
        <div
          className="absolute bottom-3 right-3 z-10 flex flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            aria-label="Zoom in"
            disabled={zoom >= MAX_ZOOM}
            onClick={() => changeZoom(1)}
            className="flex h-7 w-7 items-center justify-center border-b border-neutral-200 text-[16px] leading-none text-neutral-800 disabled:text-neutral-300"
          >
            +
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            disabled={zoom <= MIN_ZOOM}
            onClick={() => changeZoom(-1)}
            className="flex h-7 w-7 items-center justify-center text-[16px] leading-none text-neutral-800 disabled:text-neutral-300"
          >
            −
          </button>
        </div>
        <div className="group absolute bottom-3 left-3 z-10" onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            aria-describedby="mst-cable-hint"
            className="flex h-6 w-6 items-center justify-center rounded-full border border-white/70 bg-white/55 text-[13px] font-semibold leading-none text-indigo-700 shadow-sm backdrop-blur-[1px]"
          >
            !
          </button>
          <p
            id="mst-cable-hint"
            role="tooltip"
            className="pointer-events-none absolute bottom-0 left-full ml-2 hidden w-60 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-left text-[11px] font-medium leading-snug text-neutral-800 shadow-sm group-hover:block group-focus-within:block"
          >
            {hint}
          </p>
        </div>
        {stage === "intro" ? <StartPop onStart={() => setStage("build")} /> : null}
        {feedback ? <FeedbackPop feedback={feedback} onDismiss={dismissFeedback} /> : null}
      </div>
      {stage !== "done" ? (
        <div className="min-h-14 border-t border-neutral-200 px-3 py-4 text-[13px] leading-snug text-neutral-900" aria-live="polite">
          {stage === "intro" ? null : question}
        </div>
      ) : null}
    </div>
  );
}
