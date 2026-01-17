import * as THREE from 'three';
import { CUBE_SIZE, SPACING, EPSILON } from './constants';

/**
 * Find cubies that match the layer being rotated
 * @param {THREE.Mesh[]} allCubies - All cube pieces
 * @param {Object} moveData - Move definition with axis and layer
 * @returns {THREE.Mesh[]} Matching cubies
 */
export function findActiveCubies(allCubies, moveData) {
  const activeCubies = [];

  allCubies.forEach(cubie => {
    const pos = cubie.position;
    let matches = false;

    if (moveData.axis === 'x') {
      if (Math.abs(pos.x - moveData.layer * (CUBE_SIZE + SPACING)) < EPSILON) {
        matches = true;
      }
    } else if (moveData.axis === 'y') {
      if (Math.abs(pos.y - moveData.layer * (CUBE_SIZE + SPACING)) < EPSILON) {
        matches = true;
      }
    } else if (moveData.axis === 'z') {
      if (Math.abs(pos.z - moveData.layer * (CUBE_SIZE + SPACING)) < EPSILON) {
        matches = true;
      }
    }

    if (matches) {
      activeCubies.push(cubie);
    }
  });

  return activeCubies;
}

/**
 * Animate a rotation of selected cubies
 * @param {Object} params - Animation parameters
 * @returns {Promise} Resolves when animation completes
 */
export function animateRotation({
  pivot,
  scene,
  activeCubies,
  moveData,
  duration
}) {
  return new Promise((resolve) => {
    // Reset pivot
    pivot.rotation.set(0, 0, 0);
    pivot.position.set(0, 0, 0);
    scene.add(pivot);

    // Attach cubies to pivot
    activeCubies.forEach(cubie => {
      pivot.attach(cubie);
    });

    const startRot = 0;
    const targetRot = moveData.angle;
    const startTime = Date.now();

    function animate() {
      const now = Date.now();
      let progress = (now - startTime) / duration;
      if (progress > 1) progress = 1;

      const currentAngle = startRot + (targetRot - startRot) * progress;

      if (moveData.axis === 'x') pivot.rotation.x = currentAngle;
      if (moveData.axis === 'y') pivot.rotation.y = currentAngle;
      if (moveData.axis === 'z') pivot.rotation.z = currentAngle;

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        // Cleanup: detach from pivot and snap to grid
        activeCubies.forEach(cubie => {
          scene.attach(cubie);

          // Round positions to prevent drift
          cubie.position.x = Math.round(cubie.position.x / (CUBE_SIZE + SPACING)) * (CUBE_SIZE + SPACING);
          cubie.position.y = Math.round(cubie.position.y / (CUBE_SIZE + SPACING)) * (CUBE_SIZE + SPACING);
          cubie.position.z = Math.round(cubie.position.z / (CUBE_SIZE + SPACING)) * (CUBE_SIZE + SPACING);

          // Round rotations
          cubie.rotation.x = Math.round(cubie.rotation.x / (Math.PI / 2)) * (Math.PI / 2);
          cubie.rotation.y = Math.round(cubie.rotation.y / (Math.PI / 2)) * (Math.PI / 2);
          cubie.rotation.z = Math.round(cubie.rotation.z / (Math.PI / 2)) * (Math.PI / 2);

          cubie.updateMatrixWorld();
        });

        resolve();
      }
    }

    animate();
  });
}

/**
 * Generate inverse move notation
 * @param {string} move - Original move notation
 * @returns {string} Inverted move notation
 */
export function invertMove(move) {
  if (move.endsWith("'")) {
    return move[0];
  } else {
    return move + "'";
  }
}
