// Move notation for N×N cubes.
//   Face turns:   U D F B R L          (outer layer)
//   Inner layer:  2R, 3U …             (only layer k, counted from that face)
//   Wide turns:   Rw (= 2Rw), 3Rw …    (layers 1..k from that face)
//   Rotations:    x y z                (whole cube)
// Suffix: none = clockwise, ' = counter-clockwise, 2 = half turn.

const MOVE_RE = /^(?:(\d+)?([UDFBRL])(w)?|([xyz]))(2|')?$/;

export const FACES = ['U', 'D', 'F', 'B', 'R', 'L'];
export const ROTATIONS = ['x', 'y', 'z'];

// Axis, side (+1 / -1, 0 = whole cube) and the quarter-turn sign of a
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

/**
 * Parses a move into { base, face, amount, axis, side, quarters, depths }.
 * base is the move without its suffix ("2R", "Rw", "x"); depths lists the
 * layers turned, 1 = outer (null for whole-cube rotations); quarters is -1, 1 or 2.
 */
export function parseMove(move) {
  const m = MOVE_RE.exec(move);
  if (!m) throw new Error(`Invalid move: ${move}`);
  const [, prefix, faceLetter, wide, rotation, suffix] = m;
  const face = faceLetter || rotation;
  const amount = suffix === '2' ? 2 : suffix === "'" ? -1 : 1;
  const { axis, side, sign } = BASE[face];
  const quarters = amount === 2 ? 2 : sign * amount;

  let depths = null;
  let base = face;
  if (!rotation) {
    const k = prefix ? Number(prefix) : wide ? 2 : 1;
    if (k < 1) throw new Error(`Invalid move: ${move}`);
    depths = wide ? Array.from({ length: k }, (_, i) => i + 1) : [k];
    base = wide ? (k === 2 ? `${face}w` : `${k}${face}w`) : k === 1 ? face : `${k}${face}`;
  }
  return { base, face, amount, axis, side, quarters, depths };
}

export function formatMove(base, amount) {
  const a = ((amount % 4) + 4) % 4;
  if (a === 0) return null;
  if (a === 1) return base;
  if (a === 2) return `${base}2`;
  return `${base}'`;
}

export function invertMove(move) {
  const { base, amount } = parseMove(move);
  return formatMove(base, -amount);
}

export function invertMoves(moves) {
  return [...moves].reverse().map(invertMove);
}

/** Splits "R U R' U'" into an array of moves. */
export function parseAlgorithm(text) {
  return text.trim().split(/\s+/).filter(Boolean);
}

/** Merges consecutive turns of the same layers: U U -> U2, U U' -> nothing. */
export function simplifyMoves(moves) {
  const out = [];
  for (const move of moves) {
    const { base, amount } = parseMove(move);
    const last = out.length ? parseMove(out[out.length - 1]) : null;
    if (last && last.base === base) {
      out.pop();
      const merged = formatMove(base, last.amount + amount);
      if (merged) out.push(merged);
    } else {
      out.push(formatMove(base, amount));
    }
  }
  return out;
}

/** The deepest layer a move turns, 1 = outer; 0 for whole-cube rotations. */
export function maxDepth(move) {
  const { depths } = parseMove(move);
  return depths ? Math.max(...depths) : 0;
}
