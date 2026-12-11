import { describe, expect, it } from 'vitest';
import { applyMoves, createCube, isSolved } from '../cube';
import { parseAlgorithm, parseMove } from '../notation';
import { solve, stageOf, PARITY_ALGORITHMS, STAGE_ORDERS } from '../solver';
import { randomScramble } from '../scramble';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Solves, checks the stage contract and returns timing and move counts. */
function check(scrambled) {
  const t0 = performance.now();
  const stages = solve(scrambled);
  const ms = performance.now() - t0;
  let cube = scrambled;
  const order = STAGE_ORDERS[scrambled.n];
  let lastIndex = -1;
  for (const { stage, moves } of stages) {
    expect(order).toContain(stage);
    expect(stageOf(cube)).toBe(stage);
    cube = applyMoves(cube, moves);
    expect(stageOf(cube)).not.toBe(stage);
    const index = order.indexOf(stage);
    expect(index).toBeGreaterThan(lastIndex);
    lastIndex = index;
  }
  expect(isSolved(cube)).toBe(true);
  expect(stageOf(cube)).toBe('solved');
  return { ms, moves: stages.reduce((sum, s) => sum + s.moves.length, 0), stages };
}

const stats = (runs) => {
  const moves = runs.map((r) => r.moves).sort((a, b) => a - b);
  return {
    slowestMs: Math.round(Math.max(...runs.map((r) => r.ms))),
    medianMoves: moves[Math.floor(moves.length / 2)],
    maxMoves: moves[moves.length - 1],
  };
};

describe.each([2, 4, 5])('size %i', (n) => {
  it('returns no stages for a solved cube', () => {
    expect(solve(createCube(n))).toEqual([]);
    expect(stageOf(createCube(n))).toBe('solved');
  });
});

describe('2×2 solver', () => {
  it('solves 300 random scrambles, every stage finishing its own goal', () => {
    const rand = seeded(2);
    const runs = [];
    for (let i = 0; i < 300; i++) runs.push(check(applyMoves(createCube(2), randomScramble(15, rand, 2))));
    const s = stats(runs);
    console.log('2×2', s);
    expect(s.slowestMs).toBeLessThan(250);
  });

  it('uses only outer face turns and rotations', () => {
    const rand = seeded(3);
    for (let i = 0; i < 20; i++) {
      const { stages } = check(applyMoves(createCube(2), randomScramble(15, rand, 2)));
      for (const m of stages.flatMap((s) => s.moves)) {
        const { depths } = parseMove(m);
        expect(depths === null || (depths.length === 1 && depths[0] === 1)).toBe(true);
      }
    }
  });
});

describe.each([
  { n: 4, count: 100 },
  { n: 5, count: 100 },
])('size $n solver', ({ n, count }) => {
  it(`solves ${count} random scrambles, every stage finishing its own goal, each under 1 s`, () => {
    const rand = seeded(n * 11);
    const runs = [];
    for (let i = 0; i < count; i++) runs.push(check(applyMoves(createCube(n), randomScramble(40, rand, n))));
    const s = stats(runs);
    console.log(`${n}×${n}`, s);
    expect(s.slowestMs).toBeLessThan(1000);
  });
});

describe('positions reached with whole-cube rotations', () => {
  it.each([2, 4, 5])('size %i', (n) => {
    const rand = seeded(100 + n);
    for (let i = 0; i < 10; i++) {
      const moves = [...randomScramble(30, rand, n), ['x', 'y', 'z', "x'", 'z2'][i % 5]];
      check(applyMoves(createCube(n), moves));
    }
  });
});

describe('4×4 parity stages', () => {
  it('sees both parity stages across the scrambles', () => {
    const rand = seeded(44);
    const seen = new Set();
    for (let i = 0; i < 40; i++) {
      check(applyMoves(createCube(4), randomScramble(40, rand, 4))).stages.forEach((s) => seen.add(s.stage));
    }
    expect(seen.has('parityOLL')).toBe(true);
    expect(seen.has('parityPLL')).toBe(true);
  });
});

describe('stageOf from mid-solve positions', () => {
  it.each([2, 4, 5])('size %i: a few extra turns after any stage still solve', (n) => {
    const rand = seeded(500 + n);
    for (let i = 0; i < 8; i++) {
      const scrambled = applyMoves(createCube(n), randomScramble(30, rand, n));
      const stages = solve(scrambled);
      const cut = Math.floor(rand() * stages.length);
      const mid = applyMoves(scrambled, stages.slice(0, cut).flatMap((s) => s.moves));
      check(applyMoves(mid, randomScramble(2, rand, n)));
    }
  });
});

describe('randomScramble', () => {
  it('keeps 3×3 scrambles to face turns', () => {
    const moves = randomScramble(50, seeded(1));
    expect(moves.every((m) => /^[UDFBRL](2|')?$/.test(m))).toBe(true);
  });

  it('mixes inner and wide turns into big-cube scrambles', () => {
    const moves = randomScramble(200, seeded(1), 5);
    expect(moves.some((m) => /^\d[UDFBRL](2|')?$/.test(m))).toBe(true);
    expect(moves.some((m) => /w/.test(m))).toBe(true);
    expect(moves.every((m) => parseMove(m))).toBeTruthy();
  });
});

describe('parity cases', () => {
  // Yellow on top, then a parity algorithm on an otherwise solved cube.
  const parityCube = (n, alg) => applyMoves(createCube(n), ['x2', ...parseAlgorithm(alg)]);

  it('4×4: a single flipped last-layer edge is OLL parity', () => {
    const cube = parityCube(4, PARITY_ALGORITHMS.ollParity);
    expect(stageOf(cube)).toBe('parityOLL');
    expect(check(cube).stages[0].stage).toBe('parityOLL');
  });

  it('4×4: two swapped last-layer edges are PLL parity', () => {
    const cube = parityCube(4, PARITY_ALGORITHMS.pllParity);
    expect(stageOf(cube)).toBe('parityPLL');
    expect(check(cube).stages.map((s) => s.stage)).toEqual(['parityPLL']);
  });

  it('5×5: two swapped wings are fixed inside edge pairing', () => {
    const cube = parityCube(5, PARITY_ALGORITHMS.ollParity);
    expect(stageOf(cube)).toBe('edgePairing');
    expect(check(cube).stages.map((s) => s.stage)).toEqual(['edgePairing']);
  });
});
