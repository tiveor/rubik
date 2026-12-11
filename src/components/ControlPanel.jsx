import React, { useEffect, useState } from 'react';
import { useI18n } from '../i18n';

const FACE_ROWS = [
  ['U', 'F', 'R'],
  ['D', 'B', 'L'],
];

/** Notation for turning `face` at layer `layer` (1 = outer), alone or wide. */
export function layerMove(face, layer, wide) {
  if (layer === 1) return face;
  if (wide) return layer === 2 ? `${face}w` : `${layer}${face}w`;
  return `${layer}${face}`;
}

export function ControlPanel({ onMove, isAnimating, n = 3, bare = false }) {
  const { t } = useI18n();
  const [layer, setLayer] = useState(1);
  const [wide, setWide] = useState(false);
  const maxLayer = Math.floor(n / 2);

  useEffect(() => {
    setLayer(1);
    setWide(false);
  }, [n]);

  const handleMove = (move) => {
    if (!isAnimating) onMove(move);
  };

  const buttons = (suffix) =>
    FACE_ROWS.flat().map((face) => {
      const move = layerMove(face, layer, wide) + suffix;
      return (
        <button
          key={move}
          onClick={() => handleMove(move)}
          disabled={isAnimating}
          className="control-btn disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {move}
        </button>
      );
    });

  return (
    <div className={bare ? 'flex flex-col gap-3' : 'panel max-h-[90vh] w-64 lg:w-72'}>
      {!bare && (
        <h2 className="m-0 mb-2 text-xl text-center text-orange-400 uppercase tracking-[0.2em] font-display font-bold">
          {t('controls.title')}
        </h2>
      )}

      {maxLayer > 1 && (
        <div className="flex items-center gap-2 text-xs text-zinc-300">
          <span>{t('controls.layer')}</span>
          {Array.from({ length: maxLayer }, (_, i) => i + 1).map((k) => (
            <button
              key={k}
              onClick={() => setLayer(k)}
              aria-pressed={layer === k}
              className={`w-8 py-1 rounded-md font-bold ${layer === k ? 'bg-orange-600 text-white' : 'bg-zinc-800 hover:bg-zinc-700'}`}
            >
              {k}
            </button>
          ))}
          <label className={`ml-auto flex items-center gap-1 ${layer === 1 ? 'opacity-40' : ''}`}>
            <input type="checkbox" checked={wide} disabled={layer === 1} onChange={(e) => setWide(e.target.checked)} className="accent-orange-500" />
            {t('controls.wide')}
          </label>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {buttons('')}
        {buttons("'")}
      </div>

      <div className="text-xs text-zinc-400 text-center mt-2 leading-relaxed">
        {t('controls.help')}
      </div>
    </div>
  );
}
