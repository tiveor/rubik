// Sticker color reading: sRGB samples → CIELAB, a quick per-sticker guess for
// the live preview, and a final classification of all stickers together.

export const LETTERS = ['W', 'Y', 'G', 'B', 'R', 'O'];

// Typical camera readings of each sticker color, in sRGB.
const PALETTE = {
  W: [225, 225, 220],
  Y: [220, 200, 40],
  G: [30, 160, 80],
  B: [20, 70, 170],
  R: [185, 25, 35],
  O: [240, 110, 30],
};

function linear(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/** sRGB [0..255] → CIELAB (D65). */
export function rgbToLab([r8, g8, b8]) {
  const r = linear(r8);
  const g = linear(g8);
  const b = linear(b8);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

const PALETTE_LAB = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, rgbToLab(v)]));

/** Hue-based guess for one sticker, used while the camera is live. */
export function guessLetter([r, g, b]) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const v = max / 255;
  const s = max === 0 ? 0 : (max - min) / max;
  if (s < 0.28 && v > 0.45) return 'W';
  let h;
  if (max === min) h = 0;
  else if (max === r) h = (60 * ((g - b) / (max - min)) + 360) % 360;
  else if (max === g) h = 60 * ((b - r) / (max - min)) + 120;
  else h = 60 * ((r - g) / (max - min)) + 240;
  if (h < 12 || h >= 330) return 'R';
  if (h < 40) return 'O';
  if (h < 75) return 'Y';
  if (h < 170) return 'G';
  if (h < 270) return 'B';
  return 'R';
}

function permutations(items) {
  if (items.length <= 1) return [items];
  return items.flatMap((x, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((p) => [x, ...p]));
}

/** Assigns every sample to a cluster so each cluster gets exactly `capacity` samples. */
function balancedAssign(labs, means, capacity) {
  const pairs = [];
  labs.forEach((lab, i) => means.forEach((m, k) => pairs.push([dist2(lab, m), i, k])));
  pairs.sort((a, b) => a[0] - b[0]);
  const out = new Array(labs.length).fill(-1);
  const counts = new Array(means.length).fill(0);
  let left = labs.length;
  for (const [, i, k] of pairs) {
    if (out[i] !== -1 || counts[k] >= capacity) continue;
    out[i] = k;
    counts[k] += 1;
    if (--left === 0) break;
  }
  return out;
}

/**
 * Classifies all 6·n² stickers at once into the six colors, n² each.
 * `samples` is an array of sRGB triples; `anchors` optionally lists sample
 * indices known to be different colors (the six fixed centers of an odd cube),
 * used as the starting cluster centers. Returns color letters.
 */
export function classifyStickers(samples, n, anchors = null) {
  const labs = samples.map(rgbToLab);
  const capacity = n * n;
  let means = anchors ? anchors.map((i) => labs[i]) : LETTERS.map((l) => PALETTE_LAB[l]);

  let assign = [];
  for (let iter = 0; iter < 6; iter++) {
    assign = balancedAssign(labs, means, capacity);
    means = means.map((m, k) => {
      const members = labs.filter((_, i) => assign[i] === k);
      if (!members.length) return m;
      return [0, 1, 2].map((d) => members.reduce((s, v) => s + v[d], 0) / members.length);
    });
  }

  // Name the clusters: the matching to palette colors with the smallest total distance.
  let best = null;
  for (const perm of permutations(LETTERS)) {
    const cost = perm.reduce((s, letter, k) => s + dist2(means[k], PALETTE_LAB[letter]), 0);
    if (!best || cost < best.cost) best = { cost, perm };
  }
  return assign.map((k) => best.perm[k]);
}
