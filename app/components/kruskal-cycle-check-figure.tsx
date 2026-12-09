const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";

const CYCLE = "#ef4444";
const CYCLE_TEXT = "#b91c1c";
const CYCLE_SOFT = "#fecaca";
const CYCLE_BG = "#fef2f2";

type Pin = {
  id: string;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  anchor: "start" | "middle" | "end";
};

// A branching spanning tree: A–B, A–C, B–D, C–E. D and E are already
// in this component, so the edge D–E is not a new component.
const TREE: Pin[] = [
  { id: "A", x: 180, y: 148, labelX: 180, labelY: 124, anchor: "middle" },
  { id: "B", x: 112, y: 220, labelX: 94, labelY: 224, anchor: "end" },
  { id: "C", x: 248, y: 220, labelX: 266, labelY: 224, anchor: "start" },
  { id: "D", x: 112, y: 292, labelX: 94, labelY: 296, anchor: "end" },
  { id: "E", x: 248, y: 292, labelX: 266, labelY: 296, anchor: "start" },
];

const TREE_EDGES: Array<[string, string]> = [
  ["A", "B"],
  ["A", "C"],
  ["B", "D"],
  ["C", "E"],
];

const SHIFT = 460;

function shift(pin: Pin): Pin {
  return { ...pin, x: pin.x + SHIFT, labelX: pin.labelX + SHIFT };
}

const AFTER = TREE.map(shift);

function byId(pins: Pin[]) {
  return Object.fromEntries(pins.map((pin) => [pin.id, pin])) as Record<string, Pin>;
}

function Vertex({ pin, ring }: { pin: Pin; ring?: string }) {
  return (
    <g>
      {ring ? <circle cx={pin.x} cy={pin.y} r="12" fill="none" stroke={ring} strokeWidth="1.75" /> : null}
      <circle cx={pin.x} cy={pin.y} r="6" fill="#4f46e5" />
      <circle cx={pin.x} cy={pin.y} r="2.2" fill="#ffffff" />
      <text
        x={pin.labelX}
        y={pin.labelY}
        textAnchor={pin.anchor}
        fontFamily={FONT}
        fontSize="15"
        fontWeight="600"
        fill="#171717"
      >
        {pin.id}
      </text>
    </g>
  );
}

function TreeEdges({ pins, color }: { pins: Pin[]; color: string }) {
  const pin = byId(pins);
  return (
    <g fill="none" stroke={color} strokeWidth="7" strokeLinecap="round">
      {TREE_EDGES.map(([from, to]) => (
        <line key={`${from}-${to}`} x1={pin[from].x} y1={pin[from].y} x2={pin[to].x} y2={pin[to].y} />
      ))}
    </g>
  );
}

export default function KruskalCycleCheckFigure() {
  const before = byId(TREE);
  const after = byId(AFTER);
  const midX = (after.D.x + after.E.x) / 2;
  const cycle = [after.D, after.B, after.A, after.C, after.E]
    .map((pin) => `${pin.x},${pin.y}`)
    .join(" ");

  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200">
      <svg
        viewBox="0 0 900 430"
        className="block h-auto w-full"
        role="img"
        aria-label="Before: a spanning tree on A, B, C, D, and E is one component, and the new edge D–E is shown as a second component. After: D and E are already in the tree, so adding D–E closes the cycle D–B–A–C–E."
      >
        <rect width="900" height="430" fill="#eef1f4" />
        <line x1="450" y1="24" x2="450" y2="406" stroke="#e4e4e7" />

        <text x="36" y="36" fontFamily={FONT} fontSize="13" fontWeight="600" fill="#737373">
          Before
        </text>
        <text x="496" y="36" fontFamily={FONT} fontSize="13" fontWeight="600" fill="#737373">
          After
        </text>

        <text x="36" y="62" fontFamily={FONT} fontSize="11" fontWeight="700" fill="#4338ca" letterSpacing="0.08em">
          COMPONENT 1 · SPANNING TREE
        </text>
        <text x="496" y="62" fontFamily={FONT} fontSize="11" fontWeight="700" fill={CYCLE_TEXT} letterSpacing="0.08em">
          CONNECTED
        </text>
        <text x="36" y="82" fontFamily={FONT} fontSize="12" fill="#52525b">
          Every vertex is already linked.
        </text>
        <text x="496" y="82" fontFamily={FONT} fontSize="12" fill="#52525b">
          The new edge closes the only path between D and E.
        </text>

        <TreeEdges pins={TREE} color="#c4c4c8" />
        <Vertex pin={before.A} />
        <Vertex pin={before.B} />
        <Vertex pin={before.C} />
        <Vertex pin={before.D} ring={CYCLE} />
        <Vertex pin={before.E} ring={CYCLE} />

        <polygon points={cycle} fill={CYCLE_SOFT} opacity="0.55" />
        <TreeEdges pins={AFTER} color="#c4c4c8" />
        <line
          x1={after.D.x}
          y1={after.D.y}
          x2={after.E.x}
          y2={after.E.y}
          stroke={CYCLE}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <g>
          <rect x={midX - 32} y={after.D.y - 10} width="64" height="20" rx="10" fill="#ffffff" stroke={CYCLE_SOFT} />
          <text x={midX} y={after.D.y + 4} textAnchor="middle" fontFamily={FONT} fontSize="11" fontWeight="700" fill={CYCLE_TEXT}>
            D — E
          </text>
        </g>
        <Vertex pin={after.A} />
        <Vertex pin={after.B} />
        <Vertex pin={after.C} />
        <Vertex pin={after.D} ring={CYCLE} />
        <Vertex pin={after.E} ring={CYCLE} />

        <g>
          <rect x="48" y="348" width="264" height="58" rx="14" fill="#ffffff" stroke={CYCLE_SOFT} />
          <text x="180" y="370" textAnchor="middle" fontFamily={FONT} fontSize="11" fontWeight="700" fill={CYCLE_TEXT} letterSpacing="0.08em">
            COMPONENT 2 · NEW EDGE
          </text>
          <line x1="124" y1="388" x2="236" y2="388" stroke={CYCLE} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="124" cy="388" r="4.5" fill={CYCLE} />
          <circle cx="236" cy="388" r="4.5" fill={CYCLE} />
          <text x="110" y="392" textAnchor="end" fontFamily={FONT} fontSize="12" fontWeight="700" fill={CYCLE_TEXT}>
            D
          </text>
          <text x="250" y="392" textAnchor="start" fontFamily={FONT} fontSize="12" fontWeight="700" fill={CYCLE_TEXT}>
            E
          </text>
        </g>

        <g>
          <rect x="508" y="348" width="344" height="58" rx="14" fill={CYCLE_BG} stroke={CYCLE_SOFT} />
          <text x="680" y="370" textAnchor="middle" fontFamily={FONT} fontSize="11" fontWeight="700" fill={CYCLE_TEXT} letterSpacing="0.08em">
            CYCLE
          </text>
          <text x="680" y="390" textAnchor="middle" fontFamily={FONT} fontSize="13" fontWeight="600" fill="#171717">
            D – B – A – C – E – D
          </text>
        </g>
      </svg>
    </div>
  );
}
