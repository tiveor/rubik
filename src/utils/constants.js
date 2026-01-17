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

// Move Definitions
// Each move defines the axis, layer, and rotation angle
export const MOVES = {
  'R':  { axis: 'x', layer: 1,  angle: -Math.PI/2 },  // Right Face Clockwise
  "R'": { axis: 'x', layer: 1,  angle: Math.PI/2 },   // Right Face Counter-clockwise
  'L':  { axis: 'x', layer: -1, angle: Math.PI/2 },   // Left Face Clockwise
  "L'": { axis: 'x', layer: -1, angle: -Math.PI/2 },  // Left Face Counter-clockwise
  'U':  { axis: 'y', layer: 1,  angle: -Math.PI/2 },  // Up Face Clockwise
  "U'": { axis: 'y', layer: 1,  angle: Math.PI/2 },   // Up Face Counter-clockwise
  'D':  { axis: 'y', layer: -1, angle: Math.PI/2 },   // Down Face Clockwise
  "D'": { axis: 'y', layer: -1, angle: -Math.PI/2 },  // Down Face Counter-clockwise
  'F':  { axis: 'z', layer: 1,  angle: -Math.PI/2 },  // Front Face Clockwise
  "F'": { axis: 'z', layer: 1,  angle: Math.PI/2 },   // Front Face Counter-clockwise
  'B':  { axis: 'z', layer: -1, angle: Math.PI/2 },   // Back Face Clockwise
  "B'": { axis: 'z', layer: -1, angle: -Math.PI/2 },  // Back Face Counter-clockwise
};

// Available move notations
export const MOVE_NOTATIONS = Object.keys(MOVES);

// Epsilon for floating point comparisons
export const EPSILON = 0.1;
