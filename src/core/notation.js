// Move notation: face turns (U D F B R L) and whole-cube rotations (x y z),
// each with an optional suffix: none = clockwise, ' = counter-clockwise, 2 = half turn.

const MOVE_RE = /^([UDFBRLxyz])(2|')?$/;

export const FACES = ['U', 'D', 'F', 'B', 'R', 'L'];
export const ROTATIONS = ['x', 'y', 'z'];

// Axis, layer side (+1 / -1, 0 = whole cube) and the quarter-turn sign of a
// clockwise turn, using the right-hand rule. Clockwise is seen from the face;
// rotations follow R (x), U (y) and F (z).
const BASE = {
  R: { axis: 0, side: 1, sign: -1 },
  L: { axis: 0, side: -1, sign: 1 },
  U: { axis: 1, side: 1, sign: -1 },
  D: { axis: 1, side: -1, sign: 1 },
  F: { axis: 2, side: 1, sign: -1 },
  B: { axis: 2, side: -1, sign: 1 },
  x: { axis: 0, side: 0, sign: -1 },
  y: { axis: 1, side: 0, sign: -1 },
  z: { axis: 2, side: 0, sign: -1 },
};

export function isValidMove(move) {
  return MOVE_RE.test(move);
}

/** Parses a move into { face, amount, axis, side, quarters }. quarters is -1, 1 or 2. */
export function parseMove(move) {
  const m = MOVE_RE.exec(move);
  if (!m) throw new Error(`Invalid move: ${move}`);
  const face = m[1];
  const amount = m[2] === '2' ? 2 : m[2] === "'" ? -1 : 1;
  const { axis, side, sign } = BASE[face];
  const quarters = amount === 2 ? 2 : sign * amount;
  return { face, amount, axis, side, quarters };
}

export function formatMove(face, amount) {
  const a = ((amount % 4) + 4) % 4;
  if (a === 0) return null;
  if (a === 1) return face;
  if (a === 2) return `${face}2`;
  return `${face}'`;
}

export function invertMove(move) {
  const { face, amount } = parseMove(move);
  return formatMove(face, -amount);
}

export function invertMoves(moves) {
  return [...moves].reverse().map(invertMove);
}

/** Splits "R U R' U'" into an array of moves. */
export function parseAlgorithm(text) {
  return text.trim().split(/\s+/).filter(Boolean);
}

/** Merges consecutive turns of the same face: U U -> U2, U U' -> nothing. */
export function simplifyMoves(moves) {
  const out = [];
  for (const move of moves) {
    const { face, amount } = parseMove(move);
    const last = out.length ? parseMove(out[out.length - 1]) : null;
    if (last && last.face === face) {
      out.pop();
      const merged = formatMove(face, last.amount + amount);
      if (merged) out.push(merged);
    } else {
      out.push(formatMove(face, amount));
    }
  }
  return out;
}
