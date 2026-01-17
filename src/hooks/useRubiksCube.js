import { useState, useCallback, useRef } from 'react';
import { MOVES, MOVE_NOTATIONS, ANIMATION_SPEED } from '../utils/constants';
import { findActiveCubies, animateRotation, invertMove } from '../utils/rotationHandler';

/**
 * Custom hook to manage Rubik's Cube state and operations
 */
export function useRubiksCube(sceneRef, pivotRef, cubiesRef) {
  const [isAnimating, setIsAnimating] = useState(false);
  const [history, setHistory] = useState([]);
  const moveQueueRef = useRef([]);

  /**
   * Process the next move in the queue
   */
  const processQueue = useCallback(async (speedOverride = null) => {
    if (isAnimating || moveQueueRef.current.length === 0) return;

    setIsAnimating(true);
    const nextMove = moveQueueRef.current.shift();
    
    const notation = typeof nextMove === 'string' ? nextMove : nextMove.notation;
    const isSolve = typeof nextMove === 'object' ? nextMove.isSolve : false;
    const moveData = MOVES[notation];

    if (!moveData) {
      setIsAnimating(false);
      return;
    }

    const activeCubies = findActiveCubies(cubiesRef.current, moveData);

    await animateRotation({
      pivot: pivotRef.current,
      scene: sceneRef.current,
      activeCubies,
      moveData,
      duration: speedOverride || ANIMATION_SPEED
    });

    // Update history
    if (!isSolve) {
      setHistory(prev => [...prev, notation]);
    }

    setIsAnimating(false);
    
    // Process next move if queue has items
    if (moveQueueRef.current.length > 0) {
      processQueue(speedOverride);
    }
  }, [isAnimating, sceneRef, pivotRef, cubiesRef]);

  /**
   * Queue a single move
   */
  const queueMove = useCallback((notation) => {
    moveQueueRef.current.push(notation);
    processQueue();
  }, [processQueue]);

  /**
   * Scramble the cube with random moves
   */
  const scramble = useCallback(() => {
    if (isAnimating && moveQueueRef.current.length > 0) return;

    setHistory(prev => [...prev, { type: 'scramble', text: '--- Scramble ---' }]);
    
    for (let i = 0; i < 20; i++) {
      const randomMove = MOVE_NOTATIONS[Math.floor(Math.random() * MOVE_NOTATIONS.length)];
      moveQueueRef.current.push(randomMove);
    }
    
    processQueue(50); // Faster speed for scrambling
  }, [isAnimating, processQueue]);

  /**
   * Solve the cube by reversing all moves
   */
  const solve = useCallback(() => {
    if (isAnimating && moveQueueRef.current.length > 0) return;
    
    const actualMoves = history.filter(h => typeof h === 'string');
    if (actualMoves.length === 0) return;

    setHistory(prev => [...prev, { type: 'solve', text: '--- Solving ---' }]);

    const reversed = [...actualMoves].reverse();
    
    reversed.forEach(move => {
      const inverted = invertMove(move);
      moveQueueRef.current.push({ notation: inverted, isSolve: true });
    });

    // Clear history after queueing solve moves
    setHistory([]);
    
    processQueue(100);
  }, [isAnimating, history, processQueue]);

  /**
   * Reset the cube to solved state
   */
  const reset = useCallback(() => {
    moveQueueRef.current = [];
    setHistory([]);
    setIsAnimating(false);
    return true; // Signal to parent to recreate cube
  }, []);

  return {
    isAnimating,
    history,
    queueMove,
    scramble,
    solve,
    reset
  };
}
