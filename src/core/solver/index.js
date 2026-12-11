// Solves a cube from any position stage by stage: the beginner method on the
// 2×2 and 3×3, the reduction method on the 4×4 and 5×5.

import { cloneCube, isSolved } from '../cube';
import { simplifyMoves } from '../notation';
import { STAGE_ORDER, STAGE_SOLVERS, stageOf as stageOf3 } from './stages';
import { SMALL_STAGE_ORDER, SMALL_STAGE_SOLVERS, stageOfSmall } from './small';
import { REDUCTION_STAGE_ORDER, solveBigStage, stageOfBig } from './reduction';

export { STAGE_ORDER, ALGORITHMS } from './stages';
export { SMALL_ALGORITHMS } from './small';
export { PARITY_ALGORITHMS } from './reduction';

/** Stage names in solving order for a cube of size n. */
export const STAGE_ORDERS = {
  2: SMALL_STAGE_ORDER,
  3: STAGE_ORDER,
  4: REDUCTION_STAGE_ORDER[4],
  5: REDUCTION_STAGE_ORDER[5],
};

const METHODS = {
  2: { stageOf: stageOfSmall, run: (cube, stage) => SMALL_STAGE_SOLVERS[stage](cube) },
  3: { stageOf: stageOf3, run: (cube, stage) => STAGE_SOLVERS[stage](cube) },
  4: { stageOf: stageOfBig, run: solveBigStage },
  5: { stageOf: stageOfBig, run: solveBigStage },
};

function methodFor(n) {
  const method = METHODS[n];
  if (!method) throw new Error(`The solver supports the 2×2 to 5×5 only, not ${n}×${n}`);
  return method;
}

/** The stage a cube is in (the one `solve` would run next), or 'solved'. */
export function stageOf(cube) {
  return methodFor(cube.n).stageOf(cube);
}

/** Returns [{ stage, moves }] that take `cube` to solved. Does not modify `cube`. */
export function solve(cube) {
  const method = methodFor(cube.n);
  const work = cloneCube(cube);
  const stages = [];
  for (let guard = 0; guard < 20; guard++) {
    const stage = method.stageOf(work);
    if (stage === 'solved') return stages;
    const moves = method.run(work, stage);
    const next = method.stageOf(work);
    if (next === stage) throw new Error(`Solver stuck at stage ${stage}`);
    const simplified = simplifyMoves(moves);
    if (simplified.length) stages.push({ stage, moves: simplified });
  }
  if (!isSolved(work)) throw new Error('Solver did not finish');
  return stages;
}
