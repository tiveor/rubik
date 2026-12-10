// Random scrambles: face turns only, never the same face twice in a row.

const FACES = ['U', 'D', 'F', 'B', 'R', 'L'];
const SUFFIXES = ['', "'", '2'];

export function randomScramble(length = 20, random = Math.random) {
  const moves = [];
  let last = null;
  while (moves.length < length) {
    const face = FACES[Math.floor(random() * FACES.length)];
    if (face === last) continue;
    last = face;
    moves.push(face + SUFFIXES[Math.floor(random() * SUFFIXES.length)]);
  }
  return moves;
}
