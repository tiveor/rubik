// Shared tools for the reduction method: move sets, composed permutations and
// tables of 3-cycles. A 3-cycle is a commutator [A, B] = A B A' B' (optionally
// wrapped in a setup move S: S [A, B] S'), which moves exactly three pieces of
// one kind and leaves every other piece of that kind where it was. This is the
// tool human solvers use for the last centers and last edges of big cubes.

import { getSlots, movePermutation } from '../../cube';
import { invertMoves, simplifyMoves } from '../../notation';

const FACES = ['U', 'D', 'F', 'B', 'R', 'L'];
const AMOUNTS = ['', "'", '2'];

/** Outer face turns: U U' U2 … */
export const faceTurns = () => FACES.flatMap((f) => AMOUNTS.map((a) => f + a));

/**
 * Inner single-layer turns (2R, 2U …) up to the middle. The central slice of
 * an odd cube (3R on a 5×5) moves the fixed centers, so it is only included
 * when asked for.
 */
export function innerSlices(n, { middle = false } = {}) {
  const out = [];
  const last = middle && n % 2 === 1 ? (n + 1) / 2 : Math.floor(n / 2);
  for (const f of FACES) {
    for (let d = 2; d <= last; d++) {
      for (const a of AMOUNTS) out.push(`${d}${f}${a}`);
    }
  }
  return out;
}

/** Permutation of a move sequence: the sticker in slot i ends up in slot p[i]. */
export function composePerm(n, moves) {
  const { slots } = getSlots(n);
  let p = new Int32Array(slots.length);
  for (let i = 0; i < p.length; i++) p[i] = i;
  for (const m of moves) {
    const q = movePermutation(n, m);
    const next = new Int32Array(p.length);
    for (let i = 0; i < p.length; i++) next[i] = q[p[i]];
    p = next;
  }
  return p;
}

function inverse(p) {
  const inv = new Int32Array(p.length);
  for (let i = 0; i < p.length; i++) inv[p[i]] = i;
  return inv;
}

/** Commutator A B A' B'. */
export const commutator = (a, b) => [...a, ...b, ...invertMoves(a), ...invertMoves(b)];

/**
 * Builds a table of 3-cycles on a set of pieces (each piece = its sticker
 * slots). `bases` are move sequences; only those that cycle exactly three of
 * the pieces and leave every slot in `fixed` alone are kept. Every base is
 * also tried inside each setup.
 * get(s, t, x) returns the cheapest sequence that moves the piece at s to t,
 * t to x and x back to s, or undefined.
 */
export function buildCycleTable(n, pieces, bases, setups, fixed = []) {
  const { slots } = getSlots(n);
  const P = pieces.length;
  const pieceOfSlot = new Int32Array(slots.length).fill(-1);
  pieces.forEach((p, i) => p.forEach((s) => { pieceOfSlot[s] = i; }));
  const rep = pieces.map((p) => p[0]);
  const setupData = setups.map((moves) => ({ moves, inv: inverse(composePerm(n, moves)) }));
  const best = new Map();
  const keep = (a, b, c, cost, setup, base) => {
    for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) {
      const key = (p * P + q) * P + r;
      const old = best.get(key);
      if (!old || old.cost > cost) best.set(key, { cost, setup, base });
    }
  };
  for (const base of bases) {
    const perm = composePerm(n, base);
    if (fixed.some((s) => perm[s] !== s)) continue;
    const moved = [];
    for (let i = 0; i < P && moved.length < 4; i++) if (perm[rep[i]] !== rep[i]) moved.push(i);
    if (moved.length !== 3) continue;
    const a = moved[0];
    const b = pieceOfSlot[perm[rep[a]]];
    const c = pieceOfSlot[perm[rep[b]]];
    if (b < 0 || c < 0 || pieceOfSlot[perm[rep[c]]] !== a) continue;
    for (const su of setupData) {
      const s = pieceOfSlot[su.inv[rep[a]]];
      const t = pieceOfSlot[su.inv[rep[b]]];
      const x = pieceOfSlot[su.inv[rep[c]]];
      keep(s, t, x, base.length + 2 * su.moves.length, su.moves, base);
    }
  }
  return {
    size: best.size,
    get(s, t, x) {
      const e = best.get((s * P + t) * P + x);
      if (!e) return undefined;
      return { cost: e.cost, moves: () => simplifyMoves([...e.setup, ...e.base, ...invertMoves(e.setup)]) };
    },
  };
}
