// What the tutorial shows for each stage: the algorithms it uses and which
// pieces to highlight on the cube.

import { ALGORITHMS, STAGE_ORDER } from '../core/solver';
import { getCubies, kindOf, stickersOf } from '../core/solver/pieces';

const withColor = (kind, test) => (cube) =>
  getCubies(cube.n)
    .filter((c) => kindOf(c) === kind && test(stickersOf(cube, c).map((s) => s.color)))
    .map((c) => c.pos);

const hasW = (cs) => cs.includes('W');
const hasY = (cs) => cs.includes('Y');
const middle = (cs) => !hasW(cs) && !hasY(cs);

export const STEPS = {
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
  yellowCross: { algorithms: [{ moves: ALGORITHMS.yellowCross }], highlight: withColor('edge', hasY) },
  yellowEdges: { algorithms: [{ moves: ALGORITHMS.yellowEdges }], highlight: withColor('edge', hasY) },
  yellowCornersPosition: { algorithms: [{ moves: ALGORITHMS.cornersPosition }], highlight: withColor('corner', hasY) },
  yellowCornersOrient: { algorithms: [{ moves: ALGORITHMS.cornerTwist }], highlight: withColor('corner', hasY) },
};

export const stageNumber = (stage) => STAGE_ORDER.indexOf(stage) + 1;
export const STAGE_COUNT = STAGE_ORDER.length;
