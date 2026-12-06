"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

const INITIAL: Record<string, string> = { A: "A", B: "A", C: "A", D: "D", E: "D" };
const LINKED: Record<string, string> = { A: "A", B: "A", C: "A", D: "A", E: "D" };

const GROUPS = [
  ["A", "B", "C"],
  ["D", "E"],
];

type Language = "java" | "python";
type Mark = "call" | "find-x" | "find-y" | "compare" | "link";

type Frame = {
  mark: Mark;
  focus: string[];
  parent: Record<string, string>;
};

const FRAMES: Frame[] = [
  { mark: "call", focus: ["C", "E"], parent: INITIAL },
  { mark: "find-x", focus: ["C"], parent: INITIAL },
  { mark: "find-y", focus: ["E"], parent: INITIAL },
  { mark: "compare", focus: ["A", "D"], parent: INITIAL },
  { mark: "link", focus: ["D"], parent: LINKED },
];

const JAVA = [
  "void union(int x, int y) {",
  "    int rootX = find(x);",
  "    int rootY = find(y);",
  "    if (rootX != rootY) {",
  "        parent[rootY] = rootX;",
  "    }",
  "}",
];

const PYTHON = [
  "def union(x, y):",
  "    root_x = find(x)",
  "    root_y = find(y)",
  "    if root_x != root_y:",
  "        parent[root_y] = root_x",
];

const CODE: Record<Language, string[]> = { java: JAVA, python: PYTHON };

const LINE: Record<Language, Record<Mark, number>> = {
  java: { call: 1, "find-x": 2, "find-y": 3, compare: 4, link: 5 },
  python: { call: 1, "find-x": 2, "find-y": 3, compare: 4, link: 5 },
};

const MARKS: Mark[] = ["call", "find-x", "find-y", "compare", "link"];

const VARIABLES: Array<{ key: "x" | "y" | "rootX" | "rootY"; value: string; from: Mark }> = [
  { key: "x", value: "C", from: "call" },
  { key: "y", value: "E", from: "call" },
  { key: "rootX", value: "A", from: "find-x" },
  { key: "rootY", value: "D", from: "find-y" },
];

function variableName(key: (typeof VARIABLES)[number]["key"], language: Language) {
  if (language === "java") return key;
  if (key === "rootX") return "root_x";
  if (key === "rootY") return "root_y";
  return key;
}

function activeKeys(mark: Mark) {
  if (mark === "call") return ["x", "y"];
  if (mark === "find-x") return ["rootX"];
  if (mark === "find-y") return ["rootY"];
  return ["rootX", "rootY"];
}

function colorize(text: string, language: Language): ReactNode {
  const keywords = language === "python" ? /\b(def|if)\b/g : /\b(void|int|if)\b/g;
  const parts: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = keywords.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(
      <span key={`${match.index}-${match[0]}`} style={{ color: "#4f46e5" }}>
        {match[0]}
      </span>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export default function UnionOperationVisualizer() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [language, setLanguage] = useState<Language>("java");
  const frame = FRAMES[Math.min(index, FRAMES.length - 1)];
  const done = index >= FRAMES.length - 1;
  const code = CODE[language];
  const activeLine = LINE[language][frame.mark];

  useEffect(() => {
    if (!playing || done) return;
    const timer = setTimeout(() => setIndex((value) => value + 1), 900);
    return () => clearTimeout(timer);
  }, [playing, done, index]);

  useEffect(() => {
    if (done) setPlaying(false);
  }, [done]);

  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div className="flex items-center gap-2 border-b border-neutral-200 px-3 py-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">Language</span>
        <div className="inline-flex rounded-lg border border-neutral-200 p-0.5">
          {(["java", "python"] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setLanguage(id)}
              className={
                "cursor-pointer rounded-md px-2 py-1 text-xs font-medium " +
                (language === id ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-50")
              }
            >
              {id === "java" ? "Java" : "Python"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col min-[720px]:flex-row">
        <div className="min-w-0 bg-neutral-50 min-[720px]:w-[46%] min-[720px]:border-r min-[720px]:border-neutral-200">
          <div className="overflow-x-auto py-2">
            {code.map((text, lineIndex) => {
              const lineNumber = lineIndex + 1;
              const active = lineNumber === activeLine;
              return (
                <div
                  key={lineNumber}
                  data-active={active ? "true" : "false"}
                  className="flex w-max min-w-full items-start pr-4 text-[12.5px] leading-5"
                  style={{ background: active ? "#eef2ff" : "#fafafa" }}
                >
                  <span
                    className="sticky left-0 w-8 shrink-0 select-none pr-2 text-right font-mono tabular-nums"
                    style={{
                      color: active ? "#4338ca" : "#a3a3a3",
                      background: active ? "#eef2ff" : "#fafafa",
                      boxShadow: active ? "inset 2px 0 0 #4f46e5" : "none",
                    }}
                  >
                    {lineNumber}
                  </span>
                  <span className="whitespace-pre font-mono text-neutral-800">{colorize(text, language)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 border-t border-neutral-200 px-3 py-3 min-[720px]:w-[54%] min-[720px]:border-t-0">
          <div className="grid grid-cols-4 gap-1.5">
            {VARIABLES.map((variable) => {
              const known = MARKS.indexOf(frame.mark) >= MARKS.indexOf(variable.from);
              const active = known && activeKeys(frame.mark).includes(variable.key);
              const rootValue = variable.key === "rootX" || variable.key === "rootY";
              return (
                <div key={variable.key} className="min-w-0">
                  <div className="truncate text-center font-mono text-[11px] text-neutral-500">
                    {variableName(variable.key, language)}
                  </div>
                  <div
                    className="mt-1 flex h-9 items-center justify-center rounded-lg border text-[13px] font-bold"
                    style={{
                      color: !known ? "#d4d4d8" : active ? "#047857" : rootValue ? "#c2410c" : "#171717",
                      background: active ? "#ecfdf5" : "#ffffff",
                      borderColor: active ? "#10b981" : known && rootValue ? "#fed7aa" : "#e5e7eb",
                      boxShadow: active ? "0 0 0 2px #a7f3d0" : "none",
                    }}
                  >
                    {known ? variable.value : "—"}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 overflow-x-auto rounded-xl bg-[#eef1f4] px-3 py-3">
            <div className="flex w-max items-start gap-3">
              <div className="w-14 shrink-0 pt-0.5 text-right text-[11px] font-medium leading-5 text-neutral-500">
                <div className="h-5">i</div>
                <div className="mt-1 flex h-9 items-center justify-end">parent[i]</div>
              </div>
              {GROUPS.map((ids) => (
                <div key={ids.join("-")} className="flex gap-1">
                  {ids.map((id) => {
                    const root = frame.parent[id] === id;
                    const current = frame.focus.includes(id);
                    return (
                      <div key={id} className="w-8">
                        <div
                          className="h-5 text-center text-[12px] font-semibold leading-5"
                          style={{ color: current ? "#047857" : root ? "#c2410c" : "#171717" }}
                        >
                          {id}
                        </div>
                        <div
                          className="mt-1 flex h-9 items-center justify-center rounded-lg border text-[13px] font-bold"
                          style={{
                            color: "#c2410c",
                            background: current ? "#ecfdf5" : root ? "#fff7ed" : "#ffffff",
                            borderColor: current ? "#10b981" : root ? "#fdba74" : "#c7d2fe",
                            boxShadow: current ? "0 0 0 2px #a7f3d0" : "none",
                          }}
                        >
                          {frame.parent[id]}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex(0);
            }}
            disabled={index === 0 && !playing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700 disabled:cursor-default disabled:text-neutral-300"
          >
            <RotateCcw size={12} />
            Reset
          </button>
          <button
            type="button"
            onClick={() => {
              if (done) {
                setIndex(0);
                setPlaying(true);
                return;
              }
              setPlaying((value) => !value);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700"
          >
            {playing && !done ? <Pause size={12} /> : <Play size={12} />}
            {done ? "Replay" : playing ? "Pause" : "Play"}
          </button>
        </div>
        <span className="text-[12px] tabular-nums text-neutral-500">
          {index + 1} / {FRAMES.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex((value) => Math.max(0, value - 1));
            }}
            disabled={playing || index === 0}
            className="inline-flex cursor-pointer items-center rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700 disabled:cursor-default disabled:text-neutral-300"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex((value) => Math.min(FRAMES.length - 1, value + 1));
            }}
            disabled={playing || done}
            className="inline-flex cursor-pointer items-center rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1.5 text-[12px] font-medium leading-none text-indigo-700 disabled:cursor-default disabled:border-neutral-200 disabled:bg-white disabled:text-neutral-300"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
