// Piece helpers for the 3×3 model: find pieces by color and check them
// against the centers, so every check works in any cube orientation.

import { getSlots, keyOf } from '../cube';

const cubieCache = new Map();

/** Cubies of an N×N cube: [{ pos, slots: [slot index…] }] (pieces with stickers). */
export function getCubies(n) {
  if (cubieCache.has(n)) return cubieCache.get(n);
  const { slots } = getSlots(n);
  const byPos = new Map();
  slots.forEach((s, i) => {
    const k = s.pos.join(',');
    if (!byPos.has(k)) byPos.set(k, { pos: s.pos, slots: [] });
    byPos.get(k).slots.push(i);
  });
  const cubies = [...byPos.values()];
  cubieCache.set(n, cubies);
  return cubies;
}

/** Center color of the face with this normal (3×3). */
export function centerColor(cube, normal) {
  const { index } = getSlots(cube.n);
  const pos = normal.map((c) => c * (cube.n - 1));
  return cube.colors[index.get(keyOf(pos, normal))];
}

export const SIDE_NORMALS = [
  [0, 0, 1], // F
  [1, 0, 0], // R
  [0, 0, -1], // B
  [-1, 0, 0], // L
];
export const UP = [0, 1, 0];
export const DOWN = [0, -1, 0];
const ALL_NORMALS = [UP, DOWN, ...SIDE_NORMALS];

export function normalOfCenter(cube, color) {
  return ALL_NORMALS.find((nrm) => centerColor(cube, nrm) === color);
}

export function stickersOf(cube, cubie) {
  const { slots } = getSlots(cube.n);
  return cubie.slots.map((i) => ({ slot: i, normal: slots[i].normal, color: cube.colors[i] }));
}

export function pieceSolved(cube, cubie) {
  return stickersOf(cube, cubie).every((s) => s.color === centerColor(cube, s.normal));
}

/** The cubie whose stickers have exactly these colors. */
export function findPiece(cube, colors) {
  const want = [...colors].sort().join('');
  return getCubies(cube.n).find(
    (c) => c.slots.length === colors.length && stickersOf(cube, c).map((s) => s.color).sort().join('') === want,
  );
}

export const kindOf = (cubie) => (cubie.slots.length === 2 ? 'edge' : cubie.slots.length === 3 ? 'corner' : 'center');

export function piecesWith(cube, kind, predicate) {
  return getCubies(cube.n).filter(
    (c) => kindOf(c) === kind && predicate(stickersOf(cube, c).map((s) => s.color)),
  );
}

export const samePos = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
export const addVec = (...vs) => vs.reduce((acc, v) => acc.map((c, i) => c + v[i]), [0, 0, 0]);
export const scale = (v, k) => v.map((c) => c * k);
