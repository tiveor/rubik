import React, { useEffect, useRef } from 'react';

export function HistoryLog({ history }) {
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [history]);

  return (
    <div 
      ref={logRef}
      className="flex-1 bg-black/30 rounded-md p-2.5 overflow-y-auto font-mono text-sm flex flex-col border border-zinc-800 max-h-64"
    >
      {history.length === 0 ? (
        <div className="log-entry text-zinc-600">Ready...</div>
      ) : (
        history.map((entry, index) => {
          if (typeof entry === 'string') {
            return (
              <div key={index} className="log-entry text-zinc-300">
                {entry}
              </div>
            );
          } else if (entry.type === 'scramble') {
            return (
              <div key={index} className="log-entry text-orange-400">
                {entry.text}
              </div>
            );
          } else if (entry.type === 'solve') {
            return (
              <div key={index} className="log-entry text-green-400">
                {entry.text}
              </div>
            );
          }
          return null;
        })
      )}
    </div>
  );
}
