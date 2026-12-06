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

const RULE: Node[] = [
  { id: "A", x: 200, y: 120, labelX: 200, labelY: 94, anchor: "middle", root: true },
  { id: "B", x: 112, y: 204, labelX: 112, labelY: 228, anchor: "middle" },
  { id: "C", x: 200, y: 204, labelX: 200, labelY: 228, anchor: "middle" },
  { id: "D", x: 288, y: 204, labelX: 306, labelY: 208, anchor: "start" },
  { id: "E", x: 288, y: 286, labelX: 306, labelY: 290, anchor: "start" },
];

const GROWTH: Node[] = [
  { id: "D", x: 690, y: 120, labelX: 690, labelY: 94, anchor: "middle", root: true },
  { id: "E", x: 600, y: 204, labelX: 600, labelY: 228, anchor: "middle" },
  { id: "A", x: 780, y: 204, labelX: 798, labelY: 208, anchor: "start" },
  { id: "B", x: 730, y: 286, labelX: 712, labelY: 290, anchor: "end" },
  { id: "C", x: 830, y: 286, labelX: 848, labelY: 290, anchor: "start" },
];

const RULE_EDGES: Edge[] = [
  { from: "B", to: "A" },
  { from: "C", to: "A" },
  { from: "E", to: "D" },
  { from: "D", to: "A", fresh: true },
];

const GROWTH_EDGES: Edge[] = [
  { from: "E", to: "D" },
  { from: "B", to: "A" },
  { from: "C", to: "A" },
  { from: "A", to: "D", fresh: true },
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
            markerEnd={edge.fresh ? "url(#size-rank-arrow-orange)" : "url(#size-rank-arrow-gray)"}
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

export default function UnionBySizeFigure() {
  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200">
      <svg
        viewBox="0 0 900 352"
        className="block h-auto w-full"
        role="img"
        aria-label="Union by size attaches the smaller tree under the larger one: parent[D] becomes A, and B and C stay one step from the root. Attaching A under D instead pushes B and C farther from the root."
      >
        <rect width="900" height="352" fill="#eef1f4" />
        <defs>
          <marker id="size-rank-arrow-gray" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0 0 L8 4 L0 8 Z" fill="#a1a1aa" />
          </marker>
          <marker id="size-rank-arrow-orange" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0 0 L8 4 L0 8 Z" fill={ROOT} />
          </marker>
        </defs>
        <text x="36" y="32" fontFamily={FONT} fontSize="13" fontWeight="600" fill="#737373">
          Smaller under larger
        </text>
        <text x="36" y="50" fontFamily={FONT} fontSize="12" fontWeight="600" fill="#a3a3a3">
          size 2 under size 3
        </text>
        <text x="500" y="32" fontFamily={FONT} fontSize="13" fontWeight="600" fill="#737373">
          Larger under smaller
        </text>
        <text x="500" y="50" fontFamily={FONT} fontSize="12" fontWeight="600" fill="#a3a3a3">
          size 3 under size 2
        </text>
        <line x1="450" y1="24" x2="450" y2="328" stroke="#e4e4e7" />
        <Tree nodes={RULE} edges={RULE_EDGES} />
        <Tree nodes={GROWTH} edges={GROWTH_EDGES} />
        <rect x="136" y="316" width="128" height="22" rx="11" fill="#ffffff" stroke="#fed7aa" />
        <text x="200" y="331" textAnchor="middle" fontFamily={FONT} fontSize="12" fontWeight="700" fill={ROOT_TEXT}>
          parent[D] = A
        </text>
        <rect x="626" y="316" width="128" height="22" rx="11" fill="#ffffff" stroke="#fed7aa" />
        <text x="690" y="331" textAnchor="middle" fontFamily={FONT} fontSize="12" fontWeight="700" fill={ROOT_TEXT}>
          parent[A] = D
        </text>
      </svg>
    </div>
  );
}
