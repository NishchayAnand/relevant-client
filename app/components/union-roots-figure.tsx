const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";
const ROOT = "#f97316";
const ROOT_TEXT = "#c2410c";

type Node = {
  id: string;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  anchor: "start" | "middle" | "end";
  root?: boolean;
};

type Edge = {
  from: string;
  to: string;
  fresh?: boolean;
};

const BEFORE: Node[] = [
  { id: "A", x: 148, y: 92, labelX: 148, labelY: 66, anchor: "middle", root: true },
  { id: "B", x: 94, y: 176, labelX: 76, labelY: 180, anchor: "end" },
  { id: "C", x: 202, y: 176, labelX: 202, labelY: 200, anchor: "middle" },
  { id: "D", x: 348, y: 92, labelX: 348, labelY: 66, anchor: "middle", root: true },
  { id: "E", x: 348, y: 176, labelX: 366, labelY: 180, anchor: "start" },
];

const AFTER: Node[] = [
  { id: "A", x: 710, y: 84, labelX: 710, labelY: 58, anchor: "middle", root: true },
  { id: "B", x: 630, y: 168, labelX: 612, labelY: 172, anchor: "end" },
  { id: "C", x: 710, y: 168, labelX: 692, labelY: 172, anchor: "end" },
  { id: "D", x: 790, y: 168, labelX: 808, labelY: 172, anchor: "start" },
  { id: "E", x: 790, y: 248, labelX: 808, labelY: 252, anchor: "start" },
];

const BEFORE_EDGES: Edge[] = [
  { from: "B", to: "A" },
  { from: "C", to: "A" },
  { from: "E", to: "D" },
];

const AFTER_EDGES: Edge[] = [
  { from: "B", to: "A" },
  { from: "C", to: "A" },
  { from: "E", to: "D" },
  { from: "D", to: "A", fresh: true },
];

function byId(nodes: Node[]) {
  return Object.fromEntries(nodes.map((node) => [node.id, node])) as Record<string, Node>;
}

function pointer(from: Node, to: Node) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const startGap = 8;
  const endGap = to.root ? 20 : 15;
  return {
    x1: from.x + (dx / length) * startGap,
    y1: from.y + (dy / length) * startGap,
    x2: to.x - (dx / length) * endGap,
    y2: to.y - (dy / length) * endGap,
  };
}

function Tree({ nodes, edges }: { nodes: Node[]; edges: Edge[] }) {
  const pin = byId(nodes);
  return (
    <>
      {edges.map((edge) => {
        const line = pointer(pin[edge.from], pin[edge.to]);
        return (
          <line
            key={`${edge.from}-${edge.to}`}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            fill="none"
            stroke={edge.fresh ? ROOT : "#c4c4c8"}
            strokeWidth="2.75"
            strokeLinecap="round"
            markerEnd={edge.fresh ? "url(#union-arrow-orange)" : "url(#union-arrow-gray)"}
          />
        );
      })}
      {nodes.map((node) => (
        <g key={node.id}>
          {node.root ? <circle cx={node.x} cy={node.y} r="11" fill="none" stroke={ROOT} strokeWidth="1.75" /> : null}
          <circle cx={node.x} cy={node.y} r="6" fill={node.root ? ROOT : "#4f46e5"} />
          <circle cx={node.x} cy={node.y} r="2.2" fill="#ffffff" />
          {node.root ? (
            <text
              x={node.labelX}
              y={node.labelY - 16}
              textAnchor={node.anchor}
              fontFamily={FONT}
              fontSize="11"
              fontWeight="700"
              fill={ROOT_TEXT}
            >
              root
            </text>
          ) : null}
          <text
            x={node.labelX}
            y={node.labelY}
            textAnchor={node.anchor}
            fontFamily={FONT}
            fontSize="15"
            fontWeight="600"
            fill={node.root ? ROOT_TEXT : "#171717"}
          >
            {node.id}
          </text>
        </g>
      ))}
    </>
  );
}

export default function UnionRootsFigure() {
  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200">
      <svg
        viewBox="0 0 900 304"
        className="block h-auto w-full"
        role="img"
        aria-label="Connecting C and E merges the two components by linking their roots: parent[D] becomes A. B, C, and E keep their parents."
      >
        <rect width="900" height="304" fill="#eef1f4" />
        <defs>
          <marker id="union-arrow-gray" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0 0 L8 4 L0 8 Z" fill="#a1a1aa" />
          </marker>
          <marker id="union-arrow-orange" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0 0 L8 4 L0 8 Z" fill={ROOT} />
          </marker>
        </defs>
        <text x="36" y="32" fontFamily={FONT} fontSize="13" fontWeight="600" fill="#737373">
          Before
        </text>
        <text x="520" y="32" fontFamily={FONT} fontSize="13" fontWeight="600" fill="#737373">
          After
        </text>
        <line x1="470" y1="24" x2="470" y2="280" stroke="#e4e4e7" />
        <Tree nodes={BEFORE} edges={BEFORE_EDGES} />
        <path d="M214 168 Q 275 112 336 168" fill="none" stroke="#6366f1" strokeWidth="2" strokeDasharray="5 6" />
        <rect x="248" y="124" width="54" height="20" rx="10" fill="#ffffff" stroke="#c7d2fe" />
        <text x="275" y="138" textAnchor="middle" fontFamily={FONT} fontSize="11" fontWeight="700" fill="#4338ca">
          C — E
        </text>
        <rect x="102" y="224" width="92" height="22" rx="11" fill="#ffffff" stroke="#c7d2fe" />
        <text x="148" y="239" textAnchor="middle" fontFamily={FONT} fontSize="12" fontWeight="700" fill="#4338ca">
          [A, B, C]
        </text>
        <rect x="316" y="224" width="64" height="22" rx="11" fill="#ffffff" stroke="#c7d2fe" />
        <text x="348" y="239" textAnchor="middle" fontFamily={FONT} fontSize="12" fontWeight="700" fill="#4338ca">
          [D, E]
        </text>
        <Tree nodes={AFTER} edges={AFTER_EDGES} />
        <rect x="646" y="272" width="128" height="22" rx="11" fill="#ffffff" stroke="#fed7aa" />
        <text x="710" y="287" textAnchor="middle" fontFamily={FONT} fontSize="12" fontWeight="700" fill={ROOT_TEXT}>
          parent[D] = A
        </text>
      </svg>
    </div>
  );
}
