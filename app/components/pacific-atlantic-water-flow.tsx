"use client";

import { useMemo, useRef, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";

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

const HEIGHT_UNIT = 0.32;

type Ocean = "pacific" | "atlantic";
type Vec3 = [number, number, number];
type Palette = { top: string; lit: string; shade: string; stroke: string; text: string };

const LAND: Palette = {
  top: "#dcfce7",
  lit: "#bbf7d0",
  shade: "#86efac",
  stroke: "#4ade80",
  text: "#14532d",
};
const ANSWER: Palette = {
  top: "#86efac",
  lit: "#4ade80",
  shade: "#22c55e",
  stroke: "#16a34a",
  text: "#14532d",
};
const PACIFIC: Palette = {
  top: "#dbeafe",
  lit: "#bfdbfe",
  shade: "#93c5fd",
  stroke: "#60a5fa",
  text: "#1d4ed8",
};
const ATLANTIC: Palette = {
  top: "#bfdbfe",
  lit: "#93c5fd",
  shade: "#60a5fa",
  stroke: "#3b82f6",
  text: "#1e40af",
};
const DIM_LAND: Palette = {
  top: "#f0fdf4",
  lit: "#ecfdf5",
  shade: "#dcfce7",
  stroke: "#bbf7d0",
  text: "#86efac",
};
const DIM_ANSWER: Palette = {
  top: "#dcfce7",
  lit: "#bbf7d0",
  shade: "#86efac",
  stroke: "#86efac",
  text: "#4ade80",
};
const SPILL_PACIFIC: Palette = {
  top: "#93c5fd",
  lit: "#60a5fa",
  shade: "#3b82f6",
  stroke: "#1d4ed8",
  text: "#1e3a8a",
};
const FLOW = SPILL_PACIFIC;
const SPILL_ATLANTIC: Palette = {
  top: "#60a5fa",
  lit: "#3b82f6",
  shade: "#2563eb",
  stroke: "#1e40af",
  text: "#1e3a8a",
};

const reach: Set<Ocean>[][] = Array.from({ length: ROWS }, () =>
  Array.from({ length: COLS }, () => new Set<Ocean>()),
);

function markOcean(ocean: Ocean, onBorder: (row: number, col: number) => boolean) {
  const seen = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  const queue: [number, number][] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (!onBorder(row, col)) continue;
      seen[row][col] = true;
      queue.push([row, col]);
    }
  }
  while (queue.length > 0) {
    const [row, col] = queue.pop()!;
    reach[row][col].add(ocean);
    for (const [dRow, dCol] of DIRS) {
      const nextRow = row + dRow;
      const nextCol = col + dCol;
      if (nextRow < 0 || nextCol < 0 || nextRow >= ROWS || nextCol >= COLS) continue;
      if (seen[nextRow][nextCol]) continue;
      if (HEIGHTS[nextRow][nextCol] < HEIGHTS[row][col]) continue;
      seen[nextRow][nextCol] = true;
      queue.push([nextRow, nextCol]);
    }
  }
}

markOcean("pacific", (row, col) => row === 0 || col === 0);
markOcean("atlantic", (row, col) => row === ROWS - 1 || col === COLS - 1);

type Flow = {
  cells: Set<string>;
  steps: [number, number, number, number][];
  exits: [number, number, number, number][];
};

function flowFrom(row: number, col: number): Flow {
  const cells = new Set<string>([`${row},${col}`]);
  const steps: [number, number, number, number][] = [];
  const exits: [number, number, number, number][] = [];
  if (reach[row][col].size === 0) return { cells, steps, exits };

  const queue: [number, number][] = [[row, col]];
  while (queue.length > 0) {
    const [currentRow, currentCol] = queue.shift()!;
    if (currentRow === 0) exits.push([currentRow, currentCol, -1, 0]);
    if (currentCol === 0) exits.push([currentRow, currentCol, 0, -1]);
    if (currentRow === ROWS - 1) exits.push([currentRow, currentCol, 1, 0]);
    if (currentCol === COLS - 1) exits.push([currentRow, currentCol, 0, 1]);
    for (const [dRow, dCol] of DIRS) {
      const nextRow = currentRow + dRow;
      const nextCol = currentCol + dCol;
      if (nextRow < 0 || nextCol < 0 || nextRow >= ROWS || nextCol >= COLS) continue;
      if (HEIGHTS[nextRow][nextCol] > HEIGHTS[currentRow][currentCol]) continue;
      if (reach[nextRow][nextCol].size === 0) continue;
      steps.push([currentRow, currentCol, nextRow, nextCol]);
      const key = `${nextRow},${nextCol}`;
      if (cells.has(key)) continue;
      cells.add(key);
      queue.push([nextRow, nextCol]);
    }
  }
  return { cells, steps, exits };
}

function spillKeys(selected: [number, number] | null) {
  const spills = new Set<string>();
  if (!selected || reach[selected[0]][selected[1]].size === 0) return spills;
  for (const [row, col, dRow, dCol] of flowFrom(selected[0], selected[1]).exits) {
    spills.add(`${row + dRow},${col + dCol}`);
  }
  return spills;
}

function landLook(row: number, col: number, selected: [number, number] | null) {
  const path = selected ? flowFrom(selected[0], selected[1]) : null;
  const both = reach[row][col].size === 2;
  const onPath = path ? path.cells.has(`${row},${col}`) : true;
  const isSelected = selected?.[0] === row && selected?.[1] === col;
  const reachable = path != null && reach[row][col].size > 0;
  const onRoute = Boolean(path && onPath && reachable);
  const palette =
    path && !onPath
      ? both
        ? DIM_ANSWER
        : DIM_LAND
      : onRoute && !isSelected
        ? FLOW
        : both
          ? ANSWER
          : LAND;
  return {
    palette,
    stroke: onRoute ? "#1e3a8a" : palette.stroke,
    strokeWidth: onRoute ? 2.4 : 1,
  };
}

function shoreLook(row: number, col: number, ocean: Palette, spill: Palette, spills: Set<string>) {
  const wet = spills.has(`${row},${col}`);
  const palette = wet ? spill : ocean;
  return {
    palette,
    stroke: wet ? "#1e3a8a" : palette.stroke,
    strokeWidth: wet ? 2.4 : 1,
  };
}

function oceanPhrase(oceans: Set<Ocean>) {
  const pacific = oceans.has("pacific");
  const atlantic = oceans.has("atlantic");
  if (pacific && atlantic) return "the Pacific and the Atlantic";
  if (pacific) return "the Pacific";
  if (atlantic) return "the Atlantic";
  return "";
}

type Projected = { x: number; y: number; depth: number };

function project(x: number, y: number, z: number, yaw: number, pitch: number): Projected {
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const x1 = x * cosYaw + z * sinYaw;
  const z1 = -x * sinYaw + z * cosYaw;
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  const y2 = y * cosPitch - z1 * sinPitch;
  const depth = y * sinPitch + z1 * cosPitch;
  return { x: x1, y: -y2, depth };
}

function signedArea(points: Projected[]) {
  let area = 0;
  for (let index = 0; index < points.length; index++) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    area += current.x * next.y - next.x * current.y;
  }
  return area;
}

type Face = {
  corners: Vec3[];
  normal: Vec3;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  cell?: [number, number];
  label?: string;
  labelFill?: string;
};

function sideFill(palette: Palette, normal: Vec3) {
  const light = normal[0] * -0.45 + normal[2] * -0.55;
  return light >= 0 ? palette.lit : palette.shade;
}

function addBox(
  faces: Face[],
  column: number,
  row: number,
  height: number,
  palette: Palette,
  inset: number,
  options?: { cell?: [number, number]; label?: string; stroke?: string; strokeWidth?: number; opacity?: number },
) {
  const x0 = column + inset;
  const x1 = column + 1 - inset;
  const z0 = row + inset;
  const z1 = row + 1 - inset;
  const y0 = 0;
  const y1 = height;
  const stroke = options?.stroke ?? palette.stroke;
  const strokeWidth = options?.strokeWidth ?? 1;
  const opacity = options?.opacity ?? 1;
  const quads: { corners: Vec3[]; normal: Vec3; top?: boolean }[] = [
    { normal: [0, 1, 0], top: true, corners: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]] },
    { normal: [0, 0, 1], corners: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] },
    { normal: [0, 0, -1], corners: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]] },
    { normal: [1, 0, 0], corners: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]] },
    { normal: [-1, 0, 0], corners: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]] },
  ];
  for (const quad of quads) {
    faces.push({
      corners: quad.corners,
      normal: quad.normal,
      fill: quad.top ? palette.top : sideFill(palette, quad.normal),
      stroke,
      strokeWidth,
      opacity,
      cell: options?.cell,
      label: quad.top ? options?.label : undefined,
      labelFill: palette.text,
    });
  }
}

const FLAT_CELL = 52;
const FLAT_LEFT = 450 - (7 * FLAT_CELL) / 2;
const FLAT_TOP = 70;

function FlatIsland({ selected, zoom }: { selected: [number, number] | null; zoom: number }) {
  const spills = spillKeys(selected);
  const cells: {
    key: string;
    column: number;
    row: number;
    fill: string;
    stroke: string;
    strokeWidth: number;
    cell?: [number, number];
    label?: string;
    labelFill?: string;
  }[] = [];

  const shore = (column: number, row: number, ocean: Palette, spill: Palette) => {
    const look = shoreLook(row, column, ocean, spill, spills);
    cells.push({
      key: `${column},${row}`,
      column,
      row,
      fill: look.palette.top,
      stroke: look.stroke,
      strokeWidth: look.strokeWidth,
    });
  };
  for (let column = -1; column <= COLS; column++) shore(column, -1, PACIFIC, SPILL_PACIFIC);
  for (let row = 0; row <= ROWS; row++) shore(-1, row, PACIFIC, SPILL_PACIFIC);
  for (let row = 0; row <= ROWS; row++) shore(COLS, row, ATLANTIC, SPILL_ATLANTIC);
  for (let column = 0; column < COLS; column++) shore(column, ROWS, ATLANTIC, SPILL_ATLANTIC);

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const look = landLook(row, col, selected);
      cells.push({
        key: `${col},${row}`,
        column: col,
        row,
        fill: look.palette.top,
        stroke: look.stroke,
        strokeWidth: look.strokeWidth,
        cell: [row, col],
        label: String(HEIGHTS[row][col]),
        labelFill: look.palette.text,
      });
    }
  }

  const grid = 7 * FLAT_CELL;
  return (
    <g transform={`translate(450 ${FLAT_TOP + grid / 2}) scale(${zoom}) translate(-450 ${-(FLAT_TOP + grid / 2)})`}>
      {cells.map((item) => {
        const x = FLAT_LEFT + (item.column + 1) * FLAT_CELL;
        const y = FLAT_TOP + (item.row + 1) * FLAT_CELL;
        return (
          <g key={item.key}>
            <rect
              x={x}
              y={y}
              width={FLAT_CELL}
              height={FLAT_CELL}
              fill={item.fill}
              stroke={item.stroke}
              strokeWidth={item.strokeWidth}
              data-row={item.cell?.[0]}
              data-col={item.cell?.[1]}
              className={item.cell ? "cursor-pointer" : undefined}
            />
            {item.label ? (
              <text
                x={x + FLAT_CELL / 2}
                y={y + FLAT_CELL / 2}
                fill={item.labelFill}
                fontFamily="ui-sans-serif, system-ui, sans-serif"
                fontSize="16"
                fontWeight="700"
                textAnchor="middle"
                dominantBaseline="central"
                className="pointer-events-none"
              >
                {item.label}
              </text>
            ) : null}
          </g>
        );
      })}
      {[
        { text: "Pacific", x: 450, y: FLAT_TOP - 18, fill: "#1d4ed8" },
        { text: "Pacific", x: FLAT_LEFT - 40, y: FLAT_TOP + grid / 2, fill: "#1d4ed8" },
        { text: "Atlantic", x: FLAT_LEFT + grid + 44, y: FLAT_TOP + grid / 2, fill: "#1e40af" },
        { text: "Atlantic", x: 450, y: FLAT_TOP + grid + 20, fill: "#1e40af" },
      ].map((label) => (
        <text
          key={label.text + label.x}
          x={label.x}
          y={label.y}
          fill={label.fill}
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          fontSize="13"
          fontWeight="600"
          textAnchor="middle"
          dominantBaseline="central"
          className="pointer-events-none"
        >
          {label.text}
        </text>
      ))}
    </g>
  );
}

type Drag = {
  id: number;
  x: number;
  y: number;
  yaw: number;
  pitch: number;
  moved: boolean;
};

export default function PacificAtlanticWaterFlow() {
  const MIN_ZOOM = 0.7;
  const MAX_ZOOM = 1.8;
  const INITIAL_YAW = -Math.PI / 4;
  const INITIAL_PITCH = 0.72;
  const [yaw, setYaw] = useState(INITIAL_YAW);
  const [pitch, setPitch] = useState(INITIAL_PITCH);
  const INITIAL_ZOOM = 0.8;
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [view, setView] = useState<"3d" | "2d">("3d");
  const [dragging, setDragging] = useState(false);
  const drag = useRef<Drag | null>(null);
  const flat = view === "2d";

  function selectCell(row: number, col: number) {
    setSelected((current) => (current && current[0] === row && current[1] === col ? null : [row, col]));
  }

  function cellAt(x: number, y: number): [number, number] | null {
    for (const element of document.elementsFromPoint(x, y)) {
      if (!(element instanceof Element)) continue;
      const row = element.getAttribute("data-row");
      const col = element.getAttribute("data-col");
      if (row == null || col == null || row === "" || col === "") continue;
      return [Number(row), Number(col)];
    }
    return null;
  }

  const flow = selected ? flowFrom(selected[0], selected[1]) : null;

  const scene = useMemo(() => {
    const spills = spillKeys(selected);

    const faces: Face[] = [];
    const shore = (column: number, row: number, ocean: Palette, spill: Palette) => {
      const look = shoreLook(row, column, ocean, spill, spills);
      addBox(faces, column, row, 0.16, look.palette, 0.05, {
        stroke: look.stroke,
        strokeWidth: look.strokeWidth,
      });
    };
    for (let column = -1; column <= COLS; column++) shore(column, -1, PACIFIC, SPILL_PACIFIC);
    for (let row = 0; row <= ROWS; row++) shore(-1, row, PACIFIC, SPILL_PACIFIC);
    for (let row = 0; row <= ROWS; row++) shore(COLS, row, ATLANTIC, SPILL_ATLANTIC);
    for (let column = 0; column < COLS; column++) shore(column, ROWS, ATLANTIC, SPILL_ATLANTIC);

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const look = landLook(row, col, selected);
        addBox(faces, col, row, Math.max(0.2, HEIGHTS[row][col] * HEIGHT_UNIT), look.palette, 0.1, {
          cell: [row, col],
          label: String(HEIGHTS[row][col]),
          stroke: look.stroke,
          strokeWidth: look.strokeWidth,
        });
      }
    }

    const origin = project(2, 0.7, 2, yaw, pitch);
    const scale = 64 * zoom;
    const draw = faces
      .map((face) => {
        const points = face.corners.map(([x, y, z]) => project(x, y, z, yaw, pitch));
        const depth = points.reduce((sum, point) => sum + point.depth, 0) / points.length;
        const facingUp = face.normal[1] > 0.5;
        return { face, points, depth, facingUp };
      })
      .filter((entry) => entry.facingUp || signedArea(entry.points) < 0)
      .sort((a, b) => a.depth - b.depth);

    const place = (point: Projected) => ({
      x: 450 + (point.x - origin.x) * scale,
      y: 214 + (point.y - origin.y) * scale,
    });

    return { draw, place, origin, scale };
  }, [yaw, pitch, selected, zoom]);

  const caption = (() => {
    if (!selected || !flow) {
      return flat
        ? "Click a cell to see where its water can travel. Deeper green cells reach both oceans."
        : "Drag to turn the island. Click a cell to see where its water can travel. Deeper green cells reach both oceans.";
    }
    const [row, col] = selected;
    const height = HEIGHTS[row][col];
    const phrase = oceanPhrase(reach[row][col]);
    if (!phrase) {
      return `Height ${height} at (${row}, ${col}) cannot reach an ocean. Every neighbor is taller, and this cell does not touch a shore.`;
    }
    return `Height ${height} at (${row}, ${col}) reaches ${phrase}. Highlighted cells are the downhill route, including the shore where the water spills in.`;
  })();

  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-[#eef1f4]">
      <div className="relative">
      <svg
        viewBox="0 0 900 460"
        role="img"
        aria-label={
          flat
            ? "Flat island. Click a cell to see downhill paths to the oceans."
            : "Draggable island. Drag to change the angle. Click a cell to see downhill paths to the oceans."
        }
        className={`block h-auto w-full touch-none select-none ${
          flat ? "cursor-default" : dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        onPointerDown={(event) => {
          const target = event.currentTarget;
          if (target.setPointerCapture) {
            try {
              target.setPointerCapture(event.pointerId);
            } catch {
              // Pointer capture is unavailable for synthetic events.
            }
          }
          drag.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            yaw,
            pitch,
            moved: false,
          };
          if (!flat) setDragging(true);
        }}
        onPointerMove={(event) => {
          const current = drag.current;
          if (!current || current.id !== event.pointerId) return;
          const dx = event.clientX - current.x;
          const dy = event.clientY - current.y;
          if (dx * dx + dy * dy <= 9) return;
          current.moved = true;
          if (flat) return;
          setYaw(current.yaw + dx * 0.01);
          setPitch(Math.min(1.08, Math.max(0.4, current.pitch + dy * 0.006)));
        }}
        onPointerUp={(event) => {
          const moved = drag.current?.moved ?? false;
          drag.current = null;
          setDragging(false);
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          if (moved) return;
          const cell = cellAt(event.clientX, event.clientY);
          if (!cell) return;
          selectCell(cell[0], cell[1]);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
      >
        <rect width="900" height="460" fill="#eef1f4" />
        {flat ? (
          <FlatIsland selected={selected} zoom={zoom} />
        ) : (
          <>
        {scene.draw.map((entry, index) => {
          const points = entry.points
            .map((point) => {
              const placed = scene.place(point);
              return `${placed.x.toFixed(1)},${placed.y.toFixed(1)}`;
            })
            .join(" ");
          const labelPoint = entry.face.label
            ? scene.place(
                entry.points.reduce(
                  (sum, point) => ({
                    x: sum.x + point.x / entry.points.length,
                    y: sum.y + point.y / entry.points.length,
                    depth: sum.depth,
                  }),
                  { x: 0, y: 0, depth: 0 },
                ),
              )
            : null;
          return (
            <g key={index} opacity={entry.face.opacity}>
              <polygon
                points={points}
                fill={entry.face.fill}
                stroke={entry.face.stroke}
                strokeWidth={entry.face.strokeWidth}
                strokeLinejoin="round"
                data-row={entry.face.cell?.[0]}
                data-col={entry.face.cell?.[1]}
                className={entry.face.cell ? "cursor-pointer" : undefined}
              />
              {entry.face.label && labelPoint ? (
                <text
                  x={labelPoint.x}
                  y={labelPoint.y}
                  fill={entry.face.labelFill}
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                  fontSize="15"
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="pointer-events-none"
                >
                  {entry.face.label}
                </text>
              ) : null}
            </g>
          );
        })}
        {[
          { text: "Pacific", at: project(2, 0.4, -1.9, yaw, pitch), fill: "#1d4ed8" },
          { text: "Pacific", at: project(-1.95, 0.4, 2, yaw, pitch), fill: "#1d4ed8" },
          { text: "Atlantic", at: project(6.45, 0.4, 2, yaw, pitch), fill: "#1e40af" },
          { text: "Atlantic", at: project(2, 0.4, 6.45, yaw, pitch), fill: "#1e40af" },
        ].map((label) => {
          const point = scene.place(label.at);
          return (
            <text
              key={label.text + point.x.toFixed(0) + point.y.toFixed(0)}
              x={point.x}
              y={point.y}
              fill={label.fill}
              fontFamily="ui-sans-serif, system-ui, sans-serif"
              fontSize="13"
              fontWeight="600"
              textAnchor="middle"
              className="pointer-events-none"
            >
              {label.text}
            </text>
          );
        })}
          </>
        )}
      </svg>
      <button
        type="button"
        aria-label="Reset"
        onClick={() => {
          setYaw(INITIAL_YAW);
          setPitch(INITIAL_PITCH);
          setZoom(INITIAL_ZOOM);
          setSelected(null);
        }}
        className="absolute top-3 left-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 shadow-sm hover:bg-neutral-50"
      >
        <RotateCcw className="h-4 w-4" strokeWidth={2.25} />
      </button>
      <div
        role="group"
        aria-label="View"
        className="absolute top-3 left-1/2 flex -translate-x-1/2 rounded-lg border border-neutral-200 bg-white p-0.5 shadow-sm"
      >
        {(["3d", "2d"] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={view === mode}
            onClick={() => setView(mode)}
            className={`h-7 min-w-10 cursor-pointer rounded-md px-2.5 text-[12px] font-semibold ${
              view === mode ? "bg-neutral-800 text-white" : "text-neutral-600 hover:bg-neutral-50"
            }`}
          >
            {mode === "3d" ? "3D" : "2D"}
          </button>
        ))}
      </div>
      <div className="absolute top-3 right-3 flex gap-1.5">
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom <= MIN_ZOOM}
          onClick={() => setZoom((current) => Math.max(MIN_ZOOM, Math.round((current - 0.2) * 10) / 10))}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 shadow-sm hover:bg-neutral-50 disabled:cursor-default disabled:opacity-40"
        >
          <Minus className="h-4 w-4" strokeWidth={2.25} />
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => setZoom((current) => Math.min(MAX_ZOOM, Math.round((current + 0.2) * 10) / 10))}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 shadow-sm hover:bg-neutral-50 disabled:cursor-default disabled:opacity-40"
        >
          <Plus className="h-4 w-4" strokeWidth={2.25} />
        </button>
      </div>
      </div>
      <p className="px-6 pb-4 text-center text-[13px] font-medium text-neutral-500">{caption}</p>
    </div>
  );
}
