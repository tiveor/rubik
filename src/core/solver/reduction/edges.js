// Edge pairing for the 4×4 and 5×5 with wing commutators [s, X] (s an inner
// slice; X a conjugated face turn F G F', or the last-two-edges trigger
// R F' U R' F). Such a commutator cycles exactly three edge wings and leaves
// the solved centers alone; only the trigger form can involve both wings of
// one edge, which the last two edges need. On the 5×5 the middle edge piece
// (midge) of each edge fixes which wings belong there; when only two wings are
// left swapped (the last-two-edges parity), the edge-parity algorithm swaps
// the two wings of one edge.

import { getSlots, movePermutation } from '../../cube';
import { invertMoves, parseAlgorithm } from '../../notation';
import { getCubies } from '../pieces';
import { buildCycleTable, commutator, composePerm, faceTurns, innerSlices } from './library';
import { PARITY_ALGORITHMS } from './parity';
import { translate, run } from '../stages';

const LAST_TWO_EDGES_TRIGGERS = ["R F' U R' F", "R' U F' R U'"];

const infoCache = new Map();

/** Wings and edge locations of an N×N (N = 4 or 5). */
function edgeInfo(n) {
  if (infoCache.has(n)) return infoCache.get(n);
  const { slots } = getSlots(n);
  const outer = n - 1;
  const locations = new Map();
  const wings = [];
  for (const c of getCubies(n)) {
    if (c.slots.length !== 2) continue;
    const inner = c.pos.findIndex((v) => Math.abs(v) !== outer);
    const locPos = c.pos.map((v, i) => (i === inner ? 0 : v));
    const key = locPos.join(',');
    if (!locations.has(key)) locations.set(key, { pos: locPos, wings: [], midge: null });
    const loc = locations.get(key);
    if (c.pos[inner] === 0) {
      loc.midge = c.slots;
    } else {
      loc.wings.push(wings.length);
      wings.push({ slots: c.slots, loc: key, inner });
    }
  }
  // Order the wings of each location by their inner coordinate (low first).
  for (const loc of locations.values()) {
    const coord = (w) => slots[wings[w].slots[0]].pos[wings[w].inner];
    loc.wings.sort((a, b) => coord(a) - coord(b));
  }
  const wingOfSlot = new Map();
  wings.forEach((w, i) => w.slots.forEach((s) => wingOfSlot.set(s, i)));
  const info = { wings, locations: [...locations.values()], wingOfSlot, arrival: arrivalMap(n, wings, wingOfSlot) };
  infoCache.set(n, info);
  return info;
}

/**
 * arrival[s][b] = the slots that the stickers of the wing at s land on when it
 * is moved to b. Wings cannot flip in place, so this does not depend on the path.
 */
function arrivalMap(n, wings, wingOfSlot) {
  const moves = [...faceTurns(), ...innerSlices(n)].map((m) => movePermutation(n, m));
  return wings.map((w) => {
    const found = new Array(wings.length);
    found[wingOfSlot.get(w.slots[0])] = [...w.slots];
    let frontier = [[...w.slots]];
    while (frontier.length) {
      const next = [];
      for (const cur of frontier) {
        for (const p of moves) {
          const moved = cur.map((s) => p[s]);
          const b = wingOfSlot.get(moved[0]);
          if (found[b]) continue;
          found[b] = moved;
          next.push(moved);
        }
      }
      frontier = next;
    }
    return found;
  });
}

const tableCache = new Map();

function wingTable(n) {
  if (tableCache.has(n)) return tableCache.get(n);
  const { wings, wingOfSlot } = edgeInfo(n);
  const faces = faceTurns();
  // B parts: conjugated face turns F G F', and the edge-flip triggers used for
  // the last two edges (R F' U R' F and R' U F' R U', seen from every side),
  // the only ones that can cycle both wings of one edge.
  const parts = [];
  for (const f of faces) {
    for (const g of faces) if (f[0] !== g[0]) parts.push([f, g, ...invertMoves([f])]);
  }
  for (const alg of LAST_TWO_EDGES_TRIGGERS) for (let k = 0; k < 4; k++) parts.push(translate(alg, k));
  const bases = [];
  for (const s of innerSlices(n)) {
    for (const part of parts) {
      const base = commutator([s], part);
      const p = composePerm(n, base);
      let pure = true;
      for (let i = 0; i < p.length && pure; i++) if (p[i] !== i && !wingOfSlot.has(i)) pure = false;
      if (pure) bases.push(base);
    }
  }
  // Setups: nothing, one turn of any layer, or two outer turns of different faces.
  const pairs = faces.flatMap((f) => faces.filter((g) => g[0] !== f[0]).map((g) => [f, g]));
  const setups = [[], ...faces.map((m) => [m]), ...innerSlices(n).map((m) => [m]), ...pairs];
  const table = buildCycleTable(n, wings.map((w) => w.slots), bases, setups);
  tableCache.set(n, table);
  return table;
}

/** Every edge location shows one color per face (wings, and midge on odd cubes). */
export function edgesPaired(cube) {
  const { slots } = getSlots(cube.n);
  const { wings, locations } = edgeInfo(cube.n);
  return locations.every((loc) => {
    const stickerSets = loc.wings.map((w) => wings[w].slots);
    if (loc.midge) stickerSets.push(loc.midge);
    const byNormal = new Map();
    for (const set of stickerSets) {
      for (const s of set) {
        const k = slots[s].normal.join(',');
        if (!byNormal.has(k)) byNormal.set(k, cube.colors[s]);
        else if (byNormal.get(k) !== cube.colors[s]) return false;
      }
    }
    return true;
  });
}

/** Colors a wing location must show, per normal, read from reference stickers. */
function requirement(cube, refSlots) {
  const { slots } = getSlots(cube.n);
  return new Map(refSlots.map((s) => [slots[s].normal.join(','), cube.colors[s]]));
}

/** True when the wing now at s, moved to b, shows the colors `req` asks for. */
function fits(cube, info, s, b, req) {
  const { slots } = getSlots(cube.n);
  const from = info.wings[s].slots;
  const to = info.arrival[s][b];
  return from.every((slot, k) => req.get(slots[to[k]].normal.join(',')) === cube.colors[slot]);
}

/** Shortest outer-turn setup (up to 3 turns) that brings a wing slot into the UF edge. */
function setupToFront(n, slot) {
  const outer = n - 1;
  const inUF = (s) => {
    const { pos } = getSlots(n).slots[s];
    return pos[1] === outer && pos[2] === outer && Math.abs(pos[0]) !== outer;
  };
  let frontier = [{ slot, moves: [] }];
  for (let d = 0; d <= 3; d++) {
    const hit = frontier.find((f) => inUF(f.slot));
    if (hit) return hit.moves;
    frontier = frontier.flatMap((f) => faceTurns().map((m) => ({ slot: movePermutation(n, m)[f.slot], moves: [...f.moves, m] })));
  }
  throw new Error('edgePairing: no setup to UF');
}

/** One 3-cycle that puts the wing at s into b, pushing b's wing to one of `free`. */
function cycleInto(cube, info, s, b, free, bonus) {
  const table = wingTable(cube.n);
  let best = null;
  for (const x of free) {
    if (x === s || x === b) continue;
    const e = table.get(s, b, x);
    if (!e) continue;
    const cost = e.cost - (bonus && bonus(b, x) ? 6 : 0);
    if (!best || cost < best.cost) best = { cost, e };
  }
  return best && { cost: best.cost, moves: best.e.moves() };
}

function pairEven(cube, info, out) {
  const { wings, locations } = info;
  const done = new Set();
  const paired = (loc) => {
    const [a, b] = loc.wings;
    return fits(cube, info, b, b, requirement(cube, wings[a].slots));
  };
  for (const loc of locations) if (paired(loc)) loc.wings.forEach((w) => done.add(w));
  for (const loc of locations) {
    if (done.has(loc.wings[0])) continue;
    const [a, b] = loc.wings;
    const req = requirement(cube, wings[a].slots);
    if (!fits(cube, info, b, b, req)) {
      const free = wings.map((_, i) => i).filter((i) => !done.has(i) && i !== a);
      const s = free.find((i) => i !== b && fits(cube, info, i, b, req));
      const found = cycleInto(cube, info, s, b, free.filter((i) => i !== b));
      if (!found) throw new Error('edgePairing: no commutator found');
      run(cube, found.moves, out);
    }
    done.add(a);
    done.add(b);
  }
}

function pairOdd(cube, info, out) {
  const { wings, locations } = info;
  const reqOf = wings.map((_, i) => locations.find((l) => l.wings.includes(i)));
  const req = (b) => requirement(cube, reqOf[b].midge);
  for (let guard = 0; guard < 60; guard++) {
    const wrong = wings.map((_, i) => i).filter((b) => !fits(cube, info, b, b, req(b)));
    if (!wrong.length) return;
    if (wrong.length === 2) {
      // Last-two-edges parity: swap the two wings of one edge, then go on.
      const setup = setupToFront(cube.n, wings[wrong[0]].slots[0]);
      run(cube, [...setup, ...parseAlgorithm(PARITY_ALGORITHMS.ollParity), ...invertMoves(setup)], out);
      continue;
    }
    let best = null;
    for (const b of wrong) {
      const r = req(b);
      const s = wrong.find((i) => i !== b && fits(cube, info, i, b, r));
      const found = cycleInto(cube, info, s, b, wrong, (bb, x) => fits(cube, info, bb, x, req(x)));
      if (found && (!best || found.cost < best.cost)) best = found;
    }
    if (!best) throw new Error('edgePairing: no commutator found');
    run(cube, best.moves, out);
  }
  throw new Error('edgePairing: not finished');
}

/** Pairs every edge of a 4×4 or 5×5 with solved centers, in place; returns the moves. */
export function solveEdges(cube) {
  const out = [];
  const info = edgeInfo(cube.n);
  if (cube.n % 2 === 1) pairOdd(cube, info, out);
  else pairEven(cube, info, out);
  if (!edgesPaired(cube)) throw new Error('edgePairing: not finished');
  return out;
}
