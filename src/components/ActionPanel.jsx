import React from 'react';

export function ActionPanel({ onScramble, onSolve, onReset, isAnimating }) {
  return (
    <div className="panel w-56 items-center">
      <h2 className="m-0 mb-2 text-xl text-center text-orange-400 uppercase tracking-[0.2em] font-display font-bold">
        Actions
      </h2>
      
      <button
        onClick={onScramble}
        disabled={isAnimating}
        className="action-btn bg-orange-600 hover:bg-orange-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Mix Up
      </button>
      
      <button
        onClick={onSolve}
        disabled={isAnimating}
        className="action-btn bg-green-600 hover:bg-green-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Solve
      </button>
      
      <button
        onClick={onReset}
        disabled={isAnimating}
        className="action-btn bg-red-600 hover:bg-red-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Reset
      </button>
    </div>
  );
}
