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
