import Link from 'next/link';
import Image from 'next/image';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { highlight } from 'sugar-high';
import hljs from 'highlight.js';
import javascript from 'highlight.js/lib/languages/javascript';
import React from 'react';
import remarkGfm from "remark-gfm";
import { Info, ListOrdered } from 'lucide-react';
import RemoveElementVisualizer from './remove-element-visualizer';
import TwoPointerVisualizer from './two-pointer-visualizer';
import MajorityElementFrequencyMapVisualizer from './majority-element-frequency-map';
import MajorityElementSortingVisualizer from './majority-element-sorting';
import FindDuplicateFloydVisualizer from './find-duplicate-floyd-visualizer';
import DetectCycleVisitedSetVisualizer from './detect-cycle-visited-set-visualizer';
import StripCollisionVisualizer from './strip-collision-visualizer';
import DetectCycleFloydVisualizer from './detect-cycle-floyd-visualizer';
import Phase1KStepsVisualizer from './phase1-k-steps-visualizer';
import RemoveDuplicatesSortedVisualizer from './remove-duplicates-sorted-visualizer';
import BestTimeStockGreedyVisualizer from './best-time-stock-greedy-visualizer';
import TwoSumHashMapVisualizer from './two-sum-hashmap-visualizer';
import TwoSumBruteForceVisualizer from './two-sum-brute-force-visualizer';
import GroupAnagramsFrequencyMapVisualizer from './group-anagrams-frequency-map-visualizer';
import HashMapConceptVisualizer from './hashmap-concept-visualizer';
import HashMapChainingVisualizer from './hashmap-chaining-visualizer';
import HashMapOpenAddressingVisualizer from './hashmap-open-addressing-visualizer';
import RotateArrayBruteForceVisualizer from './rotate-array-bruteforce-visualizer';
import RotateArrayModuloVisualizer from './rotate-array-modulo-visualizer';
import RotateArrayReverseVisualizer from './rotate-array-reverse-visualizer';
import BrowserHistoryVisualizer from './browser-history-visualizer';
import { MinimumSizeSubarrayNestedVisualizer } from './minimum-size-subarray-nested-visualizer';
import MinimumSizeSubarraySlidingWindowVisualizer from './minimum-size-subarray-sliding-window-visualizer';
import { MaximumSubarrayNestedVisualizer } from './maximum-subarray-nested-visualizer';
import MaximumSubarrayKadaneVisualizer from './maximum-subarray-kadane-visualizer';
import NextPermutationGreedyVisualizer from './next-permutation-greedy-visualizer';
import LongestConsecutiveSortingVisualizer from './longest-consecutive-sorting-visualizer';
import LongestConsecutiveSetVisualizer from './longest-consecutive-set-visualizer';
import LongestConsecutiveOptimizedVisualizer from './longest-consecutive-optimized-visualizer';
import SubarraySumNestedVisualizer from './subarray-sum-nested-visualizer';
import SubarraySumPrefixSumVisualizer from './subarray-sum-prefix-sum-visualizer';
import ContinuousSubarraySumBruteVisualizer from './continuous-subarray-sum-brute-visualizer';
import ContinuousSubarraySumPrefixVisualizer from './continuous-subarray-sum-prefix-visualizer';
import ContiguousArrayBruteVisualizer from './contiguous-array-brute-visualizer';
import ContiguousArrayPrefixVisualizer from './contiguous-array-prefix-visualizer';
import SearchInRotatedSortedArrayVisualizer from './search-in-rotated-sorted-array-visualizer';
import KokoEatingBananasLinearVisualizer from './koko-eating-bananas-linear-visualizer';
import KokoEatingBananasBinaryVisualizer from './koko-eating-bananas-binary-visualizer';
import NearestDispatchVisualizer from './nearest-dispatch-visualizer';
import IdleDispatchVisualizer from './idle-dispatch-visualizer';
import DirectionAwareVisualizer from './direction-aware-visualizer';
import PriorityDispatchVisualizer from './priority-dispatch-visualizer';
import FCFSMovementVisualizer from './fcfs-movement-visualizer';
import ScanMovementVisualizer from './scan-movement-visualizer';
import CombinationSumRecursionVisualizer from './combination-sum-recursion-visualizer';
import CombinationSumNaryVisualizer from './combination-sum-nary-visualizer';
import LRUCacheVisualizer from './lru-cache-visualizer';
import { RemoveDuplicatesSortedListVisualizer } from './remove-duplicates-sorted-list-visualizer';
import {
  LRUHashMapVisualizer,
  LRUSinglyLinkedListVisualizer,
  LRUHashMapSinglyLinkedListVisualizer,
  LRUDoublyLinkedListVisualizer,
} from './lru-key-observations-visualizer';
import TicTacToeVisualizer from './tic-tac-toe-visualizer';
import MergeIntervalsVisualizer from './merge-intervals-visualizer';
import { LongestSubstringApproach1Visualizer } from './longest-substring-approach1-visualizer';
import { LongestSemiRepetitiveNestedVisualizer } from './longest-semi-repetitive-nested-visualizer';
import { LongestSemiRepetitiveSlidingWindowVisualizer } from './longest-semi-repetitive-sliding-window-visualizer';
import { LongestSubstringApproach2Visualizer } from './longest-substring-approach2-visualizer';
import { LatencyVisualizer } from './latency-visualizer';
import { WordTokenizationVisualizer } from './word-tokenization-visualizer';
import { CharacterTokenizationVisualizer } from './character-tokenization-visualizer';
import { SubwordTokenizationVisualizer } from './subword-tokenization-visualizer';
import { VendingMachineVisualizer } from './vending-machine-visualizer';
import HouseRobberVisualizer from './house-robber-visualizer';
import HouseRobberMemoVisualizer from './house-robber-memo-visualizer';
import HouseRobberTabVisualizer from './house-robber-tab-visualizer';
import HouseRobberTwoVarVisualizer from './house-robber-two-var-visualizer';
import NumberOfIslandsDFSVisualizer from './number-of-islands-dfs-visualizer';
import NumberOfIslandsBFSVisualizer from './number-of-islands-bfs-visualizer';
import SameTreeVisualizer from './same-tree-visualizer';
import SameTreeBFSVisualizer from './same-tree-bfs-visualizer';
import MinSwapsBruteForceVisualizer from './min-swaps-brute-force-visualizer';
import MinSwapsSlidingWindowIntuitionVisualizer from './min-swaps-sliding-window-intuition';
import MinSwapsSlidingWindowVisualizer from './min-swaps-sliding-window-visualizer';
import MissingNumberNestedVisualizer from './missing-number-nested-visualizer';
import BatchVsRealityVisualizer from './batch-vs-reality-visualizer';
import StreamProcessingVisualizer from './stream-processing-visualizer';
import ConsistentHashingVisualizer from './consistent-hashing-visualizer';
import CycleDetectionDFSVisualizer from './cycle-detection-dfs-visualizer';
import DijkstraVisualizer from './dijkstra-visualizer';
import DelhiShortestPathVisualizer, { BellmanFordMapVisualizer } from './delhi-shortest-path-visualizer';
import ElectricityMstVisualizer from './electricity-mst-visualizer';
import ComponentSetsFigure from './component-sets-figure';
import ComponentRepresentativesFigure from './component-representatives-figure';
import ParentArrayFigure from './parent-array-figure';
import FindOperationVisualizer from './find-operation-visualizer';
import UnionRootsFigure from './union-roots-figure';
import UnionOperationVisualizer from './union-operation-visualizer';
import PathCompressionFigure from './path-compression-figure';
import UnionBySizeFigure from './union-by-size-figure';
import DsuImplementationVisualizer from './dsu-implementation-visualizer';
import FindMissingPositiveVisualizer from './find-missing-positive-visualizer';
import FindMissingPositivePlaceVisualizer from './find-missing-positive-place-visualizer';
import PacificAtlanticWaterFlow from './pacific-atlantic-water-flow';
import PacificAtlanticTraversal from './pacific-atlantic-traversal';
import PacificAtlanticReverseTraversal from './pacific-atlantic-reverse-traversal';
import PacificAtlanticWaterFlowCodeVisualizer from './pacific-atlantic-water-flow-code-visualizer';
import KruskalCodeVisualizer from './kruskal-code-visualizer';
import PrimCodeVisualizer from './prim-code-visualizer';
import KruskalCycleCheckFigure from './kruskal-cycle-check-figure';
import { SpfaMapVisualizer } from './spfa-map-visualizer';
import { DijkstraMapVisualizer } from './dijkstra-map-visualizer';
import ShortestPathSubpathVisualizer, { ShortestPathSubstructureVisualizer } from './shortest-path-subpath-visualizer';
import DisappearingNodesVisualizer from './disappearing-nodes-visualizer';
import DisappearingNodesSpfaVisualizer from './disappearing-nodes-spfa-visualizer';
import EdgeListScanVisualizer from './edge-list-scan-visualizer';
import DijkstraCodeVisualizer from './dijkstra-code-visualizer';
import TopologicalSortBFSVisualizer from './topological-sort-bfs-visualizer';
import { KahnsAlgorithmVisualizer } from './kahns-algorithm-visualizer';
import { DfsTopologicalSortVisualizer } from './dfs-topological-sort-visualizer';
import StockOrderWorkflowVisualizer from './stock-order-workflow-visualizer';
import ScheduleJobSequenceVisualizer from './schedule-job-sequence-visualizer';
import AtmSystemVisualizer from './atm-system-visualizer';
import VideoPlaybackPipelineVisualizer from './video-playback-pipeline-visualizer';
import HttpRangeRequestVisualizer from './http-range-request-visualizer';
import ContainerMostWaterBruteVisualizer from './container-most-water-brute-visualizer';
import LoggingSequenceVisualizer from './logging-sequence-visualizer';
import MinimumWindowSubstringBruteVisualizer from './minimum-window-substring-brute-visualizer';
import MinimumWindowSubstringSlidingWindowVisualizer from './minimum-window-substring-sliding-window-visualizer';
import LongestRepeatingCharacterReplacementBruteVisualizer from './longest-repeating-character-replacement-brute-visualizer';
import LongestRepeatingCharacterReplacementSlidingWindowVisualizer from './longest-repeating-character-replacement-sliding-window-visualizer';
import PermutationInStringBruteVisualizer from './permutation-in-string-brute-visualizer';
import PermutationInStringSlidingWindowVisualizer from './permutation-in-string-sliding-window-visualizer';
import { Mermaid } from './mermaid';
import { FitTable } from './fit-table';
import { CopyCodeButton } from './copy-code-button';
import { CodeOutput } from './code-output';
import { CodeSamples } from './code-samples';
import { remarkHeadingIds, slugify } from '@/app/blog/toc';

hljs.registerLanguage('javascript', javascript);

interface TableData {
  headers: React.ReactNode[];
  rows: React.ReactNode[][];
}

/*
MDX tables will pass data like:
{
  headers: ['Name', 'Role'],
  rows: [
    ['Alice', 'Engineer'],
    ['Bob', 'Designer']
  ]
}
*/

/**
 * Renders a semantic HTML table from the given data.
 *
 * @remarks
 * - The component expects a `TableData`-shaped object (commonly `{ headers: string[]; rows: string[][] }`).
 * - Headers are rendered inside <thead> and each row inside <tbody>.
 * - Array indices are used as React keys for headers, rows, and cells; consider providing stable keys if available.
 *
 * @param props.data - The table data containing an array of headers and an array of row arrays.
 * @returns A JSX element representing a table with a header row and body rows.
 *
 * @example
 * <Table data={{ headers: ['Name', 'Age'], rows: [['Alice', '30'], ['Bob', '25']] }} />
 */
function Table({ data }: { data: TableData }) {

  const headers = data.headers.map((header, index) => (
    <th key={index} className='px-4 py-3 font-semibold border-b border-gray-200'>{header}</th>
  ));

  const rows = data.rows.map((row, index) => (
    <tr key={index} className='hover:bg-gray-50 transition-colors'>
      {row.map((cell, cellIndex) => (
        <td key={cellIndex} className='px-4 py-3 text-gray-600'>{cell}</td>
      ))}
    </tr>
  ));

  return (
    <table className='my-8 mx-auto w-full border border-gray-200 rounded-lg overflow-hidden text-sm'>
      <thead className='px-4 py-3 font-semibold border-b border-gray-200'>
        <tr className='text-left text-gray-700'>{headers}</tr>
      </thead>
      <tbody className='divide-y divide-gray-100'>{rows}</tbody>
    </table>
  );

}

type CustomLinkProps = 
  React.ComponentProps<typeof Link> & 
  React.AnchorHTMLAttributes<HTMLAnchorElement>;

function CustomLink(props: CustomLinkProps) {
  const href = String(props.href);

  if (href.startsWith('/')) {
    return (
      <Link href={href} {...(props as any)}>{props.children}</Link>
    );
  }

  if (href.startsWith('#')) {
    return <a {...props} />;
  }

  return <a target="_blank" rel="noopener noreferrer" {...props} />;
}

function RoundedImage(props: React.ComponentProps<typeof Image>) {
  return <Image className="rounded-lg" {...props} />;
}

/**
 * Blue callout for additional facts, notes, and asides.
 *
 * Usage in MDX:
 *
 * ```mdx
 * <Note>
 * For a **30 FPS** video, `30` frames are captured every second...
 * </Note>
 *
 * <Note title="Heads up">Optional title override.</Note>
 * ```
 */
function Note({
  children,
  title = 'Note',
}: {
  children?: React.ReactNode;
  title?: string;
}) {
  return (
    <div className="my-6 rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3 [&_p]:my-0 [&_p]:text-blue-900 [&_p]:text-sm [&_p]:leading-relaxed [&_code]:bg-blue-100/70 [&_code]:text-blue-900">
      <div className="flex items-center gap-1.5 mb-1.5">
        <Info size={14} className="text-blue-500 shrink-0" />
        <span className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
          {title}
        </span>
      </div>
      <div className="text-sm leading-relaxed text-blue-900">
        {children}
      </div>
    </div>
  );
}

/**
 * Structured container for algorithm steps / procedures.
 *
 * Sits under an existing `#### Algorithm` heading (no internal title by
 * default) and gives the enclosed ordered/unordered lists a distinct
 * "procedure block" look with a slate background and an indigo accent bar.
 */
function Algorithm({
  children,
  title,
}: {
  children?: React.ReactNode;
  title?: string;
}) {
  return (
    <div
      className={
        'my-5 rounded-lg border border-slate-200 border-l-4 border-l-indigo-400 bg-slate-50/70 pl-5 pr-4 py-3 ' +
        '[&_ol]:my-0 [&_ol]:pl-5 [&_ol]:list-decimal ' +
        '[&_ol>li]:my-1.5 [&_ol>li]:text-slate-800 [&_ol>li]:leading-relaxed ' +
        '[&_ul]:my-1 [&_ul]:pl-5 [&_ul]:list-disc ' +
        '[&_ul>li]:my-1 [&_ul>li]:text-slate-700 [&_ul>li]:leading-relaxed ' +
        '[&_p]:my-1 [&_p]:text-slate-800 [&_p]:leading-relaxed ' +
        '[&_li>p]:my-0 ' +
        '[&_code]:bg-white [&_code]:border [&_code]:border-slate-200 [&_code]:text-slate-800'
      }
    >
      {title && (
        <div className="flex items-center gap-1.5 mb-2 -ml-1">
          <ListOrdered size={14} className="text-indigo-500 shrink-0" />
          <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
            {title}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

/**
 * Renders a highlighted inline code element.
 *
 * Converts the provided children to a string, passes it to a `highlight` function to produce
 * HTML, and injects that HTML into a <code> element via `dangerouslySetInnerHTML`.
 *
 * @remarks
 * - `children` is coerced to a string; if absent, an empty string is used.
 * - Additional props are spread onto the rendered <code> element and may include any standard
 *   HTML attributes (e.g., `className`, `title`, `aria-*`, `data-*`).
 * - Because this component uses `dangerouslySetInnerHTML`, ensure that the output of `highlight`
 *   is trusted or properly sanitized to avoid XSS vulnerabilities.
 *
 * @param children - The code content to highlight. May be any React node; it will be converted to string.
 * @param props - Extra HTML attributes forwarded to the <code> element.
 *
 * @returns A React element: a <code> node containing the highlighted HTML.
 *
 * @example
 * <Code className="inline-code">const x = 42;</Code>
 */
function codeText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(codeText).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return codeText(node.props.children);
  }
  return '';
}

function isMermaidCode(
  node: React.ReactNode
): node is React.ReactElement<{ className?: string; children?: React.ReactNode }> {
  if (!React.isValidElement<{ className?: string; children?: React.ReactNode }>(node)) {
    return false;
  }
  return (node.props.className ?? '').includes('language-mermaid');
}

function Pre({ children, ...props }: React.HTMLAttributes<HTMLPreElement>) {
  const child = React.Children.toArray(children)[0];
  if (isMermaidCode(child)) {
    return <Mermaid chart={codeText(child.props.children)} />;
  }
  const source = codeText(children).replace(/\n$/, '');
  return (
    <div className="relative">
      <CopyCodeButton text={source} />
      <pre {...props}>{children}</pre>
    </div>
  );
}

export function Code({ children, ...props }: { children?: React.ReactNode } & React.HTMLAttributes<HTMLElement>) {
  const childStr = String(children ?? '');
  let codeHTML = highlight(childStr);
  return <code dangerouslySetInnerHTML={{ __html: codeHTML }} {...props} />;
}

function createHeading(level: number) {
  const Heading: React.FC<{ children?: React.ReactNode; id?: string }> = ({ children, id }) => {
    const slug = id || slugify(codeText(children)) || 'section';
    return React.createElement(
      `h${level}`,
      { id: slug, className: 'relative scroll-mt-24' },
      React.createElement('a', {
        href: `#${slug}`,
        key: `link-${slug}`,
        className: 'anchor',
      }),
      children
    );
  };

  Heading.displayName = `Heading${level}`;

  return Heading;
}

let components = {
  h1: createHeading(1),
  h2: createHeading(2),
  h3: createHeading(3),
  h4: createHeading(4),
  h5: createHeading(5),
  h6: createHeading(6),
  RemoveElementVisualizer: RemoveElementVisualizer,
  TwoPointerVisualizer: TwoPointerVisualizer,
  MajorityElementFrequencyMapVisualizer: MajorityElementFrequencyMapVisualizer,
  MajorityElementSortingVisualizer: MajorityElementSortingVisualizer,
  FindDuplicateFloydVisualizer: FindDuplicateFloydVisualizer,
  DetectCycleVisitedSetVisualizer: DetectCycleVisitedSetVisualizer,
  StripCollisionVisualizer: StripCollisionVisualizer,
  DetectCycleFloydVisualizer: DetectCycleFloydVisualizer,
  Phase1KStepsVisualizer: Phase1KStepsVisualizer,
  RemoveDuplicatesSortedVisualizer: RemoveDuplicatesSortedVisualizer,
  BestTimeStockGreedyVisualizer: BestTimeStockGreedyVisualizer,
  TwoSumHashMapVisualizer: TwoSumHashMapVisualizer,
  TwoSumBruteForceVisualizer: TwoSumBruteForceVisualizer,
  GroupAnagramsFrequencyMapVisualizer: GroupAnagramsFrequencyMapVisualizer,
  HashMapConceptVisualizer: HashMapConceptVisualizer,
  HashMapChainingVisualizer: HashMapChainingVisualizer,
  HashMapOpenAddressingVisualizer: HashMapOpenAddressingVisualizer,
  RotateArrayBruteForceVisualizer: RotateArrayBruteForceVisualizer,
  RotateArrayModuloVisualizer: RotateArrayModuloVisualizer,
  RotateArrayReverseVisualizer: RotateArrayReverseVisualizer,
  BrowserHistoryVisualizer: BrowserHistoryVisualizer,
  MinimumSizeSubarrayNestedVisualizer: MinimumSizeSubarrayNestedVisualizer,
  MinimumSizeSubarraySlidingWindowVisualizer: MinimumSizeSubarraySlidingWindowVisualizer,
  MaximumSubarrayNestedVisualizer: MaximumSubarrayNestedVisualizer,
  MaximumSubarrayKadaneVisualizer: MaximumSubarrayKadaneVisualizer,
  NextPermutationGreedyVisualizer: NextPermutationGreedyVisualizer,
  LongestConsecutiveSortingVisualizer: LongestConsecutiveSortingVisualizer,
  LongestConsecutiveSetVisualizer: LongestConsecutiveSetVisualizer,
  LongestConsecutiveOptimizedVisualizer: LongestConsecutiveOptimizedVisualizer,
  SubarraySumNestedVisualizer: SubarraySumNestedVisualizer,
  SubarraySumPrefixSumVisualizer: SubarraySumPrefixSumVisualizer,
  ContinuousSubarraySumBruteVisualizer: ContinuousSubarraySumBruteVisualizer,
  ContinuousSubarraySumPrefixVisualizer: ContinuousSubarraySumPrefixVisualizer,
  ContiguousArrayBruteVisualizer: ContiguousArrayBruteVisualizer,
  ContiguousArrayPrefixVisualizer: ContiguousArrayPrefixVisualizer,
  SearchInRotatedSortedArrayVisualizer: SearchInRotatedSortedArrayVisualizer,
  KokoEatingBananasLinearVisualizer: KokoEatingBananasLinearVisualizer,
  KokoEatingBananasBinaryVisualizer: KokoEatingBananasBinaryVisualizer,
  NearestDispatchVisualizer: NearestDispatchVisualizer,
  IdleDispatchVisualizer: IdleDispatchVisualizer,
  DirectionAwareVisualizer: DirectionAwareVisualizer,
  PriorityDispatchVisualizer: PriorityDispatchVisualizer,
  CombinationSumRecursionVisualizer: CombinationSumRecursionVisualizer,
  CombinationSumNaryVisualizer: CombinationSumNaryVisualizer,
  LRUCacheVisualizer: LRUCacheVisualizer,
  LRUHashMapVisualizer: LRUHashMapVisualizer,
  LRUSinglyLinkedListVisualizer: LRUSinglyLinkedListVisualizer,
  LRUHashMapSinglyLinkedListVisualizer: LRUHashMapSinglyLinkedListVisualizer,
  LRUDoublyLinkedListVisualizer: LRUDoublyLinkedListVisualizer,
  FCFSMovementVisualizer: FCFSMovementVisualizer,
  ScanMovementVisualizer: ScanMovementVisualizer,
  TicTacToeVisualizer: TicTacToeVisualizer,
  MergeIntervalsVisualizer: MergeIntervalsVisualizer,
  LongestSubstringApproach1Visualizer: LongestSubstringApproach1Visualizer,
  LongestSemiRepetitiveNestedVisualizer: LongestSemiRepetitiveNestedVisualizer,
  LongestSemiRepetitiveSlidingWindowVisualizer: LongestSemiRepetitiveSlidingWindowVisualizer,
  LongestSubstringApproach2Visualizer: LongestSubstringApproach2Visualizer,
  LatencyVisualizer: LatencyVisualizer,
  WordTokenizationVisualizer: WordTokenizationVisualizer,
  CharacterTokenizationVisualizer: CharacterTokenizationVisualizer,
  SubwordTokenizationVisualizer: SubwordTokenizationVisualizer,
  VendingMachineVisualizer: VendingMachineVisualizer,
  RemoveDuplicatesSortedListVisualizer: RemoveDuplicatesSortedListVisualizer,
  HouseRobberVisualizer: HouseRobberVisualizer,
  HouseRobberMemoVisualizer: HouseRobberMemoVisualizer,
  HouseRobberTabVisualizer: HouseRobberTabVisualizer,
  HouseRobberTwoVarVisualizer: HouseRobberTwoVarVisualizer,
  NumberOfIslandsDFSVisualizer: NumberOfIslandsDFSVisualizer,
  NumberOfIslandsBFSVisualizer: NumberOfIslandsBFSVisualizer,
  SameTreeVisualizer: SameTreeVisualizer,
  SameTreeBFSVisualizer: SameTreeBFSVisualizer,
  MinSwapsBruteForceVisualizer: MinSwapsBruteForceVisualizer,
  MinSwapsSlidingWindowIntuitionVisualizer: MinSwapsSlidingWindowIntuitionVisualizer,
  MinSwapsSlidingWindowVisualizer: MinSwapsSlidingWindowVisualizer,
  MissingNumberNestedVisualizer: MissingNumberNestedVisualizer,
  BatchVsRealityVisualizer: BatchVsRealityVisualizer,
  StreamProcessingVisualizer: StreamProcessingVisualizer,
  ConsistentHashingVisualizer: ConsistentHashingVisualizer,
  CycleDetectionDFSVisualizer: CycleDetectionDFSVisualizer,
  DijkstraVisualizer: DijkstraVisualizer,
  DelhiShortestPathVisualizer: DelhiShortestPathVisualizer,
  BellmanFordMapVisualizer: BellmanFordMapVisualizer,
  ElectricityMstVisualizer: ElectricityMstVisualizer,
  ComponentSetsFigure: ComponentSetsFigure,
  ComponentRepresentativesFigure: ComponentRepresentativesFigure,
  ParentArrayFigure: ParentArrayFigure,
  FindOperationVisualizer: FindOperationVisualizer,
  UnionRootsFigure: UnionRootsFigure,
  UnionOperationVisualizer: UnionOperationVisualizer,
  PathCompressionFigure: PathCompressionFigure,
  UnionBySizeFigure: UnionBySizeFigure,
  DsuImplementationVisualizer: DsuImplementationVisualizer,
  FindMissingPositiveVisualizer: FindMissingPositiveVisualizer,
  FindMissingPositivePlaceVisualizer: FindMissingPositivePlaceVisualizer,
  PacificAtlanticWaterFlow: PacificAtlanticWaterFlow,
  PacificAtlanticTraversal: PacificAtlanticTraversal,
  PacificAtlanticReverseTraversal: PacificAtlanticReverseTraversal,
  PacificAtlanticWaterFlowCodeVisualizer: PacificAtlanticWaterFlowCodeVisualizer,
  KruskalCodeVisualizer: KruskalCodeVisualizer,
  PrimCodeVisualizer: PrimCodeVisualizer,
  KruskalCycleCheckFigure: KruskalCycleCheckFigure,
  SpfaMapVisualizer: SpfaMapVisualizer,
  DijkstraMapVisualizer: DijkstraMapVisualizer,
  ShortestPathSubpathVisualizer: ShortestPathSubpathVisualizer,
  ShortestPathSubstructureVisualizer: ShortestPathSubstructureVisualizer,
  DisappearingNodesVisualizer: DisappearingNodesVisualizer,
  DisappearingNodesSpfaVisualizer: DisappearingNodesSpfaVisualizer,
  EdgeListScanVisualizer: EdgeListScanVisualizer,
  DijkstraCodeVisualizer: DijkstraCodeVisualizer,
  TopologicalSortBFSVisualizer: TopologicalSortBFSVisualizer,
  KahnsAlgorithmVisualizer: KahnsAlgorithmVisualizer,
  DfsTopologicalSortVisualizer: DfsTopologicalSortVisualizer,
  StockOrderWorkflowVisualizer: StockOrderWorkflowVisualizer,
  ScheduleJobSequenceVisualizer: ScheduleJobSequenceVisualizer,
  AtmSystemVisualizer: AtmSystemVisualizer,
  VideoPlaybackPipelineVisualizer: VideoPlaybackPipelineVisualizer,
  HttpRangeRequestVisualizer: HttpRangeRequestVisualizer,
  ContainerMostWaterBruteVisualizer: ContainerMostWaterBruteVisualizer,
  LoggingSequenceVisualizer: LoggingSequenceVisualizer,
  MinimumWindowSubstringBruteVisualizer: MinimumWindowSubstringBruteVisualizer,
  MinimumWindowSubstringSlidingWindowVisualizer: MinimumWindowSubstringSlidingWindowVisualizer,
  LongestRepeatingCharacterReplacementBruteVisualizer: LongestRepeatingCharacterReplacementBruteVisualizer,
  LongestRepeatingCharacterReplacementSlidingWindowVisualizer: LongestRepeatingCharacterReplacementSlidingWindowVisualizer,
  PermutationInStringBruteVisualizer: PermutationInStringBruteVisualizer,
  PermutationInStringSlidingWindowVisualizer: PermutationInStringSlidingWindowVisualizer,
  Image: RoundedImage,
  Note,
  Algorithm,
  CodeOutput,
  CodeSamples,
  Mermaid,
  a: CustomLink,
  pre: Pre,
  code: Code,
  Table,
  FitTable,
  table: (props: React.TableHTMLAttributes<HTMLTableElement>) => (
    <table
      className="my-8 mx-auto w-full border border-collapse border-gray-200 rounded-lg overflow-hidden text-sm"
      {...props}
    />
  ),
  thead: (props: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <thead className="bg-neutral-50 dark:bg-neutral-900/40" {...props} />
  ),
  tbody: (props: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <tbody className='divide-y divide-gray-100' {...props} />
  ),
  tr: (props: React.HTMLAttributes<HTMLTableRowElement>) => (
    <tr className="hover:bg-gray-50 transition-colors" {...props} />
  ),
  th: (props: React.ThHTMLAttributes<HTMLTableCellElement>) => (
    <th
      className="px-4 py-3 font-semibold border-b border-gray-200 text-neutral-900 dark:text-neutral-100"
      {...props}
    />
  ),
  td: (props: React.TdHTMLAttributes<HTMLTableCellElement>) => (
    <td
      className="px-3 py-2 align-top text-neutral-700 dark:text-neutral-300"
      {...props}
    />
  ),
};

export function CustomMDX(props: React.ComponentProps<typeof MDXRemote>) {
  return (
    <MDXRemote
      {...props}
      options={{
        mdxOptions: {
          remarkPlugins: [remarkGfm, remarkHeadingIds],
        },
      }}
      components={{ ...components, ...(props.components || {}) }}
    />
  );
}