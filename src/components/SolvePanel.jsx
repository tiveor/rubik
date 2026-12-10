import React from 'react';
import { useI18n } from '../i18n';
import { SPEEDS } from '../hooks/useSolutionPlayer';

export function SolvePanel({ player, isAnimating }) {
  const { t } = useI18n();
  const { plan } = player;

  if (!plan?.flat) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-zinc-300 leading-relaxed">{t('solve.intro')}</p>
        {plan?.already && <p className="text-sm text-amber-300">{t('solve.already')}</p>}
        {plan?.error && <p className="text-sm text-red-400">{t('solve.error')}</p>}
        <button
          onClick={player.start}
          disabled={isAnimating}
          className="action-btn bg-green-600 hover:bg-green-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {t('solve.start')}
        </button>
      </div>
    );
  }

  const { stages, flat, index, playing } = plan;
  const current = index < flat.length ? flat[index].stageIndex : stages.length;
  const finished = index >= flat.length;

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-1 text-sm max-h-[30vh] overflow-y-auto pr-1">
        {stages.map((s, i) => {
          const state = i < current ? 'done' : i === current ? 'active' : 'todo';
          return (
            <li
              key={`${s.stage}-${i}`}
              className={`flex justify-between gap-2 rounded px-2 py-1 ${
                state === 'active' ? 'bg-orange-500/20 text-white' : state === 'done' ? 'text-green-400' : 'text-zinc-400'
              }`}
            >
              <span>{state === 'done' ? '✔ ' : state === 'active' ? '▶ ' : ''}{t(`stage.${s.stage}.title`)}</span>
              <span className="tabular-nums text-zinc-400">{s.moves.length}</span>
            </li>
          );
        })}
      </ol>

      <div className="font-mono text-sm bg-black/40 rounded-md p-2 border border-zinc-800 min-h-[2.5rem] flex flex-wrap gap-x-2 gap-y-1">
        {finished ? (
          <span className="text-green-400 font-sans">{t('solve.done', { count: flat.length })}</span>
        ) : (
          stages[current].moves.map((m, i) => {
            const offset = flat.findIndex((f) => f.stageIndex === current);
            const pos = offset + i;
            return (
              <span key={i} className={pos < index ? 'text-zinc-500' : pos === index ? 'text-orange-300 font-bold' : 'text-zinc-200'}>
                {m}
              </span>
            );
          })
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button onClick={player.stepBack} disabled={playing || index === 0 || isAnimating} className="control-btn text-base disabled:opacity-40" aria-label={t('solve.back')} title={t('solve.back')}>⏮</button>
        {playing ? (
          <button onClick={player.pause} className="control-btn text-base" aria-label={t('solve.pause')} title={t('solve.pause')}>⏸</button>
        ) : (
          <button onClick={player.play} disabled={finished || isAnimating} className="control-btn text-base disabled:opacity-40" aria-label={t('solve.play')} title={t('solve.play')}>▶</button>
        )}
        <button onClick={player.stepForward} disabled={playing || finished || isAnimating} className="control-btn text-base disabled:opacity-40" aria-label={t('solve.forward')} title={t('solve.forward')}>⏭</button>
      </div>

      <label className="flex items-center gap-3 text-xs text-zinc-400">
        {t('solve.speed')}
        <input
          type="range"
          min={0}
          max={SPEEDS.length - 1}
          value={player.speed}
          onChange={(e) => player.setSpeed(Number(e.target.value))}
          className="flex-1 accent-orange-500"
        />
      </label>

      <div className="flex justify-between items-center text-xs text-zinc-400">
        <span>{t('solve.moves', { count: `${index}/${flat.length}` })}</span>
        <button onClick={player.close} disabled={isAnimating} className="underline hover:text-white disabled:opacity-40">{t('solve.close')}</button>
      </div>
    </div>
  );
}
