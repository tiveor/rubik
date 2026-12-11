// Parity cases of a reduced 4×4: states its virtual 3×3 can be in that a real
// 3×3 cannot. OLL parity: a single flipped edge pair on the last layer. PLL
// parity: two last-layer edges swapped. Both algorithms are pure: they change
// nothing but the edge wings they are meant to move.

import { turn } from '../../cube';
import { parseAlgorithm } from '../../notation';
import { getCubies, kindOf, stickersOf, centerColor, samePos, UP } from '../pieces';
import { U_TURNS, run } from '../stages';

export const PARITY_ALGORITHMS = {
  // Swaps the two wings of the UF edge (flips the UF pair). Also used for the
  // last-two-edges parity of the 5×5, where it swaps the two UF wings around the midge.
  ollParity: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2",
  // Swaps the UF and UB edges.
  pllParity: "2R2 U2 2R2 Uw2 2R2 2U2",
};

const YELLOW = 'Y';

/** Yellow on top, first two layers done: an odd number of yellow-up edges on top. */
export function hasOllParity(v) {
  const up = getCubies(3).filter((c) => kindOf(c) === 'edge' && c.pos[1] > 0);
  const yellowUp = up.filter((c) =>
    stickersOf(v, c).some((s) => s.color === YELLOW && samePos(s.normal, UP))).length;
  return yellowUp % 2 === 1;
}

function permutationParity(v, kind) {
  const cubies = getCubies(3).filter((c) => kindOf(c) === kind);
  const key = (colors) => [...colors].sort().join('');
  const home = new Map(cubies.map((c, i) => [key(stickersOf(v, c).map((s) => centerColor(v, s.normal))), i]));
  const target = cubies.map((c) => home.get(key(stickersOf(v, c).map((s) => s.color))));
  const seen = new Array(cubies.length).fill(false);
  let parity = 0;
  for (let i = 0; i < cubies.length; i++) {
    if (seen[i]) continue;
    let len = 0;
    for (let j = i; !seen[j]; j = target[j]) {
      seen[j] = true;
      len++;
    }
    parity += len - 1;
  }
  return parity % 2;
}

/** Edge and corner permutations of different parity: two edges must be swapped. */
export function hasPllParity(v) {
  return permutationParity(v, 'edge') !== permutationParity(v, 'corner');
}

/** Fixes OLL parity: brings a top edge without yellow on top to UF and flips it. */
export function solveOllParity(cube, v) {
  const uf = getCubies(3).find((c) => samePos(c.pos, [0, 2, 2]));
  const setup = U_TURNS.find((t) => {
    const probe = { n: 3, colors: [...v.colors] };
    t.forEach((m) => turn(probe, m));
    return !stickersOf(probe, uf).some((s) => s.color === YELLOW && samePos(s.normal, UP));
  });
  const out = [];
  run(cube, [...setup, ...parseAlgorithm(PARITY_ALGORITHMS.ollParity)], out);
  return out;
}

/** Fixes PLL parity by swapping the UF and UB edges. */
export function solvePllParity(cube) {
  const out = [];
  run(cube, parseAlgorithm(PARITY_ALGORITHMS.pllParity), out);
  return out;
}
