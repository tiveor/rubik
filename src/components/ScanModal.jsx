import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { guessLetter } from '../scan/colors';
import { cubeFromCaptures } from '../scan/scan';
import { validateCube } from '../scan/validate';
import { solve } from '../core/solver';
import { createCube } from '../core/cube';
import { CubeNetEditor, ColorPalette, CSS_COLOR } from './CubeNetEditor';

const STEPS = 6;
const GRID_FRACTION = 0.62; // side of the scan square, as a fraction of the shorter video side
const SAMPLE_MS = 120;

/** Average sRGB of the central part of each grid cell of the current video frame. */
function sampleGrid(video, canvas, n) {
  const w = 320;
  const h = Math.round((video.videoHeight / video.videoWidth) * w);
  if (!h) return null;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(video, 0, 0, w, h);
  const side = Math.min(w, h) * GRID_FRACTION;
  const x0 = (w - side) / 2;
  const y0 = (h - side) / 2;
  const cell = side / n;
  const inner = cell * 0.5;
  const out = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const x = Math.round(x0 + c * cell + (cell - inner) / 2);
      const y = Math.round(y0 + r * cell + (cell - inner) / 2);
      const size = Math.max(1, Math.round(inner));
      const { data } = ctx.getImageData(x, y, size, size);
      let rs = 0, gs = 0, bs = 0;
      for (let i = 0; i < data.length; i += 4) {
        rs += data[i];
        gs += data[i + 1];
        bs += data[i + 2];
      }
      const count = data.length / 4;
      out.push([rs / count, gs / count, bs / count]);
    }
  }
  return out;
}

function averageSamples(list) {
  return list[0].map((_, i) => [0, 1, 2].map((d) => list.reduce((s, smp) => s + smp[i][d], 0) / list.length));
}

/** Problems with a cube, or [] when it can be loaded: validation, then a real solve. */
function checkCube(cube) {
  const validation = validateCube(cube);
  if (!validation.ok) return validation.errors;
  try {
    solve(cube);
    return [];
  } catch (err) {
    console.error(err);
    return [{ key: 'scan.err.unsolvable', vars: {} }];
  }
}

export function ScanModal({ n, current, onUse, onClose }) {
  const { t } = useI18n();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const recentRef = useRef([]);
  const [phase, setPhase] = useState('starting'); // starting | camera | review
  const [cameraError, setCameraError] = useState(false);
  const [mirrored, setMirrored] = useState(false);
  const [aspect, setAspect] = useState(4 / 3);
  const [captures, setCaptures] = useState([]);
  const [live, setLive] = useState(null);
  const [cube, setCube] = useState(null);
  const [brush, setBrush] = useState('W');

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const openReview = useCallback((startCube) => {
    stopCamera();
    setCube(startCube);
    setPhase('review');
  }, [stopCamera]);

  const startCamera = useCallback(async () => {
    setCaptures([]);
    recentRef.current = [];
    setPhase('starting');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('No camera API');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const facing = stream.getVideoTracks()[0]?.getSettings?.().facingMode;
      setMirrored(facing !== 'environment');
      setCameraError(false);
      setPhase('camera');
    } catch (err) {
      console.warn('Camera unavailable:', err);
      setCameraError(true);
      openReview(current.n === n ? current : createCube(n));
    }
  }, [current, n, openReview]);

  useEffect(() => {
    startCamera();
    return stopCamera;
    // Start once when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Attach the stream and sample the grid while the camera is shown.
  useEffect(() => {
    if (phase !== 'camera') return undefined;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    const onMeta = () => video.videoWidth && setAspect(video.videoWidth / video.videoHeight);
    video.addEventListener('loadedmetadata', onMeta);
    video.play().catch(() => {});
    const timer = setInterval(() => {
      if (!video.videoWidth) return;
      const samples = sampleGrid(video, canvasRef.current, n);
      if (!samples) return;
      recentRef.current = [...recentRef.current.slice(-2), samples];
      setLive(samples.map(guessLetter));
    }, SAMPLE_MS);
    return () => {
      clearInterval(timer);
      video.removeEventListener('loadedmetadata', onMeta);
    };
  }, [phase, n]);

  const capture = () => {
    if (!recentRef.current.length) return;
    const next = [...captures, averageSamples(recentRef.current)];
    if (next.length < STEPS) {
      setCaptures(next);
      return;
    }
    const result = cubeFromCaptures(n, next);
    openReview(result.cube);
  };

  const problems = useMemo(() => (cube ? checkCube(cube) : []), [cube]);

  const close = () => {
    stopCamera();
    onClose();
  };

  const step = captures.length;
  const errorText = (e) => t(e.key, { ...e.vars, color: e.vars.color ? t(`color.${e.vars.color}`) : undefined });

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-label={t('scan.title')}>
      <div className="panel w-full max-w-2xl max-h-[96dvh] overflow-y-auto gap-3">
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-lg text-orange-400 uppercase tracking-[0.15em] font-display font-bold">
            {t('scan.title')} · {n}×{n}
          </h2>
          <button onClick={close} className="text-zinc-400 hover:text-white text-2xl leading-none" aria-label={t('scan.cancel')}>×</button>
        </div>

        {phase === 'starting' && <p className="text-sm text-zinc-300">{t('scan.starting')}</p>}

        {phase === 'camera' && (
          <>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-orange-400 font-bold">{t('scan.step', { n: step + 1, total: STEPS })}</span>
              <span className="text-zinc-200">{t(`scan.instruction.${step}`)}</span>
            </div>
            {step === 0 && n % 2 === 1 && <p className="text-xs text-zinc-400 -mt-2">{t('scan.tip.odd')}</p>}

            <div
              className="relative mx-auto overflow-hidden rounded-lg bg-black"
              // Keep the box at the video's aspect so the grid lines up with the sampled square.
              style={{ aspectRatio: aspect, width: `min(100%, calc(55dvh * ${aspect}))` }}
            >
              <video ref={videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover" style={{ transform: mirrored ? 'scaleX(-1)' : undefined }} />
              <div
                className="absolute grid border-2 border-white/80 rounded-md"
                style={{
                  width: `${GRID_FRACTION * Math.min(1, 1 / aspect) * 100}%`,
                  aspectRatio: 1,
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  gridTemplateColumns: `repeat(${n}, 1fr)`,
                }}
              >
                {Array.from({ length: n * n }, (_, i) => {
                  const r = Math.floor(i / n);
                  const c = i % n;
                  // The preview is mirrored for front cameras; samples are not.
                  const letter = live?.[r * n + (mirrored ? n - 1 - c : c)];
                  return (
                    <div key={i} className="border border-white/40 flex items-center justify-center">
                      {letter && <span className="w-3 h-3 rounded-full ring-1 ring-black/60" style={{ background: CSS_COLOR[letter] }} />}
                    </div>
                  );
                })}
              </div>
            </div>
            <canvas ref={canvasRef} className="hidden" />

            <div className="flex gap-1 justify-center" aria-hidden="true">
              {Array.from({ length: STEPS }, (_, i) => (
                <span key={i} className={`h-1.5 w-8 rounded-full ${i < step ? 'bg-green-500' : i === step ? 'bg-orange-500' : 'bg-zinc-700'}`} />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setCaptures((c) => c.slice(0, -1))}
                disabled={step === 0}
                className="action-btn text-sm py-2 bg-zinc-700 hover:bg-zinc-600 text-white disabled:opacity-40"
              >
                {t('scan.back')}
              </button>
              <button onClick={capture} className="action-btn text-sm py-2 bg-orange-600 hover:bg-orange-500 text-white">
                {t('scan.capture')}
              </button>
              <button
                onClick={() => openReview(current.n === n ? current : createCube(n))}
                className="action-btn text-sm py-2 bg-zinc-700 hover:bg-zinc-600 text-white"
              >
                {t('scan.manual')}
              </button>
            </div>
            <p className="text-xs text-zinc-500 text-center">{t('scan.privacy')}</p>
          </>
        )}

        {phase === 'review' && cube && (
          <>
            {cameraError && <p className="text-sm text-amber-300">{t('scan.noCamera')}</p>}
            <p className="text-sm text-zinc-300">{t('scan.review')}</p>
            <ColorPalette value={brush} onChange={setBrush} />
            <div className="overflow-x-auto py-1">
              <CubeNetEditor cube={cube} brush={brush} onChange={setCube} />
            </div>
            {problems.length > 0 ? (
              <ul className="text-sm text-red-300 list-disc pl-5">
                {problems.slice(0, 4).map((e, i) => <li key={i}>{errorText(e)}</li>)}
              </ul>
            ) : (
              <p className="text-sm text-green-400">{t('scan.valid')}</p>
            )}
            <div className="grid grid-cols-2 gap-2">
              {!cameraError && (
                <button onClick={startCamera} className="action-btn text-sm py-2 bg-zinc-700 hover:bg-zinc-600 text-white">
                  {t('scan.again')}
                </button>
              )}
              <button
                onClick={() => onUse(cube)}
                disabled={problems.length > 0}
                className={`action-btn text-sm py-2 bg-green-600 hover:bg-green-500 text-white disabled:opacity-40 ${cameraError ? 'col-span-2' : ''}`}
              >
                {t('scan.use')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
