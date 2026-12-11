import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRubiksCube, clearCubies } from '../utils/cubeCreator';
import { setHighlight } from '../utils/rotationHandler';
import { useRubiksCube } from '../hooks/useRubiksCube';
import { useSolutionPlayer } from '../hooks/useSolutionPlayer';
import { createCube, isSolved } from '../core/cube';
import { stageOf } from '../core/solver';
import { STEPS } from '../tutorial/steps';
import { useI18n } from '../i18n';
import { ControlPanel } from './ControlPanel';
import { ActionPanel } from './ActionPanel';
import { HistoryLog } from './HistoryLog';
import { SolvePanel } from './SolvePanel';
import { TutorialPanel } from './TutorialPanel';
import { LanguageSwitch } from './LanguageSwitch';
import { SizeSelector } from './SizeSelector';
import { ScanModal } from './ScanModal';

const KEY_FACES = { u: 'U', d: 'D', f: 'F', b: 'B', r: 'R', l: 'L' };

export function RubiksCube3D() {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const cubiesRef = useRef([]);
  const pivotRef = useRef(new THREE.Object3D());
  const animationFrameRef = useRef(null);

  const [buildRequest, setBuildRequest] = useState(0);
  const [cubeVersion, setCubeVersion] = useState(0);
  const [tab, setTab] = useState('solve');
  const [mobileTab, setMobileTab] = useState('controls');
  const [sheetOpen, setSheetOpen] = useState(true);
  const [scanOpen, setScanOpen] = useState(false);
  const { t } = useI18n();

  const {
    model,
    isAnimating,
    history,
    touched,
    run,
    queueMove,
    scramble,
    load,
    addMarker,
  } = useRubiksCube(sceneRef, pivotRef, cubiesRef);
  const modelForBuildRef = useRef(model);

  const player = useSolutionPlayer({ model, run, addMarker });
  const playerActive = Boolean(player.plan?.flat);

  // Initialize Three.js scene
  useEffect(() => {
    if (!containerRef.current) return;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x222222);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      100
    );
    camera.position.set(5, 5, 7);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 15;
    controlsRef.current = controls;

    // Lighting. Since three r155 lights use physical units (a Lambert surface
    // reflects intensity / PI), so these values keep every visible face at
    // roughly 80-95% of its real color, with a little shading between faces.
    const ambientLight = new THREE.AmbientLight(0xffffff, 2.2);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
    keyLight.position.set(5, 8, 7);
    scene.add(keyLight);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.8);
    backLight.position.set(-6, -8, -7);
    scene.add(backLight);

    // Add pivot to scene
    scene.add(pivotRef.current);

    // Create cube
    cubiesRef.current = createRubiksCube(scene, modelForBuildRef.current);

    // Animation loop
    function animate() {
      animationFrameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    // Handle window resize
    function handleResize() {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      // On narrow screens back the camera off and lift the cube above the bottom sheet.
      const portrait = w < 1024;
      const distance = camera.aspect < 1 ? Math.min(1.55, 0.85 / camera.aspect) : 1;
      camera.position.setLength(Math.hypot(5, 5, 7) * distance);
      controls.maxDistance = 15 * distance;
      if (portrait) camera.setViewOffset(w, h, 0, h * 0.14, w, h);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    handleResize();
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      clearCubies(scene, cubiesRef.current);
      renderer.dispose();
      controls.dispose();
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild the cubies from the model after a reset, a size change or a scan.
  useEffect(() => {
    if (buildRequest === 0 || !sceneRef.current) return;
    clearCubies(sceneRef.current, cubiesRef.current);
    cubiesRef.current = createRubiksCube(sceneRef.current, modelForBuildRef.current);
    pivotRef.current.rotation.set(0, 0, 0);
    setCubeVersion((v) => v + 1);
  }, [buildRequest]);

  /** Replaces the cube shown with this model and rebuilds the 3D pieces. */
  const showModel = (next, options) => {
    player.close();
    load(next, options);
    modelForBuildRef.current = next;
    setBuildRequest((r) => r + 1);
  };

  const handleReset = () => showModel(createCube(model.n));
  const handleScanned = (cube) => {
    setScanOpen(false);
    showModel(cube, { marker: 'scan', touched: true });
    setTab('learn');
    setMobileTab('learn');
    setSheetOpen(true);
  };

  const handleSize = (n) => {
    if (n !== model.n) showModel(createCube(n));
  };

  // Moves made outside the solution player make its plan stale.
  const manualMove = (move) => {
    if (isAnimating) return;
    player.close();
    queueMove(move);
  };

  const handleScramble = () => {
    player.close();
    scramble();
  };

  const learning = (tab === 'learn' || mobileTab === 'learn') && !playerActive;

  // Highlight the pieces the current tutorial stage works on.
  useEffect(() => {
    if (isAnimating) return;
    let stage = 'solved';
    try {
      stage = stageOf(model);
    } catch {
      // No solver for this position: show the cube without highlights.
    }
    const highlight = learning && stage !== 'solved' ? STEPS[stage]?.highlight : null;
    setHighlight(cubiesRef.current, highlight ? highlight(model) : null, model.n);
  }, [model, learning, isAnimating, cubeVersion]);

  // Keyboard: face letters, Shift for counter-clockwise.
  useEffect(() => {
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
      const face = KEY_FACES[e.key.toLowerCase()];
      if (!face) return;
      e.preventDefault();
      manualMove(e.shiftKey ? `${face}'` : face);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const showSolved = touched && !isAnimating && isSolved(model);

  const tabButton = (id, current, set) => (
    <button
      key={id}
      onClick={() => set(id)}
      aria-pressed={current === id}
      className={`flex-1 py-1.5 text-sm font-bold uppercase tracking-wider rounded-md ${
        current === id ? 'bg-orange-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'
      }`}
    >
      {t(`tabs.${id}`)}
    </button>
  );

  const tabBody = (id) => {
    if (id === 'controls') return <ControlPanel onMove={manualMove} isAnimating={isAnimating} n={model.n} bare />;
    if (id === 'solve') return <SolvePanel player={player} isAnimating={isAnimating} />;
    return (
      <TutorialPanel
        model={model}
        isAnimating={isAnimating}
        run={(m) => { player.close(); return run(m); }}
      />
    );
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-cube-bg">
      {/* 3D Canvas */}
      <div ref={containerRef} className="w-full h-full" />

      {scanOpen && (
        <ScanModal n={model.n} current={model} onUse={handleScanned} onClose={() => setScanOpen(false)} />
      )}

      {showSolved && (
        <div className="absolute top-5 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="px-6 py-2 rounded-full bg-green-600/90 text-white font-display font-bold text-xl tracking-widest shadow-2xl">
            {t('solved.banner')}
          </div>
        </div>
      )}

      {/* Desktop */}
      <div className="absolute inset-0 hidden lg:flex justify-between p-5 pointer-events-none">
        <div className="pointer-events-auto flex flex-col">
          <ControlPanel onMove={manualMove} isAnimating={isAnimating} n={model.n} />
          <div className="panel mt-4 flex-1 max-h-[40vh]">
            <h2 className="m-0 mb-2 text-xl text-center text-orange-400 uppercase tracking-[0.2em] font-display font-bold">
              {t('history.title')}
            </h2>
            <HistoryLog history={history} />
          </div>
        </div>

        <div className="pointer-events-auto w-80 flex flex-col gap-4 max-h-full">
          <div className="panel">
            <div className="flex items-center justify-between">
              <h1 className="m-0 text-lg text-orange-400 uppercase tracking-[0.15em] font-display font-bold">
                {t('app.title')}
              </h1>
              <LanguageSwitch />
            </div>
            <SizeSelector n={model.n} onChange={handleSize} disabled={isAnimating} />
            <ActionPanel onScramble={handleScramble} onReset={handleReset} onScan={() => setScanOpen(true)} isAnimating={isAnimating} />
          </div>
          <div className="panel overflow-y-auto">
            <div className="flex gap-1 bg-black/40 rounded-lg p-1">
              {['solve', 'learn'].map((id) => tabButton(id, tab, setTab))}
            </div>
            {tabBody(tab)}
          </div>
        </div>
      </div>

      {/* Mobile: bottom sheet */}
      <div className="absolute top-3 right-3 lg:hidden pointer-events-auto">
        <LanguageSwitch />
      </div>
      <div className="absolute bottom-0 left-0 right-0 lg:hidden pointer-events-auto">
        <div className="panel rounded-t-xl rounded-b-none p-3 gap-3 max-h-[55dvh]">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <ActionPanel onScramble={handleScramble} onReset={handleReset} onScan={() => setScanOpen(true)} isAnimating={isAnimating} compact />
            </div>
            <button
              onClick={() => setSheetOpen((o) => !o)}
              aria-expanded={sheetOpen}
              aria-label={sheetOpen ? 'Collapse' : 'Expand'}
              className="control-btn w-10 text-base"
            >
              {sheetOpen ? '▾' : '▴'}
            </button>
          </div>
          {sheetOpen && (
            <>
              <SizeSelector n={model.n} onChange={handleSize} disabled={isAnimating} />
              <div className="flex gap-1 bg-black/40 rounded-lg p-1">
                {['controls', 'solve', 'learn'].map((id) => tabButton(id, mobileTab, setMobileTab))}
              </div>
              <div className="overflow-y-auto">{tabBody(mobileTab)}</div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
