import * as THREE from 'three';
import { CUBE_SIZE, SPACING, COLORS } from './constants';
import { getCubies } from '../core/solver/pieces';
import { getSlots } from '../core/cube';

// Hex color of each model color letter.
export const STICKER_HEX = {
  W: COLORS.U,
  Y: COLORS.D,
  G: COLORS.F,
  B: COLORS.B,
  R: COLORS.R,
  O: COLORS.L,
};

/** Distance between neighbouring cubie centers, so any N×N has the size of the 3×3. */
export function unitFor(n) {
  return ((CUBE_SIZE + SPACING) * 3) / n;
}

/** Model coordinate (doubled: -(n-1)..(n-1)) of a world position on one axis. */
export function toGrid(value, n) {
  return Math.round((2 * value) / unitFor(n));
}

// Box material order: +x, -x, +y, -y, +z, -z.
const NORMAL_ORDER = ['1,0,0', '-1,0,0', '0,1,0', '0,-1,0', '0,0,1', '0,0,-1'];

/**
 * Builds the cubies of a cube model, with every sticker colored as in the model.
 * @param {THREE.Scene} scene - The Three.js scene
 * @param {{ n: number, colors: string[] }} model - Cube state
 * @returns {THREE.Mesh[]} Array of cubie meshes
 */
export function createRubiksCube(scene, model) {
  const { n } = model;
  const { slots } = getSlots(n);
  const unit = unitFor(n);
  const size = (CUBE_SIZE * 3) / n;
  const geometry = new THREE.BoxGeometry(size, size, size);
  const cubies = [];

  for (const piece of getCubies(n)) {
    const colorByNormal = {};
    piece.slots.forEach((i) => {
      colorByNormal[slots[i].normal.join(',')] = model.colors[i];
    });
    const materials = NORMAL_ORDER.map((key) => new THREE.MeshStandardMaterial({
      color: colorByNormal[key] ? STICKER_HEX[colorByNormal[key]] : COLORS.base,
      roughness: 0.45,
      metalness: 0,
    }));
    const cubie = new THREE.Mesh(geometry, materials);
    cubie.position.set(...piece.pos.map((c) => (c / 2) * unit));
    cubie.userData = { isCubie: true, n };
    scene.add(cubie);
    cubies.push(cubie);
  }

  return cubies;
}

/**
 * Removes all cubies from the scene
 * @param {THREE.Scene} scene - The Three.js scene
 * @param {THREE.Mesh[]} cubies - Array of cubie meshes
 */
export function clearCubies(scene, cubies) {
  const geometries = new Set();
  cubies.forEach(cubie => {
    scene.remove(cubie);
    cubie.userData.disposed = true;
    geometries.add(cubie.geometry);
    cubie.material.forEach(mat => mat.dispose());
  });
  geometries.forEach((g) => g.dispose());
}
