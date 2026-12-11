// Reduction method for the 4×4 and 5×5: solve the centers, pair the edges,
// then solve the cube as a 3×3. The 3×3 part runs the beginner stages on a
// virtual 3×3 read from the big cube; their moves (outer face turns and
// whole-cube rotations) keep a reduced cube reduced, so the same moves are
// applied to the big cube. The 4×4 can reach two states a 3×3 cannot (OLL and
// PLL parity); each gets its own stage right before the stage it unblocks.

import { getSlots, isSolved, keyOf, turn } from '../../cube';
import { STAGE_ORDER, STAGE_SOLVERS, stageOf as stageOf3 } from '../stages';
import { centersSolved, solveCenters } from './centers';
import { edgesPaired, solveEdges } from './edges';
import { hasOllParity, hasPllParity, solveOllParity, solvePllParity, PARITY_ALGORITHMS } from './parity';

export { PARITY_ALGORITHMS };

export const REDUCTION_STAGE_ORDER = {
  4: [
    'centers', 'edgePairing', 'orient', 'cross', 'firstLayer', 'flip', 'secondLayer',
    'parityOLL', 'yellowCross', 'parityPLL', 'yellowEdges', 'yellowCornersPosition', 'yellowCornersOrient',
  ],
  5: ['centers', 'edgePairing', ...STAGE_ORDER],
};

const mapCache = new Map();

/** For each sticker of a 3×3, the big-cube sticker that stands for it. */
function virtualMap(n) {
  if (mapCache.has(n)) return mapCache.get(n);
  const { index } = getSlots(n);
  // Middle coordinate: the real middle on odd cubes, the first inner layer on even ones.
  const mid = n % 2 === 1 ? 0 : 1;
  const scale = (c) => (c === 0 ? mid : Math.sign(c) * (n - 1));
  const map = getSlots(3).slots.map((s) => index.get(keyOf(s.pos.map(scale), s.normal)));
  mapCache.set(n, map);
  return map;
}

/** The 3×3 a reduced big cube behaves as. */
export function virtualCube(cube) {
  return { n: 3, colors: virtualMap(cube.n).map((i) => cube.colors[i]) };
}

const LATE_STAGES = new Set(['yellowEdges', 'yellowCornersPosition', 'yellowCornersOrient']);

/** The 4×4 / 5×5 stage a cube is in, or 'solved'. */
export function stageOfBig(cube) {
  if (isSolved(cube)) return 'solved';
  if (!centersSolved(cube)) return 'centers';
  if (!edgesPaired(cube)) return 'edgePairing';
  const v = virtualCube(cube);
  const stage = stageOf3(v);
  if (cube.n % 2 === 0) {
    if (stage === 'yellowCross' && hasOllParity(v)) return 'parityOLL';
    if (LATE_STAGES.has(stage) && hasPllParity(v)) return 'parityPLL';
  }
  return stage;
}

/** Runs one stage on the big cube in place; returns its moves. */
export function solveBigStage(cube, stage) {
  if (stage === 'centers') return solveCenters(cube);
  if (stage === 'edgePairing') return solveEdges(cube);
  if (stage === 'parityOLL') return solveOllParity(cube, virtualCube(cube));
  if (stage === 'parityPLL') return solvePllParity(cube);
  const v = virtualCube(cube);
  const moves = STAGE_SOLVERS[stage](v);
  for (const m of moves) turn(cube, m);
  return moves;
}
