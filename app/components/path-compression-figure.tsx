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
  { id: "A", x: 200, y: 108, labelX: 200, labelY: 82, anchor: "middle", root: true },
  { id: "B", x: 100, y: 196, labelX: 100, labelY: 220, anchor: "middle" },
  { id: "C", x: 200, y: 196, labelX: 200, labelY: 220, anchor: "middle" },
  { id: "D", x: 300, y: 196, labelX: 318, labelY: 200, anchor: "start" },
  { id: "E", x: 300, y: 284, labelX: 318, labelY: 288, anchor: "start" },
];

const AFTER: Node[] = [
  { id: "A", x: 700, y: 96, labelX: 700, labelY: 70, anchor: "middle", root: true },
  { id: "B", x: 560, y: 210, labelX: 560, labelY: 234, anchor: "middle" },
  { id: "C", x: 650, y: 210, labelX: 650, labelY: 234, anchor: "middle" },
  { id: "D", x: 750, y: 210, labelX: 750, labelY: 234, anchor: "middle" },
  { id: "E", x: 840, y: 210, labelX: 840, labelY: 234, anchor: "middle" },
];

const BEFORE_EDGES: Edge[] = [
  { from: "B", to: "A" },
  { from: "C", to: "A" },
  { from: "D", to: "A" },
  { from: "E", to: "D" },
];

const AFTER_EDGES: Edge[] = [
  { from: "B", to: "A" },
  { from: "C", to: "A" },
  { from: "D", to: "A" },
  { from: "E", to: "A", fresh: true },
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
            stroke={edge.fresh ? ROOT : "#c4c4c8"}
            strokeWidth="2.75"
            strokeLinecap="round"
            markerEnd={edge.fresh ? "url(#compress-arrow-orange)" : "url(#compress-arrow-gray)"}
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

export default function PathCompressionFigure() {
  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200">
      <svg
        viewBox="0 0 900 340"
        className="block h-auto w-full"
        role="img"
        aria-label="Before find(E), B, C, and D point at the root A, and E points at D. Path compression then points E directly at A."
      >
        <rect width="900" height="340" fill="#eef1f4" />
        <defs>
          <marker id="compress-arrow-gray" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0 0 L8 4 L0 8 Z" fill="#a1a1aa" />
          </marker>
          <marker id="compress-arrow-orange" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0 0 L8 4 L0 8 Z" fill={ROOT} />
          </marker>
        </defs>
        <text x="36" y="32" fontFamily={FONT} fontSize="13" fontWeight="600" fill="#737373">
          Before find(E)
        </text>
        <text x="500" y="32" fontFamily={FONT} fontSize="13" fontWeight="600" fill="#737373">
          After find(E)
        </text>
        <line x1="450" y1="24" x2="450" y2="316" stroke="#e4e4e7" />
        <Tree nodes={BEFORE} edges={BEFORE_EDGES} />
        <Tree nodes={AFTER} edges={AFTER_EDGES} />
        <rect x="636" y="268" width="128" height="22" rx="11" fill="#ffffff" stroke="#fed7aa" />
        <text x="700" y="283" textAnchor="middle" fontFamily={FONT} fontSize="12" fontWeight="700" fill={ROOT_TEXT}>
          parent[E] = A
        </text>
      </svg>
    </div>
  );
}
