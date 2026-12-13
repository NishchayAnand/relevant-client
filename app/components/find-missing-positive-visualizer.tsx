"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from "react";
import { GripVertical, Pause, Play, RotateCcw } from "lucide-react";
import { LanguageMenu, type Language } from "./dijkstra-code-visualizer";

const SAMPLES: number[][] = [
  [3, 4, -1, 1],
  [1, 2, 0],
  [7, 8, 9, 11, 12],
];
const SPLIT_MIN = 32;
const SPLIT_MAX = 68;

const JAVA = [
  "public int findMissingPositive(int[] nums) {",
  "",
  "    // Insert every value so each later check is a set lookup.",
  "    Set<Integer> set = new HashSet<>();",
  "",
  "    for (int num : nums) {",
  "        set.add(num);",
  "    }",
  "",
  "    // The smallest positive integer starts at 1.",
  "    int missing = 1;",
  "",
  "    // Advance while the candidate is already in the set.",
  "    while (set.contains(missing)) {",
  "        missing++;",
  "    }",
  "",
  "    return missing;",
  "}",
];

const PYTHON = [
  "def find_missing_positive(nums):",
  "",
  "    # Insert every value so each later check is a set lookup.",
  "    seen = set()",
  "",
  "    for num in nums:",
  "        seen.add(num)",
  "",
  "    # The smallest positive integer starts at 1.",
  "    missing = 1",
  "",
  "    # Advance while the candidate is already in the set.",
  "    while missing in seen:",
  "        missing += 1",
  "",
  "    return missing",
];

type Mark = "signature" | "alloc" | "scan" | "add" | "init-missing" | "contains" | "increment" | "ret";
type Kind = "Setup" | "Scan" | "Add" | "Find" | "Answer" | "Done";
type VarName = "num" | "missing";

type Frame = {
  marks: Mark[];
  kind: Kind;
  note: string;
  num: number | null;
  missing: number | null;
  active: VarName[];
  values: number[] | null;
  fresh: number | null;
  hit: number | null;
  focus: number | null;
};

const TONES: Record<Kind, { badgeText: string; border: string }> = {
  Setup: { badgeText: "#475569", border: "#e2e8f0" },
  Scan: { badgeText: "#4338ca", border: "#c7d2fe" },
  Add: { badgeText: "#c2410c", border: "#fed7aa" },
  Find: { badgeText: "#047857", border: "#bbf7d0" },
  Answer: { badgeText: "#c2410c", border: "#fed7aa" },
  Done: { badgeText: "#6d28d9", border: "#ddd6fe" },
};

const CODE: Record<Language, string[]> = { java: JAVA, python: PYTHON };

function locate(code: string[], snippet: string, exact = false) {
  const index = code.findIndex((line) => (exact ? line.trim() === snippet : line.includes(snippet)));
  if (index < 0) throw new Error(`Missing code line: ${snippet}`);
  return index + 1;
}

const LINE: Record<Language, Record<Mark, number>> = {
  java: {
    signature: locate(JAVA, "findMissingPositive"),
    alloc: locate(JAVA, "new HashSet"),
    scan: locate(JAVA, "for (int num : nums)"),
    add: locate(JAVA, "set.add(num)"),
    "init-missing": locate(JAVA, "int missing = 1"),
    contains: locate(JAVA, "set.contains(missing)"),
    increment: locate(JAVA, "missing++"),
    ret: locate(JAVA, "return missing"),
  },
  python: {
    signature: locate(PYTHON, "def find_missing_positive"),
    alloc: locate(PYTHON, "seen = set()"),
    scan: locate(PYTHON, "for num in nums"),
    add: locate(PYTHON, "seen.add(num)"),
    "init-missing": locate(PYTHON, "missing = 1", true),
    contains: locate(PYTHON, "while missing in seen"),
    increment: locate(PYTHON, "missing += 1"),
    ret: locate(PYTHON, "return missing"),
  },
};

function insertNote(value: number, index: number) {
  if (value <= 0) return `Insert \`${value}\`. It is stored, and the search never asks for it.`;
  if (value === 1) return `Insert \`1\` from \`nums[${index}]\`. The scan will find it and move on.`;
  return `Insert \`${value}\` from \`nums[${index}]\`.`;
}

function buildFrames(nums: number[]): Frame[] {
  const frames: Frame[] = [];
  let values: number[] | null = null;
  let num: number | null = null;
  let missing: number | null = null;
  const seen = new Set<number>();

  function snap(entry: Omit<Frame, "num" | "missing" | "values">) {
    frames.push({
      ...entry,
      num,
      missing,
      values: values ? [...values] : null,
    });
  }

  snap({
    marks: ["signature"],
    kind: "Setup",
    note: `Search \`[${nums.join(", ")}]\` for the smallest positive integer that is absent.`,
    active: [],
    fresh: null,
    hit: null,
    focus: null,
  });

  values = [];
  snap({
    marks: ["alloc"],
    kind: "Setup",
    note: "`set` starts empty. The loop still has to insert each value from `nums`.",
    active: [],
    fresh: null,
    hit: null,
    focus: null,
  });

  nums.forEach((value, index) => {
    num = value;
    seen.add(value);
    values = [...(values ?? []), value];
    snap({
      marks: ["scan", "add"],
      kind: "Add",
      note: insertNote(value, index),
      active: ["num"],
      fresh: value,
      hit: null,
      focus: index,
    });
  });

  num = null;
  missing = 1;
  snap({
    marks: ["init-missing"],
    kind: "Scan",
    note: "Start the search at `missing = 1`.",
    active: ["missing"],
    fresh: null,
    hit: null,
    focus: null,
  });

  while (seen.has(missing)) {
    const found = missing;
    missing += 1;
    snap({
      marks: ["contains", "increment"],
      kind: "Find",
      note: `\`${found}\` is in \`set\`, so \`missing\` becomes \`${missing}\`.`,
      active: ["missing"],
      fresh: null,
      hit: found,
      focus: null,
    });
  }

  snap({
    marks: ["contains"],
    kind: "Answer",
    note: `\`set\` does not contain \`${missing}\`, so the loop stops.`,
    active: ["missing"],
    fresh: null,
    hit: null,
    focus: null,
  });

  snap({
    marks: ["ret"],
    kind: "Done",
    note: `Return \`${missing}\`, the smallest positive integer missing from \`nums\`.`,
    active: ["missing"],
    fresh: null,
    hit: null,
    focus: null,
  });

  return frames;
}

function colorize(text: string, language: Language): ReactNode {
  const commentAt = text.indexOf(language === "python" ? "#" : "//");
  const code = commentAt >= 0 ? text.slice(0, commentAt) : text;
  const comment = commentAt >= 0 ? text.slice(commentAt) : "";
  const keywords =
    language === "python" ? /\b(def|for|while|in|return)\b/g : /\b(public|int|for|while|new|return)\b/g;
  const parts: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = keywords.exec(code)) !== null) {
    if (match.index > last) parts.push(code.slice(last, match.index));
    parts.push(
      <span key={`${match.index}-${match[0]}`} style={{ color: "#4f46e5" }}>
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

function noteFor(note: string, language: Language) {
  return language === "python" ? note.replaceAll("`set`", "`seen`") : note;
}

export default function FindMissingPositiveVisualizer() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [language, setLanguage] = useState<Language>("java");
  const [sample, setSample] = useState(0);
  const [split, setSplit] = useState(46);
  const [resizing, setResizing] = useState(false);
  const resizingRef = useRef(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const splitRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<Array<HTMLDivElement | null>>([]);
  const nums = SAMPLES[sample];
  const frames = useMemo(() => buildFrames(nums), [nums]);
  const frame = frames[Math.min(index, frames.length - 1)];
  const done = index >= frames.length - 1;
  const code = CODE[language];
  const activeLines = frame.marks.map((mark) => LINE[language][mark]);

  useEffect(() => {
    if (!playing || done) return;
    const timer = setTimeout(() => setIndex((value) => Math.min(frames.length - 1, value + 1)), 900);
    return () => clearTimeout(timer);
  }, [playing, done, index, frames.length]);

  useEffect(() => {
    if (done) setPlaying(false);
  }, [done]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const lines = frames[Math.min(index, frames.length - 1)].marks.map((mark) => LINE[language][mark]);
    const line = lineRefs.current[Math.min(...lines) - 1];
    if (!scroller || !line) return;
    const scrollerRect = scroller.getBoundingClientRect();
    const lineRect = line.getBoundingClientRect();
    if (lineRect.top < scrollerRect.top + 8 || lineRect.bottom > scrollerRect.bottom - 8) {
      scroller.scrollTop += lineRect.top - scrollerRect.top - 24;
    }
  }, [index, language, frames]);

  function goTo(next: number) {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(frames.length - 1, next)));
  }

  function chooseSample(next: number) {
    if (next === sample) return;
    setPlaying(false);
    setIndex(0);
    setSample(next);
  }

  function clampSplit(value: number) {
    return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, value));
  }

  function onSplitDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is only available for an active pointer.
    }
    resizingRef.current = true;
    setResizing(true);
  }

  function onSplitMove(event: PointerEvent<HTMLDivElement>) {
    if (!resizingRef.current) return;
    const bounds = splitRef.current?.getBoundingClientRect();
    const codeBounds = scrollerRef.current?.getBoundingClientRect();
    if (!bounds || !codeBounds || Math.abs(codeBounds.top - bounds.top) > 8) return;
    setSplit(clampSplit(((event.clientX - bounds.left) / bounds.width) * 100));
  }

  function onSplitUp() {
    resizingRef.current = false;
    setResizing(false);
  }

  function onSplitKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    setSplit((value) => clampSplit(value + (event.key === "ArrowLeft" ? -5 : 5)));
  }

  const note = noteFor(frame.note, language);

  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-neutral-200 px-3 py-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">Input</span>
        <div className="flex min-w-0 gap-1.5 overflow-x-auto" role="group" aria-label="Sample input">
          {SAMPLES.map((option, optionIndex) => {
            const selected = optionIndex === sample;
            return (
              <button
                key={option.join(",")}
                type="button"
                aria-pressed={selected}
                onClick={() => chooseSample(optionIndex)}
                className={`shrink-0 cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-[11px] leading-none ${
                  selected
                    ? "border-neutral-800 bg-neutral-900 text-white"
                    : "border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:bg-neutral-50"
                }`}
              >
                [{option.join(", ")}]
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">Language</span>
          <LanguageMenu language={language} onChange={setLanguage} />
        </div>
      </div>

      <div
        ref={splitRef}
        style={{ "--fmp-split": `${split}%` } as CSSProperties}
        className="flex min-h-0 flex-col min-[720px]:flex-row"
      >
        <div
          ref={scrollerRef}
          className="overflow-auto bg-neutral-50 min-[720px]:w-[var(--fmp-split)] min-[720px]:shrink-0"
        >
          <div className="w-max min-w-full py-2">
            {code.map((text, lineIndex) => {
              const lineNumber = lineIndex + 1;
              const active = activeLines.includes(lineNumber);
              return (
                <div
                  key={lineNumber}
                  ref={(element) => {
                    lineRefs.current[lineIndex] = element;
                  }}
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
                  <span className="whitespace-pre font-mono text-neutral-800">{text.length > 0 ? colorize(text, language) : " "}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Drag to resize the visualization"
          aria-valuemin={SPLIT_MIN}
          aria-valuemax={SPLIT_MAX}
          aria-valuenow={Math.round(split)}
          tabIndex={0}
          onPointerDown={onSplitDown}
          onPointerMove={onSplitMove}
          onPointerUp={onSplitUp}
          onPointerCancel={onSplitUp}
          onKeyDown={onSplitKey}
          className="group relative hidden w-px shrink-0 cursor-col-resize touch-none bg-neutral-200 outline-none min-[720px]:block"
        >
          <span className="absolute inset-y-0 -left-3 -right-3" />
          <span
            className={`pointer-events-none absolute left-1/2 top-1/2 z-10 flex h-11 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-white shadow-sm ${
              resizing ? "border-indigo-300 text-indigo-600" : "border-neutral-200 text-neutral-400 group-hover:text-neutral-600"
            }`}
          >
            <GripVertical size={14} />
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col border-t border-neutral-200 min-[720px]:border-t-0">
          <div className="px-3 py-3">
            <div className="divide-y divide-neutral-200">
              <div className="flex flex-col gap-1.5" aria-live="polite">
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em]" style={{ color: TONES[frame.kind].badgeText }}>
                    {frame.kind}
                  </span>
                  <span className="h-px flex-1" style={{ background: TONES[frame.kind].border }} />
                </div>
                <p className="min-h-[3em] text-[13px] leading-[1.5] tracking-[0.005em] text-neutral-700 line-clamp-2">{renderNote(note)}</p>
              </div>
              <div className="py-2.5">
                <GutterRow label="input">
                  <InputArray values={nums} focus={frame.focus} />
                </GutterRow>
              </div>
              <div className="py-2.5">
                <GutterRow label="variables">
                  <div className="grid grid-cols-2 gap-1.5">
                    <VarCell name="num" value={frame.num} active={frame.active.includes("num")} answer={false} />
                    <VarCell
                      name="missing"
                      value={frame.missing}
                      active={frame.active.includes("missing") && frame.kind !== "Answer" && frame.kind !== "Done"}
                      answer={frame.kind === "Answer" || frame.kind === "Done"}
                    />
                  </div>
                </GutterRow>
              </div>
              <div className="py-2.5">
                <GutterRow label={language === "python" ? "seen" : "set"}>
                  <SetRow values={frame.values} fresh={frame.fresh} hit={frame.hit} />
                </GutterRow>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(0)}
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
          {index + 1} / {frames.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            disabled={playing || index === 0}
            className="inline-flex cursor-pointer items-center rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[12px] font-medium leading-none text-neutral-700 disabled:cursor-default disabled:text-neutral-300"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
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

function InputArray({ values, focus }: { values: number[]; focus: number | null }) {
  return (
    <div className="grid w-fit gap-x-1.5 gap-y-1" style={{ gridTemplateColumns: `repeat(${values.length}, 2.5rem)` }}>
      {values.map((_, index) => {
        const current = focus === index;
        return (
          <div key={`i-${index}`} className="text-center font-mono text-[10px]" style={{ color: current ? "#10b981" : "#a3a3a3" }}>
            {index}
          </div>
        );
      })}
      {values.map((value, index) => {
        const current = focus === index;
        return (
          <div
            key={`c-${index}`}
            className="flex h-9 items-center justify-center rounded-md border font-mono text-[13px] font-bold"
            style={{
              color: current ? "#047857" : "#171717",
              background: current ? "#ecfdf5" : "#ffffff",
              borderColor: current ? "#10b981" : "#e5e7eb",
              boxShadow: current ? "0 0 0 2px #a7f3d0" : "none",
            }}
          >
            {value}
          </div>
        );
      })}
    </div>
  );
}

function GutterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr] items-center gap-x-3">
      <SectionLabel>{label}</SectionLabel>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-neutral-500">{children}</div>;
}

function renderNote(text: string): ReactNode {
  const parts = text.split("`");
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <code key={index} className="rounded-[4px] bg-neutral-100 px-1 py-[1px] font-mono text-[11.5px] font-medium text-neutral-800">
        {part}
      </code>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

function VarCell({ name, value, active, answer }: { name: string; value: number | null; active: boolean; answer: boolean }) {
  const known = value !== null;
  const color = answer ? "#c2410c" : active ? "#047857" : known ? "#171717" : "#d4d4d8";
  return (
    <div
      className="flex h-9 min-w-0 items-center justify-between gap-1 rounded-md px-1.5"
      style={{ background: answer ? "#fff7ed" : active ? "#ecfdf5" : "transparent" }}
    >
      <span className="shrink-0 font-mono text-[10px] font-medium" style={{ color: answer ? "#c2410c" : active ? "#047857" : "#737373" }}>
        {name}
      </span>
      <span className="shrink-0 text-[14px] font-bold leading-none tabular-nums" style={{ color }}>
        {known ? value : "—"}
      </span>
    </div>
  );
}

function SetRow({ values, fresh, hit }: { values: number[] | null; fresh: number | null; hit: number | null }) {
  if (values === null) return <EmptyCell text="—" />;
  if (values.length === 0) return <EmptyCell text="empty" />;
  return (
    <div className="flex gap-1.5">
      {values.map((value, index) => {
        const wrote = value === fresh && index === values.length - 1;
        const current = value === hit;
        return (
          <div
            key={`${value}-${index}`}
            className="flex h-9 min-w-9 items-center justify-center rounded-md border px-2 font-mono text-[13px] font-bold"
            style={{
              color: wrote ? "#4338ca" : current ? "#047857" : "#171717",
              background: current ? "#ecfdf5" : wrote ? "#eef2ff" : "#ffffff",
              borderColor: current ? "#10b981" : wrote ? "#c7d2fe" : "#e5e7eb",
              boxShadow: current ? "0 0 0 2px #a7f3d0" : "none",
            }}
          >
            {value}
          </div>
        );
      })}
    </div>
  );
}

function EmptyCell({ text }: { text: string }) {
  return (
    <div
      className="flex h-9 min-w-9 items-center justify-center rounded-md border px-2 font-mono text-[13px] font-bold"
      style={{ color: text === "—" ? "#d4d4d8" : "#a3a3a3", background: "#ffffff", borderColor: "#e5e7eb" }}
    >
      {text}
    </div>
  );
}
