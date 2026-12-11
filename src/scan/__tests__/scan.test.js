import { describe, expect, it } from 'vitest';
import { applyMoves, createCube, sameCube, getSlots, keyOf } from '../../core/cube';
import { randomScramble } from '../../core/scramble';
import { faceImage, SCAN_ORDER, INTERPRETATIONS } from '../geometry';
import { classifyStickers, guessLetter } from '../colors';
import { validateCube } from '../validate';
import { cubeFromCaptures } from '../scan';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

// What a phone camera might see: tinted light, brightness changes and noise.
const SEEN = {
  W: [205, 210, 200], Y: [215, 195, 60], G: [40, 150, 85],
  B: [35, 75, 160], R: [170, 35, 40], O: [225, 105, 45],
};
function photograph(letters, rand, tint) {
  return letters.map((l) => SEEN[l].map((v, i) => {
    const noisy = v * tint[i] * (0.85 + rand() * 0.25) + (rand() - 0.5) * 20;
    return Math.max(0, Math.min(255, Math.round(noisy)));
  }));
}

function scrambledCube(n, rand) {
  const moves = randomScramble(n * 10, rand).filter((m) => n > 2 || !m.startsWith('2'));
  return applyMoves(createCube(n), moves);
}

describe('scan geometry', () => {
  it('reads every slot exactly once over the six faces', () => {
    for (const n of [2, 3, 4, 5]) {
      const cube = createCube(n);
      const total = SCAN_ORDER.flatMap((f) => faceImage(cube, f));
      expect(total).toHaveLength(6 * n * n);
    }
  });

  it('shows the U face with the back at the top of the image', () => {
    const cube = createCube(3);
    // Paint the back row of U to recognise it.
    const idx = getSlots(3).index.get(keyOf([0, 2, -2], [0, 1, 0]));
    cube.colors[idx] = 'X';
    expect(faceImage(cube, 'U')[1]).toBe('X');
  });
});

describe('color classification', () => {
  it('guesses clean colors', () => {
    expect(guessLetter([230, 230, 230])).toBe('W');
    expect(guessLetter([200, 30, 30])).toBe('R');
    expect(guessLetter([240, 120, 20])).toBe('O');
    expect(guessLetter([230, 210, 30])).toBe('Y');
    expect(guessLetter([20, 150, 60])).toBe('G');
    expect(guessLetter([20, 60, 180])).toBe('B');
  });

  it('classifies a noisy, tinted photo set with n² of each color', () => {
    const rand = seeded(3);
    const letters = Array.from({ length: 54 }, (_, i) => ['W', 'Y', 'G', 'B', 'R', 'O'][i % 6]);
    const out = classifyStickers(photograph(letters, rand, [1.05, 0.95, 0.85]), 3);
    expect(out).toEqual(letters);
  });
});

describe('scanning a cube', () => {
  for (const n of [2, 3, 4, 5]) {
    it(`rebuilds scrambled ${n}×${n} cubes from photos, whichever way the user turned`, () => {
      const rand = seeded(10 + n);
      for (let trial = 0; trial < 12; trial++) {
        const cube = scrambledCube(n, rand);
        const order = INTERPRETATIONS[trial % 4];
        const tint = [1 + (rand() - 0.5) * 0.2, 1, 1 - rand() * 0.2];
        const captures = order.map((face) => photograph(faceImage(cube, face), rand, tint));
        const result = cubeFromCaptures(n, captures);
        expect(result.validation.ok).toBe(true);
        expect(sameCube(result.cube, cube)).toBe(true);
      }
    });
  }
});

describe('validation', () => {
  const swap = (cube, a, b) => {
    const c = { n: cube.n, colors: [...cube.colors] };
    [c.colors[a], c.colors[b]] = [c.colors[b], c.colors[a]];
    return c;
  };
  const slot = (pos, normal) => getSlots(3).index.get(keyOf(pos, normal));

  it('accepts reachable positions', () => {
    const rand = seeded(1);
    for (let i = 0; i < 50; i++) expect(validateCube(scrambledCube(3, rand)).ok).toBe(true);
    expect(validateCube(applyMoves(createCube(3), ['x', 'y'])).ok).toBe(true);
  });

  it('rejects wrong sticker counts', () => {
    const c = createCube(3);
    c.colors[0] = 'Y';
    expect(validateCube(c).errors[0].key).toBe('scan.err.count');
  });

  it('rejects a flipped edge', () => {
    const c = swap(createCube(3), slot([0, 2, 2], [0, 1, 0]), slot([0, 2, 2], [0, 0, 1]));
    expect(validateCube(c).errors[0].key).toBe('scan.err.flip');
  });

  it('rejects a twisted corner', () => {
    const c = createCube(3);
    const p = [2, 2, 2];
    const [a, b, d] = [slot(p, [1, 0, 0]), slot(p, [0, 1, 0]), slot(p, [0, 0, 1])];
    [c.colors[a], c.colors[b], c.colors[d]] = [c.colors[b], c.colors[d], c.colors[a]];
    expect(validateCube(c).errors[0].key).toBe('scan.err.twist');
  });

  it('rejects two swapped edges (parity)', () => {
    let c = createCube(3);
    c = swap(c, slot([0, 2, 2], [0, 1, 0]), slot([2, 2, 0], [0, 1, 0]));
    c = swap(c, slot([0, 2, 2], [0, 0, 1]), slot([2, 2, 0], [1, 0, 0]));
    expect(validateCube(c).errors[0].key).toBe('scan.err.parity');
  });

  it('rejects swapped centers on a 3×3', () => {
    let c = createCube(3);
    c = swap(c, slot([2, 0, 0], [1, 0, 0]), slot([-2, 0, 0], [-1, 0, 0]));
    expect(validateCube(c).errors[0].key).toBe('scan.err.centers');
  });
});
