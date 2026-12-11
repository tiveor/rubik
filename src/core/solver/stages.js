// Beginner layer-by-layer method for the 3×3, one stage at a time. Each stage
// solver mutates the cube it gets and returns the moves it applied, so the
// output is exactly what the tutorial teaches.

import { turn, getSlots, isSolved, movePermutation } from '../cube';
import { parseAlgorithm, parseMove, formatMove } from '../notation';
import {
  getCubies, centerColor, normalOfCenter, stickersOf, pieceSolved, findPiece, kindOf,
  SIDE_NORMALS, UP, DOWN, samePos, addVec, scale,
} from './pieces';

export const WHITE = 'W';
export const YELLOW = 'Y';

export const ALGORITHMS = {
  cornerInsert: "R' D' R D",
  cornerEject: "R' D' R",
  edgeRight: "U R U' R' U' F' U F",
  edgeLeft: "U' L' U L U F U' F'",
  yellowCross: "F R U R' U' F'",
  yellowEdges: "R U R' U R U2 R'",
  cornersPosition: "U R U' L' U R' U' L",
  cornerTwist: "R' D' R D",
};

// --- views ------------------------------------------------------------------
// View k looks at the cube from side k (0 F, 1 R, 2 B, 3 L) with U on top, so
// an algorithm written for F/R can be used on any slot without rotating the cube.
const SIDES = ['F', 'R', 'B', 'L'];

export function translate(alg, k) {
  const map = { U: 'U', D: 'D' };
  // Logical F, R, B, L in view k are the physical sides k, k+1, k+2, k+3.
  map.F = SIDES[k % 4];
  map.R = SIDES[(k + 1) % 4];
  map.B = SIDES[(k + 2) % 4];
  map.L = SIDES[(k + 3) % 4];
  return parseAlgorithm(alg).map((m) => {
    const { face, amount } = parseMove(m);
    return formatMove(map[face], amount);
  });
}

const front = (k) => SIDE_NORMALS[k % 4];
const right = (k) => SIDE_NORMALS[(k + 1) % 4];

export function run(cube, moves, out) {
  for (const m of moves) {
    turn(cube, m);
    out.push(m);
  }
}

export const U_TURNS = [[], ['U'], ['U2'], ["U'"]];
const D_TURNS = [[], ['D'], ['D2'], ["D'"]];

// --- predicates ---------------------------------------------------------------
const piecesOfKind = (cube, kind, test) =>
  getCubies(cube.n).filter((c) => kindOf(c) === kind && test(stickersOf(cube, c).map((s) => s.color)));

const has = (color) => (colors) => colors.includes(color);
const middle = (colors) => !colors.includes(WHITE) && !colors.includes(YELLOW);

export const whiteOnTop = (cube) => centerColor(cube, UP) === WHITE;
export const yellowOnTop = (cube) => centerColor(cube, UP) === YELLOW;

export const crossDone = (cube) => piecesOfKind(cube, 'edge', has(WHITE)).every((c) => pieceSolved(cube, c));
export const firstLayerDone = (cube) =>
  crossDone(cube) && piecesOfKind(cube, 'corner', has(WHITE)).every((c) => pieceSolved(cube, c));
export const secondLayerDone = (cube) =>
  firstLayerDone(cube) && piecesOfKind(cube, 'edge', middle).every((c) => pieceSolved(cube, c));

function yellowFaceNormal(cube) {
  return normalOfCenter(cube, YELLOW);
}

export const yellowCrossDone = (cube) => {
  const yn = yellowFaceNormal(cube);
  return piecesOfKind(cube, 'edge', has(YELLOW)).every((c) =>
    stickersOf(cube, c).some((s) => s.color === YELLOW && samePos(s.normal, yn)));
};
export const yellowEdgesDone = (cube) =>
  piecesOfKind(cube, 'edge', has(YELLOW)).every((c) => pieceSolved(cube, c));

export const cornersPositioned = (cube) =>
  piecesOfKind(cube, 'corner', has(YELLOW)).every((c) => {
    const want = stickersOf(cube, c).map((s) => centerColor(cube, s.normal)).sort().join('');
    return stickersOf(cube, c).map((s) => s.color).sort().join('') === want;
  });

// --- stage solvers ------------------------------------------------------------

export function rotationToTop(normal) {
  const key = normal.join(',');
  return {
    '0,1,0': [],
    '0,-1,0': ['x2'],
    '0,0,1': ['x'],
    '0,0,-1': ["x'"],
    '1,0,0': ["z'"],
    '-1,0,0': ['z'],
  }[key];
}

function orient(cube) {
  const out = [];
  run(cube, rotationToTop(normalOfCenter(cube, WHITE)), out);
  return out;
}

function flip(cube) {
  const out = [];
  run(cube, rotationToTop(normalOfCenter(cube, YELLOW)), out);
  return out;
}

// Cross: iterative deepening search per edge, tracking only the stickers that
// matter (the edge being placed and the edges already placed).
const FACE_MOVES = ['U', 'D', 'F', 'B', 'R', 'L'].flatMap((f) => [f, `${f}'`, `${f}2`]);
const OPPOSITE = { U: 'D', D: 'U', F: 'B', B: 'F', R: 'L', L: 'R' };
const FACE_RANK = { U: 0, D: 1, F: 2, B: 3, R: 4, L: 5 };

function searchTracked(n, tracked, targets, maxDepth) {
  const perms = FACE_MOVES.map((m) => movePermutation(n, m));
  const faces = FACE_MOVES.map((m) => m[0]);
  const path = [];
  const done = (state) => state.every((s, i) => s === targets[i]);

  function dfs(state, depth, lastFace) {
    if (depth === 0) return done(state);
    for (let i = 0; i < FACE_MOVES.length; i++) {
      const f = faces[i];
      if (f === lastFace) continue;
      if (lastFace && OPPOSITE[lastFace] === f && FACE_RANK[f] < FACE_RANK[lastFace]) continue;
      const p = perms[i];
      const next = state.map((s) => p[s]);
      path.push(FACE_MOVES[i]);
      if (dfs(next, depth - 1, f)) return true;
      path.pop();
    }
    return false;
  }

  for (let d = 0; d <= maxDepth; d++) {
    if (dfs(tracked, d, null)) return [...path];
  }
  return null;
}

function cross(cube) {
  const out = [];
  const { index } = getSlots(cube.n);
  const placed = []; // [{ slot }] stickers that must stay where they are
  for (let k = 0; k < 4; k++) {
    const side = front(k);
    const sideColor = centerColor(cube, side);
    const piece = findPiece(cube, [WHITE, sideColor]);
    const targetPos = scale(addVec(UP, side), cube.n - 1);
    const targetFor = { [WHITE]: index.get(`${targetPos.join(',')}|${UP.join(',')}`),
      [sideColor]: index.get(`${targetPos.join(',')}|${side.join(',')}`) };
    const stickers = stickersOf(cube, piece);
    const tracked = [...placed, ...stickers.map((s) => s.slot)];
    const targets = [...placed, ...stickers.map((s) => targetFor[s.color])];
    const moves = searchTracked(cube.n, tracked, targets, 8);
    if (!moves) throw new Error('cross: no solution found');
    run(cube, moves, out);
    placed.push(targetFor[WHITE], targetFor[sideColor]);
  }
  return out;
}

function firstLayer(cube) {
  const out = [];
  for (let k = 0; k < 4; k++) {
    const colors = [WHITE, centerColor(cube, front(k)), centerColor(cube, right(k))];
    const target = scale(addVec(UP, front(k), right(k)), 2);
    let piece = findPiece(cube, colors);
    if (pieceSolved(cube, piece) && samePos(piece.pos, target)) continue;

    if (piece.pos[1] > 0 && !samePos(piece.pos, target)) {
      // Wrong top slot: drop it to the bottom layer from its own view.
      const j = [0, 1, 2, 3].find((v) => samePos(piece.pos, scale(addVec(UP, front(v), right(v)), 2)));
      run(cube, translate(ALGORITHMS.cornerEject, j), out);
      piece = findPiece(cube, colors);
    }
    if (piece.pos[1] < 0) {
      const below = scale(addVec(DOWN, front(k), right(k)), 2);
      const setup = D_TURNS.find((t) => {
        const probe = { n: cube.n, colors: [...cube.colors] };
        t.forEach((m) => turn(probe, m));
        return samePos(findPiece(probe, colors).pos, below);
      });
      run(cube, setup, out);
    }
    for (let i = 0; i < 6 && !pieceSolved(cube, findPiece(cube, colors)); i++) {
      run(cube, translate(ALGORITHMS.cornerInsert, k), out);
    }
    if (!pieceSolved(cube, findPiece(cube, colors))) throw new Error('firstLayer: corner not placed');
  }
  return out;
}

function secondLayer(cube) {
  const out = [];
  for (let pass = 0; pass < 3; pass++) {
    for (let k = 0; k < 4; k++) {
      const colors = [centerColor(cube, front(k)), centerColor(cube, right(k))];
      let piece = findPiece(cube, colors);
      if (pieceSolved(cube, piece)) continue;

      if (piece.pos[1] === 0) {
        // In the middle layer but wrong: pop it out to the top layer.
        const j = [0, 1, 2, 3].find((v) => samePos(piece.pos, scale(addVec(front(v), right(v)), 2)));
        run(cube, translate(ALGORITHMS.edgeRight, j), out);
        piece = findPiece(cube, colors);
      }

      const side = stickersOf(cube, piece).find((s) => s.normal[1] === 0);
      const top = stickersOf(cube, piece).find((s) => s.normal[1] !== 0);
      const j = [0, 1, 2, 3].find((v) => centerColor(cube, front(v)) === side.color);
      const setup = U_TURNS.find((t) => {
        const probe = { n: cube.n, colors: [...cube.colors] };
        t.forEach((m) => turn(probe, m));
        const p = findPiece(probe, colors);
        return stickersOf(probe, p).some((s) => s.color === side.color && samePos(s.normal, front(j)));
      });
      run(cube, setup, out);
      const alg = top.color === centerColor(cube, right(j)) ? ALGORITHMS.edgeRight : ALGORITHMS.edgeLeft;
      run(cube, translate(alg, j), out);
    }
  }
  if (!secondLayerDone(cube)) throw new Error('secondLayer: not solved');
  return out;
}

// Last layer: short breadth-first search over "setup + algorithm" blocks.
export function blockSearch(cube, blocks, goal, maxDepth, tails = [[]]) {
  const tryPath = (path) => {
    for (const tail of tails) {
      const probe = { n: cube.n, colors: [...cube.colors] };
      [...path, ...tail].forEach((m) => turn(probe, m));
      if (goal(probe)) return [...path, ...tail];
    }
    return null;
  };
  let frontier = [[]];
  for (let depth = 0; depth <= maxDepth; depth++) {
    for (const path of frontier) {
      const found = tryPath(path);
      if (found) return found;
    }
    frontier = frontier.flatMap((path) => blocks.map((b) => [...path, ...b]));
  }
  return null;
}

function withSetups(alg) {
  return U_TURNS.map((t) => [...t, ...parseAlgorithm(alg)]);
}

function solveLastLayerStep(cube, blocks, goal, tails, name) {
  const moves = blockSearch(cube, blocks, goal, 3, tails);
  if (!moves) throw new Error(`${name}: no solution found`);
  const out = [];
  run(cube, moves, out);
  return out;
}

function yellowCross(cube) {
  return solveLastLayerStep(cube, withSetups(ALGORITHMS.yellowCross), yellowCrossDone, [[]], 'yellowCross');
}

function yellowEdges(cube) {
  return solveLastLayerStep(cube, withSetups(ALGORITHMS.yellowEdges), yellowEdgesDone, U_TURNS, 'yellowEdges');
}

function yellowCornersPosition(cube) {
  const blocks = [0, 1, 2, 3].map((k) => translate(ALGORITHMS.cornersPosition, k));
  return solveLastLayerStep(cube, blocks, cornersPositioned, [[]], 'yellowCornersPosition');
}

function yellowCornersOrient(cube) {
  const out = [];
  const ufr = [2, 2, 2];
  for (let i = 0; i < 4; i++) {
    const corner = getCubies(cube.n).find((c) => samePos(c.pos, ufr));
    for (let t = 0; t < 6; t++) {
      const up = stickersOf(cube, corner).find((s) => samePos(s.normal, UP));
      if (up.color === YELLOW) break;
      run(cube, parseAlgorithm(ALGORITHMS.cornerTwist), out);
    }
    run(cube, ['U'], out);
  }
  const tail = U_TURNS.find((t) => {
    const probe = { n: cube.n, colors: [...cube.colors] };
    t.forEach((m) => turn(probe, m));
    return isSolved(probe);
  });
  if (!tail) throw new Error('yellowCornersOrient: not solved');
  run(cube, tail, out);
  return out;
}

export const STAGE_ORDER = [
  'orient', 'cross', 'firstLayer', 'flip', 'secondLayer',
  'yellowCross', 'yellowEdges', 'yellowCornersPosition', 'yellowCornersOrient',
];

export const STAGE_SOLVERS = {
  orient, cross, firstLayer, flip, secondLayer,
  yellowCross, yellowEdges, yellowCornersPosition, yellowCornersOrient,
};

/** The stage a cube is in, or 'solved'. Works for any orientation. */
export function stageOf(cube) {
  if (isSolved(cube)) return 'solved';
  if (!crossDone(cube)) return whiteOnTop(cube) ? 'cross' : 'orient';
  if (!firstLayerDone(cube)) return whiteOnTop(cube) ? 'firstLayer' : 'orient';
  if (!yellowOnTop(cube)) return 'flip';
  if (!secondLayerDone(cube)) return 'secondLayer';
  if (!yellowCrossDone(cube)) return 'yellowCross';
  if (!yellowEdgesDone(cube)) return 'yellowEdges';
  if (!cornersPositioned(cube)) return 'yellowCornersPosition';
  return 'yellowCornersOrient';
}
