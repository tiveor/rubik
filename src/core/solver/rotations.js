// The 24 orientations of a cube, each with its shortest sequence of whole-cube
// rotations, and the face colors a solved cube shows in that orientation.

import { applyMoves, createCube } from '../cube';
import { centerColor } from './pieces';

const ROTATION_MOVES = ['x', "x'", 'x2', 'y', "y'", 'y2', 'z', "z'", 'z2'];

export const FACE_NORMAL = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
  R: [1, 0, 0],
  L: [-1, 0, 0],
};
export const FACE_LETTERS = ['U', 'D', 'F', 'B', 'R', 'L'];

export const OPPOSITE_COLOR = { W: 'Y', Y: 'W', G: 'B', B: 'G', R: 'O', O: 'R' };

let cache = null;

/** [{ moves, scheme }] for all 24 orientations; scheme maps face letter → color. */
export function orientations() {
  if (cache) return cache;
  const schemeOf = (cube) => Object.fromEntries(FACE_LETTERS.map((f) => [f, centerColor(cube, FACE_NORMAL[f])]));
  const keyOf = (scheme) => FACE_LETTERS.map((f) => scheme[f]).join('');
  const start = createCube(3);
  const seen = new Map([[keyOf(schemeOf(start)), { moves: [], scheme: schemeOf(start) }]]);
  let frontier = [{ moves: [], cube: start }];
  while (frontier.length) {
    const next = [];
    for (const { moves, cube } of frontier) {
      for (const m of ROTATION_MOVES) {
        const c = applyMoves(cube, [m]);
        const scheme = schemeOf(c);
        const key = keyOf(scheme);
        if (seen.has(key)) continue;
        seen.set(key, { moves: [...moves, m], scheme });
        next.push({ moves: [...moves, m], cube: c });
      }
    }
    frontier = next;
  }
  cache = [...seen.values()];
  return cache;
}

/** True when six face colors form the standard scheme (any orientation, right chirality). */
export function isValidScheme(scheme) {
  return orientations().some((o) => FACE_LETTERS.every((f) => o.scheme[f] === scheme[f]));
}
