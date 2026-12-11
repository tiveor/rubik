// The 3D cubies and the cube model must always show the same stickers.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createRubiksCube, toGrid, STICKER_HEX } from '../cubeCreator';
import { animateRotation, findActiveCubies } from '../rotationHandler';
import { moveData, COLORS } from '../constants';
import { applyMoves, colorAt, createCube } from '../../core/cube';

const LOCAL_NORMALS = [
  [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
];
const LETTER_OF_HEX = Object.fromEntries(Object.entries(STICKER_HEX).map(([k, v]) => [v, k]));

function stickersFromScene(cubies, n) {
  const out = [];
  for (const cubie of cubies) {
    const pos = ['x', 'y', 'z'].map((a) => toGrid(cubie.position[a], n));
    cubie.material.forEach((mat, i) => {
      const hex = mat.color.getHex();
      if (hex === new THREE.Color(COLORS.base).getHex()) return;
      const nrm = new THREE.Vector3(...LOCAL_NORMALS[i]).applyQuaternion(cubie.quaternion);
      out.push({ pos, normal: [nrm.x, nrm.y, nrm.z].map(Math.round).map((c) => c + 0), color: LETTER_OF_HEX[hex] });
    });
  }
  return out;
}

const MOVES = {
  2: ['U', "R'", 'F2', 'x', "y'", 'L', 'D', 'B2'],
  3: ['U', "R'", 'F2', 'x', '2R', "y'", 'L', "D'", 'B2', 'z'],
  4: ['U', "Rw'", '2F', '3L', 'x', '2U2', 'Bw', "z'", 'D', "3Rw"],
  5: ['U', "2R'", '3F', 'Lw2', '3Uw', 'y', '2D', "B'", 'x2', '4R'],
};

describe('3D scene stays in sync with the model', () => {
  for (const n of [2, 3, 4, 5]) {
    it(`${n}×${n}`, async () => {
      const scene = new THREE.Scene();
      const pivot = new THREE.Object3D();
      let model = createCube(n);
      const cubies = createRubiksCube(scene, model);
      const seq = Array.from({ length: 40 }, (_, i) => MOVES[n][(i * 7) % MOVES[n].length]);
      for (const move of seq) {
        const data = moveData(move);
        await animateRotation({ pivot, scene, activeCubies: findActiveCubies(cubies, data, n), moveData: data, duration: 0, n });
        model = applyMoves(model, [move]);
      }
      const stickers = stickersFromScene(cubies, n);
      expect(stickers).toHaveLength(6 * n * n);
      for (const s of stickers) expect(s.color).toBe(colorAt(model, s.pos, s.normal));
    });
  }
});
