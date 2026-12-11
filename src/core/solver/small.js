// 2×2 beginner method: white layer first, then the yellow layer (orient the
// corners with Sune, then permute them with an A-perm). The 2×2 has no
// centers, so the "virtual centers" come from a reference white corner that
// the orient stage parks at UBL with white facing up.

import { applyMoves, getSlots, isSolved, turn } from '../cube';
import { parseAlgorithm } from '../notation';
import { getCubies, stickersOf, findPiece, samePos, addVec, SIDE_NORMALS, UP, DOWN } from './pieces';
import { ALGORITHMS, translate, run, rotationToTop, blockSearch, U_TURNS } from './stages';
import { orientations, OPPOSITE_COLOR } from './rotations';

const WHITE = 'W';
const YELLOW = 'Y';

export const SMALL_ALGORITHMS = {
  cornerInsert: ALGORITHMS.cornerInsert,
  sune: "R U R' U R U2 R'",
  cornerSwap: "R' F R' B2 R F' R' B2 R2",
};

export const SMALL_STAGE_ORDER = ['orient', 'firstLayer', 'flip', 'yellowFace', 'yellowCornersPosition'];

// The reference corner's slot: up-back-left.
const REF_POS = [-1, 1, -1];
const ALL_NORMALS = [UP, DOWN, ...SIDE_NORMALS];
const front = (k) => SIDE_NORMALS[k % 4];
const right = (k) => SIDE_NORMALS[(k + 1) % 4];
// Views whose top slot is not the reference slot (view 2 is up-back-left).
const TARGET_VIEWS = [0, 1, 3];

const cornerAt = (cube, pos) => getCubies(cube.n).find((c) => samePos(c.pos, pos));
const slotPos = (k) => addVec(UP, front(k), right(k));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** True when the reference corner sits at UBL with white facing up. */
function referenceReady(cube) {
  const up = stickersOf(cube, cornerAt(cube, REF_POS)).find((s) => samePos(s.normal, UP));
  return up.color === WHITE;
}

/** Colors of the virtual centers, read from the reference corner at UBL. */
function virtualCenters(cube) {
  const st = stickersOf(cube, cornerAt(cube, REF_POS));
  const back = st.find((s) => s.normal[2] === -1).color;
  const left = st.find((s) => s.normal[0] === -1).color;
  return (normal) => {
    if (normal[1] === 1) return WHITE;
    if (normal[1] === -1) return YELLOW;
    if (normal[2] === -1) return back;
    if (normal[2] === 1) return OPPOSITE_COLOR[back];
    if (normal[0] === -1) return left;
    return OPPOSITE_COLOR[left];
  };
}

function placedAt(cube, pos, center) {
  return stickersOf(cube, cornerAt(cube, pos)).every((s) => s.color === center(s.normal));
}

/** Normal of the face that holds a finished white layer, or null. */
export function whiteLayerNormal(cube) {
  const { slots } = getSlots(cube.n);
  for (const normal of ALL_NORMALS) {
    const face = slots.map((s, i) => i).filter((i) => samePos(slots[i].normal, normal));
    if (!face.every((i) => cube.colors[i] === WHITE)) continue;
    // Side stickers of that layer must pair up on every side face.
    const ring = new Map();
    slots.forEach((s, i) => {
      if (dot(s.pos, normal) > 0 && dot(s.normal, normal) === 0) {
        const k = s.normal.join(',');
        if (!ring.has(k)) ring.set(k, new Set());
        ring.get(k).add(cube.colors[i]);
      }
    });
    if ([...ring.values()].every((set) => set.size === 1)) return normal;
  }
  return null;
}

const topYellow = (cube) => {
  const { slots } = getSlots(cube.n);
  return slots.every((s, i) => s.face !== 'U' || cube.colors[i] === YELLOW);
};

/** The 2×2 stage a cube is in, or 'solved'. */
export function stageOfSmall(cube) {
  if (isSolved(cube)) return 'solved';
  const white = whiteLayerNormal(cube);
  if (white) {
    if (!samePos(white, DOWN)) return 'flip';
    return topYellow(cube) ? 'yellowCornersPosition' : 'yellowFace';
  }
  return referenceReady(cube) ? 'firstLayer' : 'orient';
}

function countPlaced(cube) {
  const center = virtualCenters(cube);
  return TARGET_VIEWS.filter((k) => placedAt(cube, slotPos(k), center)).length;
}

function orient(cube) {
  // Of all rotations that bring a white corner to UBL with white up, take the
  // one that keeps the most white corners already in place, then the shortest.
  let best = null;
  for (const { moves } of orientations()) {
    const probe = applyMoves(cube, moves);
    if (!referenceReady(probe)) continue;
    const score = countPlaced(probe) * 10 - moves.length;
    if (!best || score > best.score) best = { score, moves };
  }
  const out = [];
  run(cube, best.moves, out);
  return out;
}

function firstLayer(cube) {
  const out = [];
  const center = virtualCenters(cube);
  for (const k of TARGET_VIEWS) {
    const target = slotPos(k);
    if (placedAt(cube, target, center)) continue;
    const colors = [WHITE, center(front(k)), center(right(k))];
    let piece = findPiece(cube, colors);
    if (piece.pos[1] > 0) {
      // In the top layer but in the wrong slot or twisted: drop it down.
      const j = TARGET_VIEWS.find((v) => samePos(piece.pos, slotPos(v)));
      run(cube, translate(ALGORITHMS.cornerEject, j), out);
      piece = findPiece(cube, colors);
    }
    const below = addVec(DOWN, front(k), right(k));
    const setup = U_TURNS.map((t) => t.map((m) => m.replace('U', 'D'))).find((t) => {
      const probe = { n: cube.n, colors: [...cube.colors] };
      t.forEach((m) => turn(probe, m));
      return samePos(findPiece(probe, colors).pos, below);
    });
    run(cube, setup, out);
    for (let i = 0; i < 6 && !placedAt(cube, target, center); i++) {
      run(cube, translate(ALGORITHMS.cornerInsert, k), out);
    }
    if (!placedAt(cube, target, center)) throw new Error('firstLayer: corner not placed');
  }
  return out;
}

function flip(cube) {
  const out = [];
  const white = whiteLayerNormal(cube);
  run(cube, rotationToTop(white.map((c) => -c)), out);
  return out;
}

function lastLayer(cube, alg, goal, tails, name) {
  const blocks = U_TURNS.map((t) => [...t, ...parseAlgorithm(alg)]);
  const moves = blockSearch(cube, blocks, goal, 3, tails);
  if (!moves) throw new Error(`${name}: no solution found`);
  const out = [];
  run(cube, moves, out);
  return out;
}

const yellowFace = (cube) => lastLayer(cube, SMALL_ALGORITHMS.sune, topYellow, [[]], 'yellowFace');
const yellowCornersPosition = (cube) =>
  lastLayer(cube, SMALL_ALGORITHMS.cornerSwap, isSolved, U_TURNS, 'yellowCornersPosition');

export const SMALL_STAGE_SOLVERS = { orient, firstLayer, flip, yellowFace, yellowCornersPosition };
