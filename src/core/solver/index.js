// Solves a 3×3 from any position with the beginner method, stage by stage.

import { cloneCube, isSolved } from '../cube';
import { simplifyMoves } from '../notation';
import { STAGE_SOLVERS, stageOf } from './stages';

export { stageOf, STAGE_ORDER, ALGORITHMS } from './stages';

/** Returns [{ stage, moves }] that take `cube` to solved. Does not modify `cube`. */
export function solve(cube) {
  if (cube.n !== 3) throw new Error('The solver supports the 3×3 only');
  const work = cloneCube(cube);
  const stages = [];
  for (let guard = 0; guard < 12; guard++) {
    const stage = stageOf(work);
    if (stage === 'solved') return stages;
    const moves = STAGE_SOLVERS[stage](work);
    const next = stageOf(work);
    if (next === stage) throw new Error(`Solver stuck at stage ${stage}`);
    const simplified = simplifyMoves(moves);
    if (simplified.length) stages.push({ stage, moves: simplified });
  }
  if (!isSolved(work)) throw new Error('Solver did not finish');
  return stages;
}
