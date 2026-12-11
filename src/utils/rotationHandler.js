import { unitFor, toGrid } from './cubeCreator';

const AXES = ['x', 'y', 'z'];

/**
 * Find the cubies in the layers a move turns.
 * @param {THREE.Mesh[]} allCubies - All cube pieces
 * @param {Object} moveData - { axis, side, depths } from moveData()
 * @param {number} n - Cube size
 * @returns {THREE.Mesh[]} Matching cubies
 */
export function findActiveCubies(allCubies, moveData, n) {
  if (moveData.side === 0) return [...allCubies];
  return allCubies.filter((cubie) => {
    const c = toGrid(cubie.position[moveData.axis], n);
    const depth = (n - 1 - moveData.side * c) / 2 + 1;
    return moveData.depths.includes(depth);
  });
}

/**
 * Animate a rotation of selected cubies
 * @param {Object} params - Animation parameters
 * @returns {Promise} Resolves when animation completes
 */
export function animateRotation({ pivot, scene, activeCubies, moveData, duration, n }) {
  return new Promise((resolve) => {
    pivot.rotation.set(0, 0, 0);
    pivot.position.set(0, 0, 0);
    scene.add(pivot);
    activeCubies.forEach((cubie) => pivot.attach(cubie));

    const targetRot = moveData.angle;
    const startTime = performance.now();
    const half = unitFor(n) / 2;

    function animate() {
      let progress = (performance.now() - startTime) / duration;
      if (progress > 1) progress = 1;
      // Ease in-out so turns start and stop softly.
      const eased = progress < 0.5 ? 2 * progress * progress : 1 - (-2 * progress + 2) ** 2 / 2;
      pivot.rotation[moveData.axis] = targetRot * eased;

      if (progress < 1) {
        requestAnimationFrame(animate);
        return;
      }
      // Detach from the pivot and snap to the grid to prevent drift.
      activeCubies.forEach((cubie) => {
        // A cube rebuilt mid-turn leaves its old cubies on the pivot: drop them.
        if (cubie.userData.disposed) {
          pivot.remove(cubie);
          return;
        }
        scene.attach(cubie);
        AXES.forEach((a) => {
          cubie.position[a] = toGrid(cubie.position[a], n) * half;
          cubie.rotation[a] = Math.round(cubie.rotation[a] / (Math.PI / 2)) * (Math.PI / 2);
        });
        cubie.updateMatrixWorld();
      });
      resolve();
    }

    animate();
  });
}

/**
 * Dims every cubie except the ones at the given positions.
 * @param {THREE.Mesh[]} cubies - All cube pieces
 * @param {number[][] | null} positions - Model positions (doubled coordinates); null clears
 * @param {number} n - Cube size
 */
export function setHighlight(cubies, positions, n) {
  const keys = positions ? new Set(positions.map((p) => p.join(','))) : null;
  cubies.forEach((cubie) => {
    const k = AXES.map((a) => toGrid(cubie.position[a], n)).join(',');
    const dim = keys !== null && !keys.has(k);
    cubie.material.forEach((mat) => {
      if (!mat.userData.baseColor) mat.userData.baseColor = mat.color.clone();
      mat.color.copy(mat.userData.baseColor);
      if (dim) mat.color.multiplyScalar(0.22);
    });
  });
}
