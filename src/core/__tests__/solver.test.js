import { describe, expect, it } from 'vitest';
import { applyMoves, createCube, isSolved } from '../cube';
import { solve, stageOf } from '../solver';
import { randomScramble } from '../scramble';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('solver', () => {
  it('returns no stages for a solved cube', () => {
    expect(solve(createCube(3))).toEqual([]);
  });

  it('solves 500 random scrambles, every stage finishing its own goal', () => {
    const rand = seeded(42);
    let slowest = 0;
    for (let i = 0; i < 500; i++) {
      const scrambled = applyMoves(createCube(3), randomScramble(25, rand));
      const t0 = performance.now();
      const stages = solve(scrambled);
      slowest = Math.max(slowest, performance.now() - t0);
      let cube = scrambled;
      for (const { stage, moves } of stages) {
        expect(stageOf(cube)).toBe(stage);
        cube = applyMoves(cube, moves);
        expect(stageOf(cube)).not.toBe(stage);
      }
      expect(isSolved(cube)).toBe(true);
    }
    expect(slowest).toBeLessThan(250);
  });

  it('solves positions reached with whole-cube rotations', () => {
    const rand = seeded(7);
    for (let i = 0; i < 50; i++) {
      const moves = [...randomScramble(20, rand), ['x', 'y', 'z', "x'", 'z2'][i % 5]];
      const scrambled = applyMoves(createCube(3), moves);
      const stages = solve(scrambled);
      expect(isSolved(applyMoves(scrambled, stages.flatMap((s) => s.moves)))).toBe(true);
    }
  });
});
