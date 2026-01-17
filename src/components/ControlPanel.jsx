import React from 'react';

const FACE_MOVES = [
  ['U', 'F', 'R'],
  ['D', 'B', 'L'],
];

const PRIME_MOVES = [
  ["U'", "F'", "R'"],
  ["D'", "B'", "L'"],
];

export function ControlPanel({ onMove, isAnimating }) {
  const handleMove = (move) => {
    if (!isAnimating) {
      onMove(move);
    }
  };

  return (
    <div className="panel max-h-[90vh] w-64 lg:w-72">
      <h2 className="m-0 mb-2 text-xl text-center text-orange-400 uppercase tracking-[0.2em] font-display font-bold">
        Controls
      </h2>
      
      <div className="grid grid-cols-3 gap-2">
        {FACE_MOVES.map((row, rowIndex) => (
          <React.Fragment key={`face-${rowIndex}`}>
            {row.map((move) => (
              <button
                key={move}
                onClick={() => handleMove(move)}
                disabled={isAnimating}
                className="control-btn disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {move}
              </button>
            ))}
          </React.Fragment>
        ))}
        
        {PRIME_MOVES.map((row, rowIndex) => (
          <React.Fragment key={`prime-${rowIndex}`}>
            {row.map((move) => (
              <button
                key={move}
                onClick={() => handleMove(move)}
                disabled={isAnimating}
                className="control-btn disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {move}
              </button>
            ))}
          </React.Fragment>
        ))}
      </div>

      <div className="text-xs text-zinc-400 text-center mt-2 leading-relaxed">
        Drag to rotate view. Use buttons to rotate faces.
      </div>
    </div>
  );
}
