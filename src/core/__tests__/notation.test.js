import { describe, expect, it } from 'vitest';
import { invertMove, invertMoves, parseMove, simplifyMoves } from '../notation';

describe('notation', () => {
  it('parses face turns and rotations', () => {
    expect(parseMove("R'")).toMatchObject({ face: 'R', amount: -1 });
    expect(parseMove('U2')).toMatchObject({ face: 'U', amount: 2, quarters: 2 });
    expect(parseMove('x')).toMatchObject({ face: 'x', side: 0 });
    expect(() => parseMove('Q')).toThrow();
  });

  it('inverts moves and sequences', () => {
    expect(invertMove('R')).toBe("R'");
    expect(invertMove("R'")).toBe('R');
    expect(invertMove('R2')).toBe('R2');
    expect(invertMoves(['R', "U'", 'F2'])).toEqual(['F2', 'U', "R'"]);
  });

  it('merges consecutive turns of the same face', () => {
    expect(simplifyMoves(['U', 'U'])).toEqual(['U2']);
    expect(simplifyMoves(['U', "U'"])).toEqual([]);
    expect(simplifyMoves(['R', 'U', "U'", 'R'])).toEqual(['R2']);
    expect(simplifyMoves(['U2', 'U'])).toEqual(["U'"]);
  });
});

describe('big-cube notation', () => {
  it('parses inner and wide turns', () => {
    expect(parseMove('2R')).toMatchObject({ base: '2R', depths: [2] });
    expect(parseMove("Rw'")).toMatchObject({ base: 'Rw', depths: [1, 2], amount: -1 });
    expect(parseMove('2Rw')).toMatchObject({ base: 'Rw', depths: [1, 2] });
    expect(parseMove('3Uw2')).toMatchObject({ base: '3Uw', depths: [1, 2, 3], amount: 2 });
    expect(parseMove('x').depths).toBe(null);
  });

  it('inverts and merges by layer', () => {
    expect(invertMove('2R')).toBe("2R'");
    expect(simplifyMoves(['2R', '2R'])).toEqual(['2R2']);
    expect(simplifyMoves(['R', '2R'])).toEqual(['R', '2R']);
  });
});
