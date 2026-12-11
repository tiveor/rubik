// Turns six scanned face images into a cube model, trying every way the user
// may have followed the turning instructions and keeping the one that gives a
// valid cube.

import { classifyStickers } from './colors';
import { INTERPRETATIONS, cubeFromImages } from './geometry';
import { validateCube } from './validate';

/**
 * @param {number} n - Cube size
 * @param {number[][][]} captures - Six arrays of n² sRGB samples (row by row), in scan order
 * @returns {{ cube, images, validation }} images are the color letters per step
 */
export function cubeFromCaptures(n, captures) {
  const flat = captures.flat();
  const mid = Math.floor(n / 2);
  const anchors = n % 2 === 1 ? captures.map((_, step) => step * n * n + mid * n + mid) : null;
  const letters = classifyStickers(flat, n, anchors);
  const images = captures.map((_, step) => letters.slice(step * n * n, (step + 1) * n * n));
  return resolveImages(n, images);
}

/** Same as cubeFromCaptures, from color letters (e.g. after the user edits them). */
export function resolveImages(n, images) {
  let first = null;
  for (const order of INTERPRETATIONS) {
    const cube = cubeFromImages(n, images, order);
    const validation = validateCube(cube);
    if (validation.ok) return { cube, images, order, validation };
    first = first || { cube, images, order, validation };
  }
  return first;
}
