import React, { useMemo, useState, useEffect } from 'react';
import { useI18n } from '../i18n';
import { solve, stageOf, ALGORITHMS } from '../core/solver';
import { parseMove } from '../core/notation';
import { algorithmsFor, stageNumber, stageCount } from '../tutorial/steps';

function describeMove(move, t) {
  const { face, amount } = parseMove(move);
  const dir = amount === 2 ? t('move.half') : amount === 1 ? t('move.cw') : t('move.ccw');
  return `${t(`move.${face}`)}, ${dir}`;
}

export function TutorialPanel({ model, isAnimating, run }) {
  const { t, has } = useI18n();
  const [showHint, setShowHint] = useState(false);
  const { stage, next, failed } = useMemo(() => {
    try {
      return { stage: stageOf(model), next: solve(model)[0] || null, failed: false };
    } catch (err) {
      console.error(err);
      return { stage: null, next: null, failed: true };
    }
  }, [model]);
  // Size-specific text when there is one (e.g. stage.firstLayer.goal.n2).
  const text = (key) => (has(`${key}.n${model.n}`) ? t(`${key}.n${model.n}`) : t(key));

  useEffect(() => setShowHint(false), [model]);

  if (failed) {
    return <p className="text-sm text-red-400 leading-relaxed">{t('solve.error')}</p>;
  }

  if (stage === 'solved') {
    return <p className="text-sm text-green-400 leading-relaxed">{t('learn.solved')}</p>;
  }

  const algorithms = algorithmsFor(stage, model.n, ALGORITHMS);
  const hintMove = next?.moves[0];

  const doIt = () => {
    if (!next) return;
    next.moves.forEach((m) => run(m));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="text-xs uppercase tracking-widest text-orange-400">
        {t('learn.stage', { n: stageNumber(stage, model.n), total: stageCount(model.n) })}
      </div>
      <h3 className="text-lg font-bold text-white -mt-2">{t(`stage.${stage}.title`)}</h3>
      <p className="text-sm text-zinc-200 leading-relaxed">{text(`stage.${stage}.goal`)}</p>
      <p className="text-xs text-zinc-400 leading-relaxed">{text(`stage.${stage}.how`)}</p>

      {algorithms.length > 0 && (
        <div className="flex flex-col gap-1">
          {algorithms.map((a) => (
            <div key={a.moves} className="flex items-baseline gap-2 text-sm">
              <span className="text-zinc-400 text-xs">{a.label ? t(a.label) : t('learn.algorithm')}:</span>
              <code className="font-mono text-orange-200 bg-black/40 px-1.5 py-0.5 rounded">{a.moves}</code>
            </div>
          ))}
        </div>
      )}

      {showHint && hintMove && (
        <div className="rounded-md bg-orange-500/15 border border-orange-500/30 p-2 text-sm">
          <div className="font-mono text-lg text-orange-200">{t('learn.hintText', { move: hintMove })}</div>
          <div className="text-xs text-zinc-300">{describeMove(hintMove, t)}</div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setShowHint(true)}
          disabled={isAnimating || !hintMove}
          className="action-btn bg-zinc-700 hover:bg-zinc-600 text-white text-sm py-2 disabled:opacity-50"
        >
          {t('learn.hint')}
        </button>
        <button
          onClick={doIt}
          disabled={isAnimating || !next}
          className="action-btn bg-orange-600 hover:bg-orange-500 text-white text-sm py-2 disabled:opacity-50"
        >
          {t('learn.doIt')}
        </button>
      </div>
    </div>
  );
}
