// What the tutorial shows for each stage: the algorithms it uses, which pieces
// to highlight, and the order of the stages for each cube size.

import { ALGORITHMS } from '../core/solver';
import { getCubies, kindOf, stickersOf } from '../core/solver/pieces';

const withColor = (kind, test) => (cube) =>
  getCubies(cube.n)
    .filter((c) => kindOf(c) === kind && test(stickersOf(cube, c).map((s) => s.color)))
    .map((c) => c.pos);

const any = () => true;
const hasW = (cs) => cs.includes('W');
const hasY = (cs) => cs.includes('Y');
const middle = (cs) => !hasW(cs) && !hasY(cs);

export const STEPS = {
  centers: { algorithms: [], highlight: withColor('center', any) },
  edgePairing: { algorithms: [], highlight: withColor('edge', any) },
  orient: { algorithms: [], highlight: null },
  cross: { algorithms: [], highlight: withColor('edge', hasW) },
  firstLayer: { algorithms: [{ moves: ALGORITHMS.cornerInsert }], highlight: withColor('corner', hasW) },
  flip: { algorithms: [{ moves: 'x2' }], highlight: null },
  secondLayer: {
    algorithms: [
      { label: 'stage.right', moves: ALGORITHMS.edgeRight },
      { label: 'stage.left', moves: ALGORITHMS.edgeLeft },
    ],
    highlight: withColor('edge', middle),
  },
  parityOLL: { algorithms: [], highlight: withColor('edge', hasY) },
  yellowCross: { algorithms: [{ moves: ALGORITHMS.yellowCross }], highlight: withColor('edge', hasY) },
  parityPLL: { algorithms: [], highlight: withColor('edge', hasY) },
  yellowEdges: { algorithms: [{ moves: ALGORITHMS.yellowEdges }], highlight: withColor('edge', hasY) },
  yellowFace: { algorithms: [{ moves: ALGORITHMS.yellowEdges }], highlight: withColor('corner', hasY) },
  yellowCornersPosition: { algorithms: [{ moves: ALGORITHMS.cornersPosition }], highlight: withColor('corner', hasY) },
  yellowCornersOrient: { algorithms: [{ moves: ALGORITHMS.cornerTwist }], highlight: withColor('corner', hasY) },
};

const THREE_STAGES = [
  'orient', 'cross', 'firstLayer', 'flip', 'secondLayer',
  'yellowCross', 'yellowEdges', 'yellowCornersPosition', 'yellowCornersOrient',
];

export const STAGE_ORDERS = {
  2: ['orient', 'firstLayer', 'flip', 'yellowFace', 'yellowCornersPosition'],
  3: THREE_STAGES,
  4: ['centers', 'edgePairing', 'orient', 'cross', 'firstLayer', 'flip', 'secondLayer',
    'parityOLL', 'yellowCross', 'parityPLL', 'yellowEdges', 'yellowCornersPosition', 'yellowCornersOrient'],
  5: ['centers', 'edgePairing', ...THREE_STAGES],
};

export const stageNumber = (stage, n) => STAGE_ORDERS[n].indexOf(stage) + 1;
export const stageCount = (n) => STAGE_ORDERS[n].length;

/** Algorithms for a stage, preferring ones the solver publishes for this size. */
export function algorithmsFor(stage, n, solverAlgorithms = {}) {
  const own = solverAlgorithms[`${stage}.n${n}`] || solverAlgorithms[stage];
  if (own) return (Array.isArray(own) ? own : [own]).map((moves) => (typeof moves === 'string' ? { moves } : moves));
  return STEPS[stage]?.algorithms ?? [];
}
