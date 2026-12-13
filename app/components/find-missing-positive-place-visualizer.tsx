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
  "    int n = nums.length;",
  "    int i = 0;",
  "",
  "    // Place every value from 1 to n at index number - 1.",
  "    while (i < n) {",
  "",
  "        int correctIndex = nums[i] - 1;",
  "",
  "        if (nums[i] > 0 && nums[i] <= n && nums[i] != nums[correctIndex]) {",
  "",
  "            int temp = nums[i];",
  "            nums[i] = nums[correctIndex];",
  "            nums[correctIndex] = temp;",
  "",
  "        } else {",
  "            i++;",
  "        }",
  "",
  "    }",
  "",
  "    // The first index that does not hold index + 1 is the gap.",
  "    for (int j = 0; j < n; j++) {",
  "        if (nums[j] != j + 1) {",
  "            return j + 1;",
  "        }",
  "    }",
  "",
  "    // Every integer from 1 to n is already present.",
  "    return n + 1;",
  "}",
];

const PYTHON = [
  "def find_missing_positive(nums):",
  "",
  "    n = len(nums)",
  "    i = 0",
  "",
  "    # Place every value from 1 to n at index number - 1.",
  "    while i < n:",
  "",
  "        correct_index = nums[i] - 1",
  "",
  "        if 0 < nums[i] <= n and nums[i] != nums[correct_index]:",
  "",
  "            nums[i], nums[correct_index] = nums[correct_index], nums[i]",
  "",
  "        else:",
  "            i += 1",
  "",
  "    # The first index that does not hold index + 1 is the gap.",
  "    for j in range(n):",
  "        if nums[j] != j + 1:",
  "            return j + 1",
  "",
  "    # Every integer from 1 to n is already present.",
  "    return n + 1",
];

type Mark = "signature" | "init-n" | "init-i" | "while" | "index" | "check" | "swap" | "swap-a" | "swap-b" | "swap-c" | "advance" | "for" | "probe" | "ret-gap" | "ret-full";
type Kind = "Setup" | "Scan" | "Swap" | "Find" | "Answer" | "Done";
type VarName = "n" | "i" | "correctIndex" | "temp" | "j";

type Frame = {
  marks: Mark[];
  kind: Kind;
  note: string;
  n: number | null;
  i: number | null;
  correctIndex: number | null;
  temp: number | null;
  j: number | null;
  result: number | null;
  active: VarName[];
  slots: number[];
  focus: number | null;
  wrote: number[];
};

const TONES: Record<Kind, { badgeText: string; border: string }> = {
  Setup: { badgeText: "#475569", border: "#e2e8f0" },
  Scan: { badgeText: "#4338ca", border: "#c7d2fe" },
  Swap: { badgeText: "#c2410c", border: "#fed7aa" },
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
    "init-n": locate(JAVA, "int n = nums.length"),
    "init-i": locate(JAVA, "int i = 0"),
    while: locate(JAVA, "while (i < n)"),
    index: locate(JAVA, "int correctIndex"),
    check: locate(JAVA, "nums[i] > 0"),
    swap: locate(JAVA, "int temp = nums[i]"),
    "swap-a": locate(JAVA, "int temp = nums[i]"),
    "swap-b": locate(JAVA, "nums[i] = nums[correctIndex]"),
    "swap-c": locate(JAVA, "nums[correctIndex] = temp"),
    advance: locate(JAVA, "i++"),
    for: locate(JAVA, "for (int j = 0; j < n; j++)"),
    probe: locate(JAVA, "nums[j] != j + 1"),
    "ret-gap": locate(JAVA, "return j + 1"),
    "ret-full": locate(JAVA, "return n + 1"),
  },
  python: {
    signature: locate(PYTHON, "def find_missing_positive"),
    "init-n": locate(PYTHON, "n = len(nums)"),
    "init-i": locate(PYTHON, "i = 0", true),
    while: locate(PYTHON, "while i < n"),
    index: locate(PYTHON, "correct_index = nums[i] - 1"),
    check: locate(PYTHON, "0 < nums[i] <= n"),
    swap: locate(PYTHON, "nums[i], nums[correct_index]"),
    "swap-a": locate(PYTHON, "nums[i], nums[correct_index]"),
    "swap-b": locate(PYTHON, "nums[i], nums[correct_index]"),
    "swap-c": locate(PYTHON, "nums[i], nums[correct_index]"),
    advance: locate(PYTHON, "i += 1"),
    for: locate(PYTHON, "for j in range(n)"),
    probe: locate(PYTHON, "nums[j] != j + 1"),
    "ret-gap": locate(PYTHON, "return j + 1"),
    "ret-full": locate(PYTHON, "return n + 1"),
  },
};

function checkNote(value: number, length: number, correctIndex: number, home: number | null) {
  if (value <= 0) return `\`${value}\` is not between \`1\` and \`n\`, so the swap is skipped.`;
  if (value > length) return `\`${value}\` is greater than \`n\`, so the swap is skipped.`;
  if (home === value) return `\`${value}\` is already at index \`${correctIndex}\`, so the swap is skipped.`;
  return `\`${value}\` belongs at index \`${correctIndex}\`, and that cell holds \`${home}\`, so the swap runs.`;
}

function buildFrames(input: number[], language: Language): Frame[] {
  const frames: Frame[] = [];
  const slots = [...input];
  let n: number | null = null;
  let i: number | null = null;
  let correctIndex: number | null = null;
  let temp: number | null = null;
  let j: number | null = null;
  let result: number | null = null;

  function snap(entry: Omit<Frame, "n" | "i" | "correctIndex" | "temp" | "j" | "result" | "slots">) {
    frames.push({
      ...entry,
      n,
      i,
      correctIndex,
      temp,
      j,
      result,
      slots: [...slots],
    });
  }

  snap({
    marks: ["signature"],
    kind: "Setup",
    note: `Place each value of \`[${input.join(", ")}]\` at index \`number - 1\`, then read the first gap.`,
    active: [],
    focus: null,
    wrote: [],
  });

  n = slots.length;
  snap({
    marks: ["init-n"],
    kind: "Setup",
    note: `\`n\` is \`${n}\`.`,
    active: ["n"],
    focus: null,
    wrote: [],
  });

  i = 0;
  snap({
    marks: ["init-i"],
    kind: "Setup",
    note: "`i` starts at `0`.",
    active: ["i"],
    focus: 0,
    wrote: [],
  });

  const length = slots.length;
  let cursor = 0;
  while (true) {
    temp = null;
    correctIndex = null;
    i = cursor;
    const enter = cursor < length;
    snap({
      marks: ["while"],
      kind: "Scan",
      note: enter
        ? `\`i\` is \`${cursor}\`, which is less than \`n\`, so the loop continues.`
        : `\`i\` is \`${cursor}\`, which is not less than \`n\`, so placement stops.`,
      active: [],
      focus: enter ? cursor : null,
      wrote: [],
    });
    if (!enter) break;

    const index = cursor;
    const value = slots[index];
    correctIndex = value - 1;
    snap({
      marks: ["index"],
      kind: "Scan",
      note: `\`nums[${index}]\` is \`${value}\`, so \`correctIndex\` is \`${correctIndex}\`.`,
      active: ["correctIndex"],
      focus: index,
      wrote: [],
    });

    const inRange = value > 0 && value <= length;
    const home = inRange ? slots[correctIndex] : null;
    const swapping = inRange && home !== value;
    snap({
      marks: ["check"],
      kind: "Scan",
      note: checkNote(value, length, correctIndex, home),
      active: [],
      focus: index,
      wrote: [],
    });

    if (swapping && home !== null) {
      const saved = value;
      const displaced = home;
      if (language === "java") {
        temp = saved;
        snap({
          marks: ["swap-a"],
          kind: "Swap",
          note: `\`temp\` saves \`${saved}\` from index \`${index}\`.`,
          active: ["temp"],
          focus: index,
          wrote: [],
        });
        slots[index] = displaced;
        snap({
          marks: ["swap-b"],
          kind: "Swap",
          note: `Index \`${index}\` receives \`${displaced}\`.`,
          active: [],
          focus: correctIndex,
          wrote: [index],
        });
        slots[correctIndex] = saved;
        snap({
          marks: ["swap-c"],
          kind: "Swap",
          note: `Index \`${correctIndex}\` receives \`${saved}\`.`,
          active: [],
          focus: null,
          wrote: [correctIndex],
        });
      } else {
        slots[index] = displaced;
        slots[correctIndex] = saved;
        snap({
          marks: ["swap"],
          kind: "Swap",
          note: `Swap \`${saved}\` into index \`${correctIndex}\`, and index \`${index}\` receives \`${displaced}\`.`,
          active: [],
          focus: null,
          wrote: [index, correctIndex],
        });
      }
    } else {
      cursor += 1;
      i = cursor;
      snap({
        marks: ["advance"],
        kind: "Scan",
        note: `\`i\` moves to \`${i}\`.`,
        active: ["i"],
        focus: i,
        wrote: [],
      });
    }
  }

  j = 0;
  snap({
    marks: ["for"],
    kind: "Scan",
    note: "`j` starts at `0`.",
    active: ["j"],
    focus: 0,
    wrote: [],
  });

  while (j < length) {
    const expected = j + 1;
    if (slots[j] !== expected) {
      snap({
        marks: ["probe"],
        kind: "Answer",
        note: `\`nums[${j}]\` is \`${slots[j]}\`, not \`${expected}\`.`,
        active: [],
        focus: j,
        wrote: [],
      });
      result = expected;
      snap({
        marks: ["ret-gap"],
        kind: "Done",
        note: `Return \`${result}\`, the smallest missing positive integer.`,
        active: [],
        focus: j,
        wrote: [],
      });
      return frames;
    }
    snap({
      marks: ["probe"],
      kind: "Find",
      note: `\`nums[${j}]\` is \`${expected}\`, so index \`${j}\` is filled.`,
      active: [],
      focus: j,
      wrote: [],
    });
    j += 1;
    if (j < length) {
      snap({
        marks: ["for"],
        kind: "Scan",
        note: `\`j\` moves to \`${j}\`.`,
        active: ["j"],
        focus: j,
        wrote: [],
      });
    }
  }

  if (language === "java") {
    snap({
      marks: ["for"],
      kind: "Scan",
      note: `\`j\` is \`${j}\`, so the scan stops.`,
      active: ["j"],
      focus: null,
      wrote: [],
    });
  }

  result = length + 1;
  snap({
    marks: ["ret-full"],
    kind: "Done",
    note: `Every integer from \`1\` to \`${length}\` is present. Return \`${result}\`.`,
    active: [],
    focus: null,
    wrote: [],
  });
  return frames;
}

function colorize(text: string, language: Language): ReactNode {
  const commentAt = text.indexOf(language === "python" ? "#" : "//");
  const code = commentAt >= 0 ? text.slice(0, commentAt) : text;
  const comment = commentAt >= 0 ? text.slice(commentAt) : "";
  const keywords =
    language === "python" ? /\b(def|for|while|in|if|else|and|return)\b/g : /\b(public|int|for|while|if|else|return)\b/g;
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
  return language === "python" ? note.replaceAll("`correctIndex`", "`correct_index`") : note;
}

export default function FindMissingPositivePlaceVisualizer() {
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
  const frames = useMemo(() => buildFrames(nums, language), [nums, language]);
  const frame = frames[Math.min(index, frames.length - 1)];
  const done = index >= frames.length - 1;
  const code = CODE[language];
  const activeLines = frame.marks.map((mark) => LINE[language][mark]);
  const answered = frame.kind === "Done";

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

  function onLanguage(next: Language) {
    if (next === language) return;
    setPlaying(false);
    setIndex(0);
    setLanguage(next);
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
  const correctName = language === "python" ? "correct_index" : "correctIndex";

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
          <LanguageMenu language={language} onChange={onLanguage} />
        </div>
      </div>

      <div
        ref={splitRef}
        style={{ "--fmp-place-split": `${split}%` } as CSSProperties}
        className="flex min-h-0 flex-col min-[720px]:flex-row"
      >
        <div
          ref={scrollerRef}
          className="overflow-auto bg-neutral-50 min-[720px]:w-[var(--fmp-place-split)] min-[720px]:shrink-0"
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
                <GutterRow label="nums">
                  <InputArray values={frame.slots} focus={frame.focus} wrote={frame.wrote} />
                </GutterRow>
              </div>
              <div className="py-2.5">
                <GutterRow label="variables">
                  <div className="grid grid-cols-2 gap-1.5">
                    <VarCell name="n" value={frame.n} active={frame.active.includes("n")} answer={false} />
                    <VarCell name="i" value={frame.i} active={frame.active.includes("i")} answer={false} />
                    <VarCell name={correctName} value={frame.correctIndex} active={frame.active.includes("correctIndex")} answer={false} />
                    {language === "java" ? <VarCell name="temp" value={frame.temp} active={frame.active.includes("temp")} answer={false} /> : null}
                    <VarCell name="j" value={frame.j} active={frame.active.includes("j")} answer={false} />
                    <div className="col-span-2">
                      <VarCell name="return" value={frame.result} active={false} answer={answered} />
                    </div>
                  </div>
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

function InputArray({ values, focus, wrote }: { values: number[]; focus: number | null; wrote: number[] }) {
  return (
    <div className="grid w-fit gap-x-1.5 gap-y-1" style={{ gridTemplateColumns: `repeat(${values.length}, 2.5rem)` }}>
      {values.map((_, cell) => {
        const fresh = wrote.includes(cell);
        const current = focus === cell && !fresh;
        return (
          <div key={`i-${cell}`} className="text-center font-mono text-[10px]" style={{ color: fresh ? "#4338ca" : current ? "#10b981" : "#a3a3a3" }}>
            {cell}
          </div>
        );
      })}
      {values.map((value, cell) => {
        const fresh = wrote.includes(cell);
        const current = focus === cell && !fresh;
        return (
          <div
            key={`c-${cell}`}
            className="flex h-9 items-center justify-center rounded-md border font-mono text-[13px] font-bold"
            style={{
              color: current ? "#047857" : fresh ? "#4338ca" : "#171717",
              background: current ? "#ecfdf5" : fresh ? "#eef2ff" : "#ffffff",
              borderColor: current ? "#10b981" : fresh ? "#c7d2fe" : "#e5e7eb",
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
  return parts.map((part, partIndex) =>
    partIndex % 2 === 1 ? (
      <code key={partIndex} className="rounded-[4px] bg-neutral-100 px-1 py-[1px] font-mono text-[11.5px] font-medium text-neutral-800">
        {part}
      </code>
    ) : (
      <span key={partIndex}>{part}</span>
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
      <span className="shrink truncate font-mono text-[10px] font-medium" style={{ color: answer ? "#c2410c" : active ? "#047857" : "#737373" }}>
        {name}
      </span>
      <span className="shrink-0 text-[14px] font-bold leading-none tabular-nums" style={{ color }}>
        {known ? value : "—"}
      </span>
    </div>
  );
}
