// Which face each scan step shows and how its image maps to model slots.
//
// The user shows the faces in this order: a first face (F), then turns the
// whole cube a quarter turn three times (R, B, L), comes back to the first
// face and tips the cube so the top faces the camera (U), then turns it half
// a turn (D). Rows run top to bottom and columns left to right as the camera
// sees the face.

import { getSlots, keyOf } from '../core/cube';

// normal: the face toward the camera; up: the direction at the top of the image.
export const SCAN_FACES = {
  F: { normal: [0, 0, 1], up: [0, 1, 0] },
  R: { normal: [1, 0, 0], up: [0, 1, 0] },
  B: { normal: [0, 0, -1], up: [0, 1, 0] },
  L: { normal: [-1, 0, 0], up: [0, 1, 0] },
  U: { normal: [0, 1, 0], up: [0, 0, -1] },
  D: { normal: [0, -1, 0], up: [0, 0, 1] },
};

/** Default scan order: the face each step shows. */
export const SCAN_ORDER = ['F', 'R', 'B', 'L', 'U', 'D'];

/**
 * The four ways a user can follow the instructions: turning the cube left or
 * right between side faces, and tipping it toward or away from the camera.
 * Each entry gives the face shown at each step.
 */
export const INTERPRETATIONS = [
  ['F', 'R', 'B', 'L', 'U', 'D'],
  ['F', 'L', 'B', 'R', 'U', 'D'],
  ['F', 'R', 'B', 'L', 'D', 'U'],
  ['F', 'L', 'B', 'R', 'D', 'U'],
];

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Model slot index of cell (row, col) of a face image on an N×N cube. */
export function slotForCell(n, face, row, col) {
  const { normal, up } = SCAN_FACES[face];
  const right = cross(up, normal);
  const outer = n - 1;
  const u = outer - 2 * row;
  const r = 2 * col - outer;
  const pos = normal.map((c, i) => c * outer + right[i] * r + up[i] * u);
  return getSlots(n).index.get(keyOf(pos, normal));
}

/** Colors of a face image (row by row) read from a cube model. */
export function faceImage(cube, face) {
  const out = [];
  for (let r = 0; r < cube.n; r++) {
    for (let c = 0; c < cube.n; c++) out.push(cube.colors[slotForCell(cube.n, face, r, c)]);
  }
  return out;
}

/** Builds a model from six face images (color letters, row by row) shown in `order`. */
export function cubeFromImages(n, images, order = SCAN_ORDER) {
  const colors = new Array(6 * n * n);
  order.forEach((face, step) => {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) colors[slotForCell(n, face, r, c)] = images[step][r * n + c];
    }
  });
  return { n, colors };
}
