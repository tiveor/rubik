import { useCallback, useEffect, useRef, useState } from 'react';
import { solve } from '../core/solver';
import { invertMove } from '../core/notation';

export const SPEEDS = [600, 300, 150, 60];

/**
 * Plays a solver solution on the cube: play/pause, step forward and back,
 * speed. Any move made outside the player should call close().
 */
export function useSolutionPlayer({ model, run, addMarker }) {
  const [plan, setPlan] = useState(null); // { stages, flat, index, playing } | { error } | { already }
  const [speed, setSpeed] = useState(1);
  const busyRef = useRef(false);
  const planRef = useRef(null);
  planRef.current = plan;

  const start = useCallback(() => {
    try {
      const stages = solve(model);
      if (stages.length === 0) {
        setPlan({ already: true });
        return;
      }
      const flat = stages.flatMap((s, stageIndex) => s.moves.map((move) => ({ move, stageIndex })));
      addMarker('solve');
      setPlan({ stages, flat, index: 0, playing: true });
    } catch (err) {
      console.error(err);
      setPlan({ error: true });
    }
  }, [model, addMarker]);

  const advance = useCallback((delta) => {
    const p = planRef.current;
    if (!p?.flat || busyRef.current) return;
    if (delta > 0 && p.index >= p.flat.length) return;
    if (delta < 0 && p.index <= 0) return;
    busyRef.current = true;
    const move = delta > 0 ? p.flat[p.index].move : invertMove(p.flat[p.index - 1].move);
    run(move, { duration: SPEEDS[speed] }).then(() => {
      busyRef.current = false;
      setPlan((cur) => {
        if (!cur?.flat) return cur;
        const index = cur.index + delta;
        return { ...cur, index, playing: cur.playing && index < cur.flat.length };
      });
    });
  }, [run, speed]);

  useEffect(() => {
    if (plan?.playing && !busyRef.current && plan.index < plan.flat.length) advance(1);
  }, [plan, advance]);

  const play = useCallback(() => setPlan((p) => (p?.flat && p.index < p.flat.length ? { ...p, playing: true } : p)), []);
  const pause = useCallback(() => setPlan((p) => (p?.flat ? { ...p, playing: false } : p)), []);
  const stepForward = useCallback(() => { pause(); advance(1); }, [pause, advance]);
  const stepBack = useCallback(() => { pause(); advance(-1); }, [pause, advance]);
  const close = useCallback(() => setPlan(null), []);

  return { plan, speed, setSpeed, start, play, pause, stepForward, stepBack, close, busy: busyRef.current };
}
