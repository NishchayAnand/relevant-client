const FONT = "var(--font-geist-sans), ui-sans-serif, sans-serif";
const ROOT = "#f97316";
const ROOT_TEXT = "#c2410c";

type Pin = {
  id: string;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  anchor: "start" | "middle" | "end";
  root?: boolean;
};

const GROUPS: Array<{
  edges: Array<[string, string]>;
  pins: Pin[];
  set: string;
  root: string;
  pill: { x: number; width: number };
}> = [
  {
    edges: [
      ["A", "B"],
      ["A", "C"],
      ["B", "C"],
    ],
    pins: [
      { id: "A", x: 160, y: 78, labelX: 160, labelY: 52, anchor: "middle", root: true },
      { id: "B", x: 104, y: 150, labelX: 86, labelY: 154, anchor: "end" },
      { id: "C", x: 216, y: 150, labelX: 234, labelY: 154, anchor: "start" },
    ],
    set: "[A, B, C]",
    root: "A",
    pill: { x: 62, width: 196 },
  },
  {
    edges: [["D", "E"]],
    pins: [
      { id: "D", x: 450, y: 86, labelX: 450, labelY: 60, anchor: "middle", root: true },
      { id: "E", x: 450, y: 158, labelX: 468, labelY: 162, anchor: "start" },
    ],
    set: "[D, E]",
    root: "D",
    pill: { x: 366, width: 168 },
  },
  {
    edges: [
      ["F", "G"],
      ["F", "H"],
      ["G", "H"],
    ],
    pins: [
      { id: "F", x: 656, y: 86, labelX: 656, labelY: 60, anchor: "middle", root: true },
      { id: "G", x: 784, y: 86, labelX: 784, labelY: 60, anchor: "middle" },
      { id: "H", x: 720, y: 158, labelX: 738, labelY: 162, anchor: "start" },
    ],
    set: "[F, G, H]",
    root: "F",
    pill: { x: 618, width: 204 },
  },
];

const PIN = Object.fromEntries(GROUPS.flatMap((group) => group.pins.map((pin) => [pin.id, pin]))) as Record<string, Pin>;

export default function ComponentRepresentativesFigure() {
  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200">
      <svg
        viewBox="0 0 900 248"
        className="block h-auto w-full"
        role="img"
        aria-label="A is the root representing [A, B, C], D represents [D, E], and F represents [F, G, H]."
      >
        <rect width="900" height="248" fill="#eef1f4" />
        <g fill="none" stroke="#c4c4c8" strokeWidth="8" strokeLinecap="round">
          {GROUPS.flatMap((group) =>
            group.edges.map(([from, to]) => (
              <line
                key={`${from}-${to}`}
                x1={PIN[from].x}
                y1={PIN[from].y}
                x2={PIN[to].x}
                y2={PIN[to].y}
              />
            )),
          )}
        </g>
        {GROUPS.map((group) => (
          <g key={group.set}>
            {group.pins.map((pin) => (
              <g key={pin.id}>
                {pin.root ? (
                  <circle cx={pin.x} cy={pin.y} r="11" fill="none" stroke={ROOT} strokeWidth="1.75" />
                ) : null}
                <circle cx={pin.x} cy={pin.y} r="6" fill={pin.root ? ROOT : "#4f46e5"} />
                <circle cx={pin.x} cy={pin.y} r="2.2" fill="#ffffff" />
                {pin.root ? (
                  <text
                    x={pin.labelX}
                    y={pin.labelY - 16}
                    textAnchor={pin.anchor}
                    fontFamily={FONT}
                    fontSize="11"
                    fontWeight="700"
                    fill={ROOT_TEXT}
                  >
                    root
                  </text>
                ) : null}
                <text
                  x={pin.labelX}
                  y={pin.labelY}
                  textAnchor={pin.anchor}
                  fontFamily={FONT}
                  fontSize="15"
                  fontWeight="600"
                  fill={pin.root ? ROOT_TEXT : "#171717"}
                >
                  {pin.id}
                </text>
              </g>
            ))}
            <rect x={group.pill.x} y="196" width={group.pill.width} height="22" rx="11" fill="#ffffff" stroke="#fed7aa" />
            <text
              x={group.pill.x + group.pill.width / 2}
              y="211"
              textAnchor="middle"
              fontFamily={FONT}
              fontSize="12"
              fontWeight="700"
              fill={ROOT_TEXT}
            >
              <tspan>{group.root}</tspan>
              <tspan fill="#737373" fontWeight="600">
                {" represents "}
              </tspan>
              <tspan fill="#4338ca">{group.set}</tspan>
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
