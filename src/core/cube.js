// N×N cube model. The state is one color per sticker slot; every slot has a
// fixed position and normal. Coordinates are doubled so they stay integers for
// any N: a 3×3 uses -2, 0 and 2 on each axis.

import { parseMove } from './notation';

export const COLOR_OF_FACE = { U: 'W', D: 'Y', F: 'G', B: 'B', R: 'R', L: 'O' };

export const FACE_NORMALS = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
  R: [1, 0, 0],
  L: [-1, 0, 0],
};

const FACE_ORDER = ['U', 'D', 'F', 'B', 'R', 'L'];

const slotCache = new Map();
const permCache = new Map();

export const keyOf = (pos, normal) => `${pos.join(',')}|${normal.join(',')}`;

function rotateQuarter(v, axis) {
  const [x, y, z] = v;
  if (axis === 0) return [x, -z, y];
  if (axis === 1) return [z, y, -x];
  return [-y, x, z];
}

/** Rotates a vector by `quarters` quarter turns (right-hand rule) about an axis (0 x, 1 y, 2 z). */
export function rotateVector(v, axis, quarters) {
  let out = v;
  const q = ((quarters % 4) + 4) % 4;
  for (let i = 0; i < q; i++) out = rotateQuarter(out, axis);
  return out.map((c) => c + 0); // normalize -0
}

/** Slot geometry for an N×N cube: [{ face, pos, normal }], plus a key → index map. */
export function getSlots(n) {
  if (slotCache.has(n)) return slotCache.get(n);
  const coords = Array.from({ length: n }, (_, i) => 2 * i - (n - 1));
  const outer = n - 1;
  const slots = [];
  for (const face of FACE_ORDER) {
    const normal = FACE_NORMALS[face];
    const axis = normal.findIndex((c) => c !== 0);
    const others = [0, 1, 2].filter((a) => a !== axis);
    for (const a of coords) {
      for (const b of coords) {
        const pos = [0, 0, 0];
        pos[axis] = normal[axis] * outer;
        pos[others[0]] = a;
        pos[others[1]] = b;
        slots.push({ face, pos, normal });
      }
    }
  }
  const index = new Map(slots.map((s, i) => [keyOf(s.pos, s.normal), i]));
  const result = { slots, index };
  slotCache.set(n, result);
  return result;
}

/** Permutation for a move: the sticker in slot i ends up in slot perm[i]. */
export function movePermutation(n, move) {
  const cacheKey = `${n}:${move}`;
  if (permCache.has(cacheKey)) return permCache.get(cacheKey);
  const { axis, side, quarters, depths } = parseMove(move);
  if (depths && Math.max(...depths) > n) throw new Error(`Move ${move} does not fit a ${n}×${n} cube`);
  const { slots, index } = getSlots(n);
  const outer = n - 1;
  // Layer depth of a coordinate seen from the turning face: 1 = outer layer.
  const depthOf = (c) => (outer - side * c) / 2 + 1;
  const perm = slots.map((s, i) => {
    if (side !== 0 && !depths.includes(depthOf(s.pos[axis]))) return i;
    const pos = rotateVector(s.pos, axis, quarters);
    const normal = rotateVector(s.normal, axis, quarters);
    return index.get(keyOf(pos, normal));
  });
  permCache.set(cacheKey, perm);
  return perm;
}

export function createCube(n = 3) {
  const { slots } = getSlots(n);
  return { n, colors: slots.map((s) => COLOR_OF_FACE[s.face]) };
}

export function cloneCube(cube) {
  return { n: cube.n, colors: [...cube.colors] };
}

/** Applies a move in place. */
export function turn(cube, move) {
  const perm = movePermutation(cube.n, move);
  const next = new Array(cube.colors.length);
  for (let i = 0; i < perm.length; i++) next[perm[i]] = cube.colors[i];
  cube.colors = next;
  return cube;
}

export function applyMove(cube, move) {
  return turn(cloneCube(cube), move);
}

export function applyMoves(cube, moves) {
  const out = cloneCube(cube);
  for (const m of moves) turn(out, m);
  return out;
}

export function isSolved(cube) {
  const { slots } = getSlots(cube.n);
  const first = {};
  for (let i = 0; i < slots.length; i++) {
    const f = slots[i].face;
    if (first[f] === undefined) first[f] = cube.colors[i];
    else if (first[f] !== cube.colors[i]) return false;
  }
  return true;
}

export function sameCube(a, b) {
  return a.n === b.n && a.colors.every((c, i) => c === b.colors[i]);
}

/** Color at a given position and normal (doubled coordinates). */
export function colorAt(cube, pos, normal) {
  const { index } = getSlots(cube.n);
  return cube.colors[index.get(keyOf(pos, normal))];
}
