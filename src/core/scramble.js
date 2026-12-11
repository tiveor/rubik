// Random scrambles, never turning the same face twice in a row. Cubes up to
// 3×3 use face turns only; bigger cubes also get inner (2R) and wide (Rw, 3Rw)
// turns so every layer gets mixed.

const FACES = ['U', 'D', 'F', 'B', 'R', 'L'];
const SUFFIXES = ['', "'", '2'];

/** Turnable layer groups of a face on an n×n: R, 2R … and Rw, 3Rw … (never the whole cube). */
function layerVariants(face, n) {
  const out = [face];
  for (let d = 2; d < n; d++) out.push(`${d}${face}`);
  for (let d = 2; d <= Math.floor(n / 2); d++) out.push(d === 2 ? `${face}w` : `${d}${face}w`);
  return out;
}

export function randomScramble(length = 20, random = Math.random, n = 3) {
  const moves = [];
  let last = null;
  while (moves.length < length) {
    const face = FACES[Math.floor(random() * FACES.length)];
    if (face === last) continue;
    last = face;
    let base = face;
    if (n > 3) {
      const variants = layerVariants(face, n);
      base = variants[Math.floor(random() * variants.length)];
    }
    moves.push(base + SUFFIXES[Math.floor(random() * SUFFIXES.length)]);
  }
  return moves;
}
