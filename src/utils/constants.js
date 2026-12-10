import { parseMove } from '../core/notation';

// Cube Configuration
export const CUBE_SIZE = 1;
export const SPACING = 0.05;
export const ANIMATION_SPEED = 300; // ms per 90 degree turn

// Standard Rubik's Cube Colors
export const COLORS = {
  base: 0x111111, // Internal black plastic
  R: 0xb90000,    // Red (Right face)
  L: 0xff5900,    // Orange (Left face)
  U: 0xffffff,    // White (Up face)
  D: 0xffd500,    // Yellow (Down face)
  F: 0x009b48,    // Green (Front face)
  B: 0x0045ad     // Blue (Back face)
};

// Move animation data from notation: axis, layer (+1 / -1, 0 = whole cube)
// and the angle, using the same right-hand rule as the cube model.
const AXES = ['x', 'y', 'z'];

export function moveData(notation) {
  const { axis, side, quarters } = parseMove(notation);
  return { axis: AXES[axis], layer: side, angle: (quarters * Math.PI) / 2 };
}

// Epsilon for floating point comparisons
export const EPSILON = 0.1;
