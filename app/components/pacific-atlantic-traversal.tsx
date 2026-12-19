"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

const HEIGHTS = [
  [1, 2, 2, 3, 5],
  [3, 2, 3, 4, 4],
  [2, 4, 5, 3, 1],
  [6, 7, 1, 4, 5],
  [5, 1, 1, 2, 4],
];

const ROWS = HEIGHTS.length;
const COLS = HEIGHTS[0].length;
const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

type Mode = "dfs" | "bfs";
type Cell = [number, number];

type Frame = {
  current: Cell | null;
  visited: string[];
  order: Record<string, number>;
  frontier: Cell[];
  pacific: boolean;
  atlantic: boolean;
  spills: string[];
  note: string;
};

function keyOf(row: number, col: number) {
  return `${row},${col}`;
}

function touchesPacific(row: number, col: number) {
  return row === 0 || col === 0;
}

function touchesAtlantic(row: number, col: number) {
  return row === ROWS - 1 || col === COLS - 1;
}

function oceanNote(pacific: boolean, atlantic: boolean) {
  if (pacific && atlantic) return "the Pacific and the Atlantic";
  if (pacific) return "the Pacific";
  if (atlantic) return "the Atlantic";
  return "";
}

function spillsFrom(order: Record<string, number>) {
  const spills = new Set<string>();
  for (const key of Object.keys(order)) {
    const [row, col] = key.split(",").map(Number);
    if (row === 0) spills.add(keyOf(-1, col));
    if (col === 0) spills.add(keyOf(row, -1));
    if (row === ROWS - 1) spills.add(keyOf(ROWS, col));
    if (col === COLS - 1) spills.add(keyOf(row, COLS));
  }
  return [...spills];
}

function downhillNeighbors(row: number, col: number, visited: Set<string>) {
  const neighbors: Cell[] = [];
  for (const [dRow, dCol] of DIRS) {
    const nextRow = row + dRow;
    const nextCol = col + dCol;
    if (nextRow < 0 || nextCol < 0 || nextRow >= ROWS || nextCol >= COLS) continue;
    if (HEIGHTS[nextRow][nextCol] > HEIGHTS[row][col]) continue;
    if (visited.has(keyOf(nextRow, nextCol))) continue;
    neighbors.push([nextRow, nextCol]);
  }
  return neighbors;
}

function buildTrace(start: Cell, mode: Mode): Frame[] {
  const [startRow, startCol] = start;
  const visited = new Set<string>([keyOf(startRow, startCol)]);
  const order: Record<string, number> = {};
  const frontier: Cell[] = [[startRow, startCol]];
  const frames: Frame[] = [];
  let pacific = false;
  let atlantic = false;
  let seen = 0;

  const snap = (current: Cell | null, note: string) => {
    frames.push({
      current,
      visited: [...visited],
      order: { ...order },
      frontier: frontier.map((cell) => [...cell] as Cell),
      pacific,
      atlantic,
      spills: spillsFrom(order),
      note,
    });
  };

  const label = mode === "dfs" ? "DFS" : "BFS";
  snap(
    null,
    `Selected (${startRow}, ${startCol}), height ${HEIGHTS[startRow][startCol]}. ${label} starts here and follows water to equal or lower neighbors.`,
  );

  if (mode === "dfs") {
    while (frontier.length > 0) {
      const [row, col] = frontier[frontier.length - 1];
      const key = keyOf(row, col);
      if (order[key] == null) {
        seen += 1;
        order[key] = seen;
        const reachedPacific = touchesPacific(row, col);
        const reachedAtlantic = touchesAtlantic(row, col);
        pacific = pacific || reachedPacific;
        atlantic = atlantic || reachedAtlantic;
        const ocean = oceanNote(reachedPacific, reachedAtlantic);
        const border = ocean ? ` This cell touches ${ocean}.` : "";
        const stop = pacific && atlantic ? " Both oceans are reached, so the search stops." : "";
        snap(
          [row, col],
          `DFS visits (${row}, ${col}), height ${HEIGHTS[row][col]}.${border}${stop}`,
        );
        if (pacific && atlantic) break;
      }

      const next = downhillNeighbors(row, col, visited)[0];
      if (next) {
        visited.add(keyOf(next[0], next[1]));
        frontier.push(next);
        snap(
          next,
          `DFS explores (${next[0]}, ${next[1]}) from (${row}, ${col}) and pushes it onto the stack.`,
        );
        continue;
      }

      frontier.pop();
      if (frontier.length > 0) {
        snap([row, col], `DFS backtracks from (${row}, ${col}).`);
      }
    }
  } else {
    while (frontier.length > 0) {
      const [row, col] = frontier.shift()!;
      seen += 1;
      order[keyOf(row, col)] = seen;
      const reachedPacific = touchesPacific(row, col);
      const reachedAtlantic = touchesAtlantic(row, col);
      pacific = pacific || reachedPacific;
      atlantic = atlantic || reachedAtlantic;

      const bothReached = pacific && atlantic;
      const discovered = bothReached ? [] : downhillNeighbors(row, col, visited);
      for (const [nextRow, nextCol] of discovered) visited.add(keyOf(nextRow, nextCol));
      frontier.push(...discovered);

      const ocean = oceanNote(reachedPacific, reachedAtlantic);
      const found = bothReached
        ? " Both oceans are reached, so the search stops."
        : discovered.length
          ? ` Water can continue to ${discovered.map(([nextRow, nextCol]) => `(${nextRow}, ${nextCol})`).join(", ")}.`
          : " No new downhill neighbor remains.";
      const border = ocean ? ` This cell touches ${ocean}.` : "";
      snap(
        [row, col],
        `BFS visits (${row}, ${col}), height ${HEIGHTS[row][col]}.${border}${found}`,
      );
      if (bothReached) break;
    }
  }

  const both = pacific && atlantic;
  const reached = oceanNote(pacific, atlantic);
  if (both) frontier.length = 0;
  snap(
    null,
    both
      ? `${label} stopped. (${startRow}, ${startCol}) reaches the Pacific and the Atlantic, so it belongs in the result.`
      : reached
        ? `${label} finished. (${startRow}, ${startCol}) reaches only ${reached}, so it stays out of the result.`
        : `${label} finished. (${startRow}, ${startCol}) reaches neither ocean.`,
  );

  return frames;
}

const CELL = 44;
const LABEL_X = 52;
const LABEL_Y = 28;
const ISLAND = 7 * CELL;
const VIEW_W = LABEL_X * 2 + ISLAND;
const VIEW_H = LABEL_Y * 2 + ISLAND;
const FONT = "ui-sans-serif, system-ui, sans-serif";
const LAND = { fill: "#dcfce7", stroke: "#4ade80", text: "#14532d" };
const ANSWER_LOOK = { fill: "#86efac", stroke: "#16a34a", text: "#14532d" };
const PACIFIC_SHORE = { fill: "#dbeafe", stroke: "#60a5fa" };
const ATLANTIC_SHORE = { fill: "#bfdbfe", stroke: "#3b82f6" };

function shoreIsPacific(row: number, col: number) {
  return row === -1 || col === -1;
}

function shoreFill(row: number, col: number, wet: boolean) {
  const pacific = shoreIsPacific(row, col);
  if (wet) return pacific ? "#93c5fd" : "#60a5fa";
  return pacific ? PACIFIC_SHORE.fill : ATLANTIC_SHORE.fill;
}

function shoreStroke(row: number, col: number, wet: boolean) {
  if (wet) return "#1e3a8a";
  return shoreIsPacific(row, col) ? PACIFIC_SHORE.stroke : ATLANTIC_SHORE.stroke;
}

function tileOrigin(row: number, col: number) {
  return {
    x: LABEL_X + (col + 1) * CELL,
    y: LABEL_Y + (row + 1) * CELL,
  };
}

function shoreTiles() {
  const tiles: Array<{ row: number; col: number }> = [];
  for (let col = -1; col <= COLS; col++) tiles.push({ row: -1, col });
  for (let row = 0; row <= ROWS; row++) tiles.push({ row, col: -1 });
  for (let row = 0; row <= ROWS; row++) tiles.push({ row, col: COLS });
  for (let col = 0; col < COLS; col++) tiles.push({ row: ROWS, col });
  return tiles;
}

function shoreIndex(row: number, col: number) {
  if ((row === -1 || row === ROWS) && col >= 0 && col < COLS) return col;
  if ((col === -1 || col === COLS) && row >= 0 && row < ROWS) return row;
  return null;
}

function visitedSide(order: Record<string, number> | undefined, side: "top" | "left" | "bottom" | "right") {
  if (!order) return false;
  return Object.keys(order).some((key) => {
    const [row, col] = key.split(",").map(Number);
    if (side === "top") return row === 0;
    if (side === "left") return col === 0;
    if (side === "bottom") return row === ROWS - 1;
    return col === COLS - 1;
  });
}

export default function PacificAtlanticTraversal() {
  const [mode, setMode] = useState<Mode>("dfs");
  const [selected, setSelected] = useState<Cell | null>(null);
  const [step, setStep] = useState(0);

  const frames = useMemo(() => (selected ? buildTrace(selected, mode) : []), [selected, mode]);
  const frame = frames[step] ?? null;
  const last = Math.max(0, frames.length - 1);
  const canStep = selected != null && step < last;
  const canBack = selected != null && step > 0;

  function choose(row: number, col: number) {
    setSelected([row, col]);
    setStep(0);
  }

  function chooseMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setSelected(null);
    setStep(0);
  }

  function reset() {
    setMode("dfs");
    setSelected(null);
    setStep(0);
  }

  function stepForward() {
    setStep((current) => Math.min(last, current + 1));
  }

  function stepBack() {
    setStep((current) => Math.max(0, current - 1));
  }

  const waiting = new Set((frame?.frontier ?? []).map(([row, col]) => keyOf(row, col)));
  const spills = new Set(frame?.spills ?? []);
  const reachedLabel = "fill-[#15803d] [filter:drop-shadow(0_0_4px_#86efac)_drop-shadow(0_0_10px_#4ade80)]";
  const topPacificLabel = visitedSide(frame?.order, "top") ? reachedLabel : "fill-[#1d4ed8]";
  const leftPacificLabel = visitedSide(frame?.order, "left") ? reachedLabel : "fill-[#1d4ed8]";
  const rightAtlanticLabel = visitedSide(frame?.order, "right") ? reachedLabel : "fill-[#1e40af]";
  const bottomAtlanticLabel = visitedSide(frame?.order, "bottom") ? reachedLabel : "fill-[#1e40af]";
  const frontierLabel = mode === "dfs" ? "Stack" : "Queue";
  const frontierItems = frame?.frontier.length
    ? mode === "dfs"
      ? [...frame.frontier].reverse()
      : frame.frontier
    : [];

  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-[#eef1f4]">
      <div className="relative">
        <button
          type="button"
          aria-label="Reset"
          onClick={reset}
          className="absolute top-3 left-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 shadow-sm hover:bg-neutral-50"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={2.25} />
        </button>
        <div
          role="group"
          aria-label="Traversal"
          className="absolute top-3 left-1/2 z-10 flex -translate-x-1/2 rounded-lg border border-neutral-200 bg-white p-0.5 shadow-sm"
        >
          {(["dfs", "bfs"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              onClick={() => chooseMode(item)}
              className={`h-7 min-w-10 cursor-pointer rounded-md px-2.5 text-[12px] font-semibold ${
                mode === item ? "bg-neutral-800 text-white" : "text-neutral-600 hover:bg-neutral-50"
              }`}
            >
              {item === "dfs" ? "DFS" : "BFS"}
            </button>
          ))}
        </div>
        <div className="absolute top-3 right-3 z-10 flex gap-1.5">
          <button
            type="button"
            aria-label="Back"
            disabled={!canBack}
            onClick={stepBack}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 shadow-sm hover:bg-neutral-50 disabled:cursor-default disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            aria-label="Step"
            disabled={!canStep}
            onClick={stepForward}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 shadow-sm hover:bg-neutral-50 disabled:cursor-default disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={2.25} />
          </button>
        </div>

      <div className="relative flex flex-col items-center px-3 pt-20 pb-5 sm:px-4">
        <div className="relative flex w-full flex-col items-center sm:flex-row sm:justify-center">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-label="Island grid. Click a cell to trace its water paths to the ocean boundaries."
          className="block h-auto w-full max-w-[26rem]"
        >
          {[
            { text: "Pacific", x: VIEW_W / 2, y: 14, className: topPacificLabel },
            { text: "Pacific", x: 24, y: VIEW_H / 2, className: leftPacificLabel },
            { text: "Atlantic", x: VIEW_W - 26, y: VIEW_H / 2, className: rightAtlanticLabel },
            { text: "Atlantic", x: VIEW_W / 2, y: VIEW_H - 12, className: bottomAtlanticLabel },
          ].map((label) => (
            <text
              key={`${label.text}-${label.x}-${label.y}`}
              x={label.x}
              y={label.y}
              className={`text-[12px] font-semibold ${label.className}`}
              fontFamily={FONT}
              fontSize="12"
              fontWeight="600"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {label.text}
            </text>
          ))}
          {shoreTiles().map((tile) => {
            const { x, y } = tileOrigin(tile.row, tile.col);
            const wet = spills.has(keyOf(tile.row, tile.col));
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
                  strokeWidth={wet ? 2 : 1}
                />
                {index !== null ? (
                  <text
                    x={x + CELL / 2}
                    y={y + CELL / 2}
                    fill="#a3a3a3"
                    fontFamily={FONT}
                    fontSize="11"
                    fontWeight="500"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {index}
                  </text>
                ) : null}
              </g>
            );
          })}
          {HEIGHTS.map((rowHeights, row) =>
            rowHeights.map((height, col) => {
              const { x, y } = tileOrigin(row, col);
              const key = keyOf(row, col);
              const isCurrent = frame?.current?.[0] === row && frame?.current?.[1] === col;
              const isSelected = selected?.[0] === row && selected?.[1] === col;
              const isVisited = frame?.order[key] != null;
              const isWaiting = waiting.has(key) && !isVisited;
              const both = frame != null && step === last && frame.pacific && frame.atlantic && isSelected;
              let fill = LAND.fill;
              let stroke = LAND.stroke;
              let color = LAND.text;
              if (isVisited) {
                fill = "#93c5fd";
                stroke = "#1d4ed8";
                color = "#1e3a8a";
              } else if (isWaiting) {
                fill = "#dbeafe";
                stroke = "#60a5fa";
                color = "#1e3a8a";
              }
              if (isSelected && !isVisited) {
                fill = ANSWER_LOOK.fill;
                stroke = "#1e3a8a";
              }
              if (both) {
                fill = ANSWER_LOOK.fill;
                stroke = ANSWER_LOOK.stroke;
                color = ANSWER_LOOK.text;
              }
              if (isCurrent) stroke = "#1e3a8a";
              return (
                <g
                  key={key}
                  role="button"
                  tabIndex={0}
                  aria-label={`Height ${height} at (${row}, ${col})`}
                  aria-pressed={isSelected}
                  className="cursor-pointer outline-none"
                  onClick={() => choose(row, col)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    choose(row, col);
                  }}
                >
                  <rect
                    x={x}
                    y={y}
                    width={CELL}
                    height={CELL}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="1"
                  />
                  <text
                    x={x + CELL / 2}
                    y={y + CELL / 2}
                    fill={color}
                    fontFamily={FONT}
                    fontSize="15"
                    fontWeight="700"
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="pointer-events-none"
                  >
                    {height}
                  </text>
                  {frame?.order[key] ? (
                    <text
                      x={x + CELL - 8}
                      y={y + 11}
                      fill="#1e3a8a"
                      fontFamily={FONT}
                      fontSize="10"
                      fontWeight="600"
                      textAnchor="middle"
                      className="pointer-events-none"
                    >
                      {frame.order[key]}
                    </text>
                  ) : null}
                </g>
              );
            }),
          )}
          {shoreTiles().map((tile) => {
            if (!spills.has(keyOf(tile.row, tile.col))) return null;
            const { x, y } = tileOrigin(tile.row, tile.col);
            return (
              <rect
                key={`wet-${tile.row}-${tile.col}`}
                x={x}
                y={y}
                width={CELL}
                height={CELL}
                fill="none"
                stroke="#1e3a8a"
                strokeWidth="2"
                className="pointer-events-none"
              />
            );
          })}
          {HEIGHTS.map((rowHeights, row) =>
            rowHeights.map((_, col) => {
              const isCurrent = frame?.current?.[0] === row && frame?.current?.[1] === col;
              const isSelected = selected?.[0] === row && selected?.[1] === col;
              if (!isCurrent && !isSelected) return null;
              const { x, y } = tileOrigin(row, col);
              return (
                <rect
                  key={`mark-${row}-${col}`}
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  fill="none"
                  stroke="#1e3a8a"
                  strokeWidth="2"
                  className="pointer-events-none"
                />
              );
            }),
          )}
        </svg>

        <div className="mt-4 flex w-[4.75rem] flex-col items-stretch sm:absolute sm:top-1/2 sm:right-3 sm:mt-0 sm:-translate-y-1/2">
          <span className="mb-1 text-center text-[10px] font-medium text-neutral-400">
            {mode === "dfs" ? "top" : "front"}
          </span>
          <div className="flex h-52 flex-col justify-start gap-1 overflow-y-auto rounded-lg border-2 border-neutral-300 p-1">
            {frontierItems.length > 0 ? (
              frontierItems.map(([row, col], index) => (
                <span
                  key={`${row},${col},${index}`}
                  className={`rounded-md border px-1 py-1 text-center font-mono text-[11px] ${
                    index === 0 ? "border-neutral-800 bg-neutral-800 text-white" : "border-neutral-200 bg-white text-neutral-600"
                  }`}
                >
                  ({row}, {col})
                </span>
              ))
            ) : (
              <span className="py-2 text-center text-[12px] text-neutral-400">{selected ? "empty" : "—"}</span>
            )}
          </div>
          <span className="mt-1 text-center text-[11px] font-semibold tracking-wide text-neutral-400 uppercase">
            {frontierLabel}
          </span>
        </div>
        </div>
      </div>
      </div>

      <p className="px-6 pb-4 text-center text-[13px] font-medium text-neutral-500" aria-live="polite">
        {frame?.note ?? "Click a cell to trace its water paths to the ocean boundaries."}
      </p>
    </div>
  );
}
