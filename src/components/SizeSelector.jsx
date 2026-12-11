import React from 'react';
import { useI18n } from '../i18n';

export const SIZES = [2, 3, 4, 5];

export function SizeSelector({ n, onChange, disabled }) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={t('size.label')} className="flex gap-1 bg-black/40 rounded-lg p-1">
      {SIZES.map((size) => (
        <button
          key={size}
          onClick={() => onChange(size)}
          disabled={disabled}
          aria-pressed={n === size}
          className={`flex-1 py-1 rounded-md text-sm font-bold disabled:opacity-50 ${
            n === size ? 'bg-orange-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          {size}×{size}
        </button>
      ))}
    </div>
  );
}
