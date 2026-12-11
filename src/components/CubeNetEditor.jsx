import React from 'react';
import { slotForCell } from '../scan/geometry';
import { LETTERS } from '../scan/colors';
import { useI18n } from '../i18n';

export const CSS_COLOR = {
  W: '#f2f2f2', Y: '#ffd500', G: '#009b48', B: '#0045ad', R: '#b90000', O: '#ff5900',
};

// Unfolded cube: U above F, then L F R B in a row, D below F.
const LAYOUT = [
  { face: 'U', row: 0, col: 1 },
  { face: 'L', row: 1, col: 0 },
  { face: 'F', row: 1, col: 1 },
  { face: 'R', row: 1, col: 2 },
  { face: 'B', row: 1, col: 3 },
  { face: 'D', row: 2, col: 1 },
];

export function ColorPalette({ value, onChange }) {
  const { t } = useI18n();
  return (
    <div role="radiogroup" aria-label={t('scan.brush')} className="flex gap-2 justify-center">
      {LETTERS.map((l) => (
        <button
          key={l}
          role="radio"
          aria-checked={value === l}
          aria-label={t(`color.${l}`)}
          title={t(`color.${l}`)}
          onClick={() => onChange(l)}
          className={`w-8 h-8 rounded-md border-2 ${value === l ? 'border-orange-400 scale-110' : 'border-zinc-700'}`}
          style={{ background: CSS_COLOR[l] }}
        />
      ))}
    </div>
  );
}

/** Unfolded cube; clicking a sticker paints it with `brush`. */
export function CubeNetEditor({ cube, brush, onChange }) {
  const { t } = useI18n();
  const { n } = cube;
  const cell = Math.max(10, Math.min(26, Math.floor(96 / n)));
  const faceSize = cell * n + 4;

  const paint = (slot) => {
    if (cube.colors[slot] === brush) return;
    const colors = [...cube.colors];
    colors[slot] = brush;
    onChange({ n, colors });
  };

  return (
    <div className="relative mx-auto" style={{ width: faceSize * 4, height: faceSize * 3 }}>
      {LAYOUT.map(({ face, row, col }) => (
        <div
          key={face}
          className="absolute grid gap-px bg-black p-px rounded-sm"
          style={{ left: col * faceSize, top: row * faceSize, gridTemplateColumns: `repeat(${n}, ${cell}px)` }}
        >
          {Array.from({ length: n * n }, (_, i) => {
            const slot = slotForCell(n, face, Math.floor(i / n), i % n);
            const color = cube.colors[slot];
            return (
              <button
                key={i}
                onClick={() => paint(slot)}
                aria-label={`${t(`face.${face}`)} ${Math.floor(i / n) + 1}-${(i % n) + 1}: ${t(`color.${color}`)}`}
                style={{ width: cell, height: cell, background: CSS_COLOR[color] }}
                className="hover:brightness-110"
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
