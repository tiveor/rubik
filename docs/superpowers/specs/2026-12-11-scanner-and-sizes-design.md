# Camera scanner and 2×2 to 5×5: design

Date: 2026-12-11 · Status: approved by Alvaro ("todo completo", publish when done)

## Goals

1. Copy the exact state of a physical cube with the camera and keep solving
   it in the app (Learn or Solve).
2. Support 2×2, 3×3, 4×4 and 5×5: show, turn, scramble, solve and teach.

## Notation and model

Inner and wide turns: `2R` (layer 2 only), `Rw` (layers 1–2), `3Rw`
(layers 1–3). The sticker model applies a move to the layers listed by
depth from the turning face. The 3D cube is built from the model at any
size (all sizes keep the 3×3's overall size) and a test checks, sticker by
sticker, that the scene matches the model after random turns on every size.

## Scanner

- Six steps: a first face, three quarter turns of the whole cube, back to
  the first face and tip it so the top faces the camera, then half a turn
  for the bottom. Instructions say "the same way" rather than left/right,
  because the four ways a user may follow them (turning left or right,
  tipping toward or away) are all tried and the one giving a valid cube wins.
- Sampling: the central half of each grid cell of a 320 px frame, averaged
  over the last three samples. The preview is mirrored for front cameras;
  samples are not.
- Classification: CIELAB, balanced clustering with exactly n² stickers per
  color (seeded with the fixed centers on odd cubes), clusters named by the
  closest palette match.
- Review: unfolded cube; pick a color and tap a sticker to fix it. Without a
  camera (or permission) the same painter opens with the current cube.
- Validation: counts, standard color scheme (odd cubes), real corners,
  corner twist, and on the 3×3 real edges, edge flip and permutation parity.
  Then a real solve must succeed before "Use this cube" is enabled.
- Privacy: video never leaves the device.

## Solvers

- 2×2: beginner method on corners (`orient`, `firstLayer`, `flip`,
  `yellowFace`, `yellowCornersPosition`).
- 4×4 / 5×5: reduction (`centers`, `edgePairing`), then the 3×3 stages on
  the reduced cube, with `parityOLL` / `parityPLL` on the 4×4.
- Stage texts are bilingual and can have size-specific variants
  (`stage.<name>.goal.n2`).

## Testing

Unit tests for notation, model, scene sync, scan geometry/colors/validation,
and scanning scrambled cubes of every size from noisy, tinted synthetic
photos taken in each of the four turning orders. Solver tests per size.
Browser check with a fake camera stream.
