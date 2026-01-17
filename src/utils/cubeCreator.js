import * as THREE from 'three';
import { CUBE_SIZE, SPACING, COLORS } from './constants';

/**
 * Creates the Rubik's Cube with all 27 cubies
 * @param {THREE.Scene} scene - The Three.js scene
 * @returns {THREE.Mesh[]} Array of cubie meshes
 */
export function createRubiksCube(scene) {
  const cubies = [];
  const geometry = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);

  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        // Create materials for each face
        // Order: Right(x+), Left(x-), Top(y+), Bottom(y-), Front(z+), Back(z-)
        const materials = [
          new THREE.MeshStandardMaterial({ 
            color: x === 1 ? COLORS.R : COLORS.base, 
            roughness: 0.2,
            metalness: 0.1
          }),
          new THREE.MeshStandardMaterial({ 
            color: x === -1 ? COLORS.L : COLORS.base, 
            roughness: 0.2,
            metalness: 0.1
          }),
          new THREE.MeshStandardMaterial({ 
            color: y === 1 ? COLORS.U : COLORS.base, 
            roughness: 0.2,
            metalness: 0.1
          }),
          new THREE.MeshStandardMaterial({ 
            color: y === -1 ? COLORS.D : COLORS.base, 
            roughness: 0.2,
            metalness: 0.1
          }),
          new THREE.MeshStandardMaterial({ 
            color: z === 1 ? COLORS.F : COLORS.base, 
            roughness: 0.2,
            metalness: 0.1
          }),
          new THREE.MeshStandardMaterial({ 
            color: z === -1 ? COLORS.B : COLORS.base, 
            roughness: 0.2,
            metalness: 0.1
          }),
        ];

        const cubie = new THREE.Mesh(geometry, materials);

        // Position with spacing
        cubie.position.set(
          x * (CUBE_SIZE + SPACING),
          y * (CUBE_SIZE + SPACING),
          z * (CUBE_SIZE + SPACING)
        );

        cubie.userData = { isCubie: true };

        scene.add(cubie);
        cubies.push(cubie);
      }
    }
  }

  return cubies;
}

/**
 * Removes all cubies from the scene
 * @param {THREE.Scene} scene - The Three.js scene
 * @param {THREE.Mesh[]} cubies - Array of cubie meshes
 */
export function clearCubies(scene, cubies) {
  cubies.forEach(cubie => {
    scene.remove(cubie);
    cubie.geometry.dispose();
    cubie.material.forEach(mat => mat.dispose());
  });
}
