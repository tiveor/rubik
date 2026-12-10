import React from 'react';
import { useI18n } from '../i18n';

export function ActionPanel({ onScramble, onReset, isAnimating, compact = false }) {
  const { t } = useI18n();
  const size = compact ? 'py-2 text-sm' : '';
  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        onClick={onScramble}
        disabled={isAnimating}
        className={`action-btn ${size} bg-orange-600 hover:bg-orange-500 text-white disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {t('actions.scramble')}
      </button>
      <button
        onClick={onReset}
        disabled={isAnimating}
        className={`action-btn ${size} bg-red-600 hover:bg-red-500 text-white disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {t('actions.reset')}
      </button>
    </div>
  );
}
