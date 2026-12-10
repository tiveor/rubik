# Solver and tutorial: design

Date: 2026-12-10 · Status: approved (brainstorming with Alvaro)

## Goal

Teach people to solve the 3×3 cube and solve any reachable position, with one
engine that follows the beginner layer-by-layer method. The interface becomes
bilingual (Spanish and English).

Out of scope for this phase: solvers for other sizes, entering the state of a
physical cube, visual themes. The logical model is written for N×N so the
"more cubes" phase can build on it.

## Architecture

The logical model becomes the source of truth. The Three.js scene only draws
and animates it.

```
src/
├── core/                 plain JS, no React or Three.js
│   ├── cube.js           N×N sticker model: create, applyMove, isSolved, clone
│   ├── notation.js       parse / invert / format moves (R, R', R2, x, y, z)
│   └── solver/
│       ├── index.js      solve(cube) → [{ stage, moves }]
│       └── stages.js     one entry per stage: isDone(cube), solve(cube)
├── tutorial/steps.js     per-stage text keys and which pieces to highlight
├── i18n/                 es.js, en.js, useT() hook, language persisted
├── hooks/useRubiksCube.js  keeps the model; every move updates model then animates
└── components/           scene, panels, SolvePanel, TutorialPanel, LanguageSwitch
```

### Model

Each sticker is `{ pos: [x,y,z], normal: [x,y,z], color }` with coordinates
in `-(N-1)..(N-1)` step 2. A face turn rotates every sticker whose coordinate on
the turn axis matches the layer. Faces are read by sticker normal. This works
for any N and makes whole-cube rotations (x, y, z) trivial.

Sign conventions match the existing `MOVES` table (R clockwise seen from the
right face, etc.). A unit test pins them: after `R`, the front-right column
moves to the up face.

### Solver: beginner method

Stages, in order (white cross first with white on top, as the app starts, then
the cube is flipped with `x2` so yellow is on top for the last layer):

1. `cross`: white edges, one at a time, by a bounded search (depth ≤ 6) that
   keeps already placed edges.
2. `firstLayer`: white corners: bring the corner below its slot, repeat
   `R U R' U'` (in the slot's frame) until placed.
3. `flip`: `x2`.
4. `secondLayer`: middle edges with the left/right insertion algorithms.
5. `yellowCross`: `F R U R' U' F'` until the cross appears.
6. `yellowEdges`: `R U R' U R U2 R'` to match edges to centers.
7. `yellowCornersPosition`: `U R U' L' U R' U' L`.
8. `yellowCornersOrient`: `R' D' R D` per corner, turning U between corners.

Stage predicates read colors relative to the centers, so they hold in any
orientation. Algorithms are applied in the frame of the target slot (a `y`
rotation conjugate is expanded into plain face turns so the output needs no
extra camera moves except the `x2` flip).

Output: `[{ stage, moves: string[] }]`, with redundant moves merged
(`U U` → `U2`, `U U'` → nothing).

## Experience

- **Solve button** replaces the old "undo everything". It works from any
  position, plays the solution animated, and shows a stage list with move
  counts. Controls: pause/play, step forward, step back, speed.
- **"Solved!"** banner whenever the model is solved after a move (also by hand).
- **Learn tab**: current stage, its goal in one sentence, an explanation of its
  algorithm, highlighted pieces (others dimmed), **Hint** (shows the next move),
  **Do it for me** (plays the rest of the stage). The stage is re-evaluated after
  every move.
- **Language**: ES/EN switch, defaults to the browser language, persisted in
  `localStorage`.
- **Mobile**: the side panel becomes a collapsible bottom sheet.
- Manual moves, scramble, history, keyboard shortcuts and the orbit camera keep
  working as today.

## Error handling

Positions only come from moves applied to a solved cube, so they are always
solvable. If the solver throws or returns moves that do not solve the model
(a bug), the UI shows "Could not solve" and logs the error; nothing is animated.

## Testing

Vitest, `pnpm test`.

- Notation: parse, invert, merge.
- Model: `X4 = identity` for every face, sexy move ×6 = identity, sign
  conventions, `isSolved`.
- Solver: 500 seeded random scrambles; applying the solution yields a solved
  model, each stage's predicate is true after its moves, and each solve takes
  under 100 ms.
- The browser build is checked by `pnpm build` and a manual run.

## Delivery

Work on branch `feat/solver-tutorial`, in this order: model and notation with
tests, hook on top of the model plus solved banner, solver with tests, Solve
panel, tutorial, i18n, mobile layout, README. Then merge to `main`, push to
GitHub and publish to alvarotech.dev/rubik with `deploy.sh` (approved by Alvaro).
