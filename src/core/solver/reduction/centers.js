// Centers of a 4×4 or 5×5, one face at a time: white, yellow, then the four
// sides. Each step first tries a few plain turns that add a piece to the
// face being built without breaking finished faces (the intuitive part), and
// otherwise uses a center commutator [s F s', t] (s and t inner slices, F a
// face turn), which cycles exactly three center pieces.

import { getSlots, movePermutation, turn } from '../../cube';
import { invertMoves } from '../../notation';
import { FACE_LETTERS, isValidScheme, orientations } from '../rotations';
import { buildCycleTable, commutator, faceTurns, innerSlices } from './library';

const COLOR_ORDER = ['W', 'Y', 'G', 'R', 'B', 'O'];
// How many plain turns the intuitive search may try, by number of finished
// faces: deeper while little is fixed, shallow once commutators take over.
const GREEDY_DEPTH = [3, 3, 2, 2, 1, 1];

const infoCache = new Map();

/** Center slots of an N×N: all, the movable ones (not the fixed 5×5 middles) and per face. */
export function centerInfo(n) {
  if (infoCache.has(n)) return infoCache.get(n);
  const { slots } = getSlots(n);
  const outer = n - 1;
  const all = [];
  const movable = [];
  const byFace = Object.fromEntries(FACE_LETTERS.map((f) => [f, []]));
  slots.forEach((s, i) => {
    if (s.pos.filter((c) => Math.abs(c) === outer).length !== 1) return;
    all.push(i);
    byFace[s.face].push(i);
    if (s.pos.filter((c) => c === 0).length < 2) movable.push(i);
  });
  const info = { all, movable, byFace, faceOf: Object.fromEntries(all.map((i) => [i, slots[i].face])) };
  infoCache.set(n, info);
  return info;
}

/** Face letter → color the centers should end with. */
function targetScheme(cube) {
  const { byFace } = centerInfo(cube.n);
  if (cube.n % 2 === 1) {
    // The fixed middle centers already define the scheme.
    const { slots } = getSlots(cube.n);
    return Object.fromEntries(FACE_LETTERS.map((f) => {
      const mid = byFace[f].find((i) => slots[i].pos.filter((c) => c === 0).length === 2);
      return [f, cube.colors[mid]];
    }));
  }
  // Even cubes: the orientation of the standard scheme that matches most pieces.
  let best = null;
  for (const { scheme } of orientations()) {
    let score = 0;
    for (const f of FACE_LETTERS) for (const i of byFace[f]) if (cube.colors[i] === scheme[f]) score++;
    if (!best || score > best.score) best = { score, scheme };
  }
  return best.scheme;
}

export function centersSolved(cube) {
  const { byFace } = centerInfo(cube.n);
  const scheme = {};
  for (const f of FACE_LETTERS) {
    const c = cube.colors[byFace[f][0]];
    if (!byFace[f].every((i) => cube.colors[i] === c)) return false;
    scheme[f] = c;
  }
  return isValidScheme(scheme);
}

const tableCache = new Map();

function centerTable(n) {
  if (tableCache.has(n)) return tableCache.get(n);
  const { all, movable } = centerInfo(n);
  const slices = innerSlices(n);
  // On odd cubes the central slice is needed as B to reach the "+" centers; the
  // commutator still puts the fixed middle centers back.
  const withMiddle = innerSlices(n, { middle: true });
  const faces = faceTurns();
  // [s F s', t] with A = (s F s') and B = t.
  const bases = [];
  for (const s of slices) {
    for (const f of faces) {
      const a = [s, f, ...invertMoves([s])];
      for (const t of withMiddle) bases.push(commutator(a, [t]));
    }
  }
  const setups = [[], ...faces.map((m) => [m]), ...withMiddle.map((m) => [m])];
  const fixed = all.filter((i) => !movable.includes(i));
  const table = buildCycleTable(n, movable.map((i) => [i]), bases, setups, fixed);
  tableCache.set(n, table);
  return table;
}

const greedyCache = new Map();

/** Center-only move permutations for the plain-turn search. */
function greedyMoves(n) {
  if (greedyCache.has(n)) return greedyCache.get(n);
  const { all } = centerInfo(n);
  const pos = new Map(all.map((s, k) => [s, k]));
  const moves = [...faceTurns(), ...innerSlices(n)].map((m) => {
    const p = movePermutation(n, m);
    return { m, group: m.replace(/['2]$/, ''), perm: all.map((s) => pos.get(p[s])) };
  });
  greedyCache.set(n, moves);
  return moves;
}

/** Tries a few plain turns that add a piece to `face` and keep the finished faces. */
function greedyStep(cube, scheme, face, doneFaces) {
  const { all, faceOf } = centerInfo(cube.n);
  const moves = greedyMoves(cube.n);
  const size = all.length;
  // Each center position holds 1 when its color is the one its face needs.
  const goalOf = all.map((s) => scheme[faceOf[s]]);
  const faceIdx = all.map((s, k) => k).filter((k) => faceOf[all[k]] === face);
  const doneIdx = all.map((s, k) => k).filter((k) => doneFaces.has(faceOf[all[k]]));
  // Colors as small integers so the search can use typed arrays.
  const code = { W: 0, Y: 1, G: 2, B: 3, R: 4, O: 5 };
  const goal = Uint8Array.from(goalOf, (c) => code[c]);
  const maxDepth = GREEDY_DEPTH[doneFaces.size];
  const buffers = Array.from({ length: maxDepth + 1 }, () => new Uint8Array(size));
  all.forEach((s, k) => { buffers[0][k] = code[cube.colors[s]]; });
  const score = (st) => {
    for (const k of doneIdx) if (st[k] !== goal[k]) return -1;
    let count = 0;
    for (const k of faceIdx) if (st[k] === goal[k]) count++;
    return count;
  };
  const base = score(buffers[0]);
  const path = [];
  const dfs = (level, depth, lastGroup) => {
    const st = buffers[level];
    if (level === depth) return score(st) > base;
    const next = buffers[level + 1];
    for (const mv of moves) {
      if (mv.group === lastGroup) continue;
      const { perm } = mv;
      for (let k = 0; k < size; k++) next[perm[k]] = st[k];
      path.push(mv.m);
      if (dfs(level + 1, depth, mv.group)) return true;
      path.pop();
    }
    return false;
  };
  for (let depth = 1; depth <= maxDepth; depth++) {
    if (dfs(0, depth, null)) return path;
  }
  return null;
}

/** One commutator that brings a piece of the right color into `face`. */
function commutatorStep(cube, scheme, face, doneFaces) {
  const { movable, faceOf } = centerInfo(cube.n);
  const table = centerTable(cube.n);
  const index = new Map(movable.map((s, k) => [s, k]));
  const color = scheme[face];
  const isProtected = (s) => doneFaces.has(faceOf[s]) || (faceOf[s] === face && cube.colors[s] === color);
  const free = movable.filter((s) => !isProtected(s));
  const targets = free.filter((s) => faceOf[s] === face);
  const sources = free.filter((s) => faceOf[s] !== face && cube.colors[s] === color);
  let best = null;
  for (const t of targets) {
    for (const s of sources) {
      for (const x of free) {
        if (x === s || x === t) continue;
        const e = table.get(index.get(s), index.get(t), index.get(x));
        if (!e) continue;
        // Bonus when the piece pushed out of t lands on its own face.
        const cost = e.cost - (cube.colors[t] === scheme[faceOf[x]] ? 6 : 0);
        if (!best || cost < best.cost) best = { cost, e };
      }
    }
  }
  if (!best) throw new Error('centers: no commutator found');
  return best.e.moves();
}

/** Solves every center of a 4×4 or 5×5 in place; returns the moves. */
export function solveCenters(cube) {
  const out = [];
  const scheme = targetScheme(cube);
  const { byFace } = centerInfo(cube.n);
  const doneFaces = new Set();
  for (const color of COLOR_ORDER) {
    const face = FACE_LETTERS.find((f) => scheme[f] === color);
    for (let guard = 0; guard < 200; guard++) {
      if (byFace[face].every((i) => cube.colors[i] === color)) break;
      const moves = greedyStep(cube, scheme, face, doneFaces) || commutatorStep(cube, scheme, face, doneFaces);
      for (const m of moves) {
        turn(cube, m);
        out.push(m);
      }
    }
    if (!byFace[face].every((i) => cube.colors[i] === color)) throw new Error('centers: face not finished');
    doneFaces.add(face);
  }
  return out;
}
