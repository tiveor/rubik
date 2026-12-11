// Checks that a scanned cube is a real position: right sticker counts, a
// standard color scheme, real pieces, and the twist/flip/parity rules every
// reachable position follows. Errors are i18n keys with values.

import { applyMoves, createCube, getSlots } from '../core/cube';
import { getCubies, kindOf, stickersOf } from '../core/solver/pieces';
import { LETTERS } from './colors';

const det = (a, b, c) =>
  a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);

/** Corner stickers in clockwise order (seen from outside the corner). */
function clockwise(stickers) {
  const [a, b, c] = stickers;
  return det(a.normal, b.normal, c.normal) > 0 ? [a, b, c] : [a, c, b];
}

function canonicalCycle(colors) {
  const rots = [0, 1, 2].map((i) => [...colors.slice(i), ...colors.slice(0, i)].join(''));
  return rots.sort()[0];
}

const axisOf = (normal) => normal.findIndex((c) => c !== 0);

function middleCenters(cube) {
  const { n } = cube;
  const { slots } = getSlots(n);
  const out = {};
  slots.forEach((s, i) => {
    if (s.pos.filter((c) => c === 0).length === 2) out[s.normal.join(',')] = cube.colors[i];
  });
  return out;
}

const ROTATION_SEQUENCES = (() => {
  const out = [];
  const ups = [[], ['x'], ['x2'], ["x'"], ['z'], ["z'"]];
  for (const u of ups) for (const y of [[], ['y'], ['y2'], ["y'"]]) out.push([...u, ...y]);
  return out;
})();

function parity(perm) {
  const seen = new Array(perm.length).fill(false);
  let swaps = 0;
  for (let i = 0; i < perm.length; i++) {
    if (seen[i]) continue;
    let len = 0;
    for (let j = i; !seen[j]; j = perm[j]) {
      seen[j] = true;
      len += 1;
    }
    swaps += len - 1;
  }
  return swaps % 2;
}

/** Returns { ok, errors: [{ key, vars }] }. */
export function validateCube(cube) {
  const { n } = cube;
  const errors = [];

  // 1. Sticker counts.
  for (const letter of LETTERS) {
    const count = cube.colors.filter((c) => c === letter).length;
    if (count !== n * n) errors.push({ key: 'scan.err.count', vars: { color: letter, count, expected: n * n } });
  }
  if (errors.length) return { ok: false, errors };

  // 2. Odd cubes: the fixed centers must form the standard color scheme.
  if (n % 2 === 1) {
    const centers = JSON.stringify(middleCenters(cube));
    const matches = ROTATION_SEQUENCES.some((seq) => JSON.stringify(middleCenters(applyMoves(createCube(n), seq))) === centers);
    if (!matches) return { ok: false, errors: [{ key: 'scan.err.centers', vars: {} }] };
  }

  // 3. Corners: real pieces, each once, and twists adding up to a multiple of 3.
  const solved = createCube(n);
  const cornerCubies = getCubies(n).filter((c) => kindOf(c) === 'corner');
  const validCorners = new Set(cornerCubies.map((c) => canonicalCycle(clockwise(stickersOf(solved, c)).map((s) => s.color))));
  const seenCorners = new Set();
  let twist = 0;
  for (const c of cornerCubies) {
    const ordered = clockwise(stickersOf(cube, c));
    const key = canonicalCycle(ordered.map((s) => s.color));
    if (!validCorners.has(key)) {
      errors.push({ key: 'scan.err.corner', vars: { colors: ordered.map((s) => s.color).join('-') } });
      continue;
    }
    if (seenCorners.has(key)) errors.push({ key: 'scan.err.duplicate', vars: { colors: key.split('').join('-') } });
    seenCorners.add(key);
    const a = ordered.findIndex((s) => s.normal[1] !== 0);
    const b = ordered.findIndex((s) => s.color === 'W' || s.color === 'Y');
    twist += (b - a + 3) % 3;
  }
  if (errors.length) return { ok: false, errors };
  if (twist % 3 !== 0) return { ok: false, errors: [{ key: 'scan.err.twist', vars: {} }] };

  // 4. 3×3 edges: real, each once, an even number flipped, and the same
  //    permutation parity as the corners.
  if (n === 3) {
    const centers = middleCenters(cube);
    const centerNormal = Object.fromEntries(Object.entries(centers).map(([k, color]) => [color, k.split(',').map(Number)]));
    const udAxis = axisOf(centerNormal.W);
    const fbAxis = axisOf(centerNormal.G);
    const edgeCubies = getCubies(n).filter((c) => kindOf(c) === 'edge');
    const validEdges = new Set(edgeCubies.map((c) => stickersOf(solved, c).map((s) => s.color).sort().join('')));
    const seenEdges = new Set();
    let flips = 0;
    for (const c of edgeCubies) {
      const stickers = stickersOf(cube, c);
      const key = stickers.map((s) => s.color).sort().join('');
      if (!validEdges.has(key)) {
        errors.push({ key: 'scan.err.edge', vars: { colors: stickers.map((s) => s.color).join('-') } });
        continue;
      }
      if (seenEdges.has(key)) errors.push({ key: 'scan.err.duplicate', vars: { colors: key.split('').join('-') } });
      seenEdges.add(key);
      const main = stickers.find((s) => s.color === 'W' || s.color === 'Y') || stickers.find((s) => s.color === 'G' || s.color === 'B');
      const inSlice = !stickers.some((s) => axisOf(s.normal) === udAxis);
      const good = inSlice ? axisOf(main.normal) === fbAxis : axisOf(main.normal) === udAxis;
      if (!good) flips += 1;
    }
    if (errors.length) return { ok: false, errors };
    if (flips % 2 !== 0) return { ok: false, errors: [{ key: 'scan.err.flip', vars: {} }] };

    // Home of a piece: where its colors' centers meet.
    const homeOf = (colors) => colors.reduce((acc, col) => acc.map((v, i) => v + 2 * centerNormal[col][i]), [0, 0, 0]).join(',');
    const permParity = (cubies) => {
      const index = new Map(cubies.map((c, i) => [c.pos.join(','), i]));
      return parity(cubies.map((c) => index.get(homeOf(stickersOf(cube, c).map((s) => s.color)))));
    };
    if (permParity(cornerCubies) !== permParity(edgeCubies)) {
      return { ok: false, errors: [{ key: 'scan.err.parity', vars: {} }] };
    }
  }

  return { ok: true, errors: [] };
}
