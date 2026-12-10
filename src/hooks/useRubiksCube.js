import { useState, useCallback, useRef } from 'react';
import { ANIMATION_SPEED, moveData } from '../utils/constants';
import { findActiveCubies, animateRotation } from '../utils/rotationHandler';
import { applyMove, createCube } from '../core/cube';
import { randomScramble } from '../core/scramble';

const SCRAMBLE_SPEED = 60;

/**
 * Keeps the logical cube model and animates every move on the 3D cubies.
 * Moves run one after another; each one updates the model once its
 * animation ends, so the model always matches what is on screen.
 */
export function useRubiksCube(sceneRef, pivotRef, cubiesRef) {
  const [model, setModel] = useState(() => createCube(3));
  const [isAnimating, setIsAnimating] = useState(false);
  const [history, setHistory] = useState([]);
  const [touched, setTouched] = useState(false);

  const modelRef = useRef(model);
  const chainRef = useRef(Promise.resolve());
  const pendingRef = useRef(0);
  const generationRef = useRef(0);

  /** Queues one move; resolves when it has been animated and applied. */
  const run = useCallback((notation, { duration = ANIMATION_SPEED, record = true } = {}) => {
    const generation = generationRef.current;
    pendingRef.current += 1;
    setIsAnimating(true);

    const step = async () => {
      if (generation !== generationRef.current) return;
      const data = moveData(notation);
      await animateRotation({
        pivot: pivotRef.current,
        scene: sceneRef.current,
        activeCubies: findActiveCubies(cubiesRef.current, data),
        moveData: data,
        duration,
      });
      if (generation !== generationRef.current) return;
      modelRef.current = applyMove(modelRef.current, notation);
      setModel(modelRef.current);
      setTouched(true);
      if (record) setHistory((prev) => [...prev, notation]);
    };

    const done = chainRef.current.then(step).finally(() => {
      if (generation !== generationRef.current) return;
      pendingRef.current -= 1;
      if (pendingRef.current === 0) setIsAnimating(false);
    });
    chainRef.current = done.catch(() => {});
    return done;
  }, [sceneRef, pivotRef, cubiesRef]);

  const queueMove = useCallback((notation) => run(notation), [run]);

  const addMarker = useCallback((type) => {
    setHistory((prev) => [...prev, { type }]);
  }, []);

  const scramble = useCallback(() => {
    if (pendingRef.current > 0) return Promise.resolve();
    addMarker('scramble');
    const moves = randomScramble(20);
    return Promise.all(moves.map((m) => run(m, { duration: SCRAMBLE_SPEED })));
  }, [run, addMarker]);

  /** Drops queued moves and returns the model to solved. The caller rebuilds the cubies. */
  const reset = useCallback(() => {
    generationRef.current += 1;
    pendingRef.current = 0;
    chainRef.current = Promise.resolve();
    modelRef.current = createCube(3);
    setModel(modelRef.current);
    setHistory([]);
    setTouched(false);
    setIsAnimating(false);
    return true;
  }, []);

  return {
    model,
    isAnimating,
    history,
    touched,
    run,
    queueMove,
    scramble,
    reset,
    addMarker,
  };
}
