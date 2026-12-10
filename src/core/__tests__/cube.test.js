import { describe, expect, it } from 'vitest';
import { applyMoves, colorAt, createCube, isSolved, sameCube } from '../cube';
import { invertMoves, parseAlgorithm } from '../notation';

const ALL = ['U', 'D', 'F', 'B', 'R', 'L', 'x', 'y', 'z'];

describe('cube model', () => {
  it('starts solved', () => {
    expect(isSolved(createCube(3))).toBe(true);
    expect(isSolved(createCube(2))).toBe(true);
    expect(isSolved(createCube(4))).toBe(true);
  });

  it.each(ALL)('%s four times is the identity', (m) => {
    for (const n of [2, 3, 4]) {
      const once = applyMoves(createCube(n), [m]);
      expect(sameCube(once, createCube(n))).toBe(false);
      expect(sameCube(applyMoves(createCube(n), [m, m, m, m]), createCube(n))).toBe(true);
    }
  });

  it('repeats the sexy move six times back to solved', () => {
    const six = Array(6).fill(parseAlgorithm("R U R' U'")).flat();
    expect(isSolved(applyMoves(createCube(3), six))).toBe(true);
  });

  it('follows the standard turn directions', () => {
    // R takes the front-right column up to the top face.
    const r = applyMoves(createCube(3), ['R']);
    expect(colorAt(r, [2, 2, 0], [0, 1, 0])).toBe('G');
    // U takes the front row to the left face.
    const u = applyMoves(createCube(3), ['U']);
    expect(colorAt(u, [-2, 2, 0], [-1, 0, 0])).toBe('G');
    // F takes the top row to the right face.
    const f = applyMoves(createCube(3), ['F']);
    expect(colorAt(f, [2, 0, 2], [1, 0, 0])).toBe('W');
    // x brings the front face to the top.
    const x = applyMoves(createCube(3), ['x']);
    expect(colorAt(x, [0, 2, 0], [0, 1, 0])).toBe('G');
  });

  it('undoes any sequence with its inverse', () => {
    const seq = parseAlgorithm("R U2 F' L D B2 x y' z2 R'");
    const cube = applyMoves(createCube(3), seq);
    expect(isSolved(cube)).toBe(false);
    expect(isSolved(applyMoves(cube, invertMoves(seq)))).toBe(true);
  });

  it('keeps faces uniform after whole-cube rotations', () => {
    expect(isSolved(applyMoves(createCube(3), ['x', 'y2', "z'"]))).toBe(true);
  });
});
