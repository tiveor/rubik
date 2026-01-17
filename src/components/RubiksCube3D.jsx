import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { createRubiksCube, clearCubies } from '../utils/cubeCreator';
import { useRubiksCube } from '../hooks/useRubiksCube';
import { ControlPanel } from './ControlPanel';
import { ActionPanel } from './ActionPanel';
import { HistoryLog } from './HistoryLog';

export function RubiksCube3D() {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const cubiesRef = useRef([]);
  const pivotRef = useRef(new THREE.Object3D());
  const animationFrameRef = useRef(null);

  const [needsReset, setNeedsReset] = useState(false);

  const {
    isAnimating,
    history,
    queueMove,
    scramble,
    solve,
    reset
  } = useRubiksCube(sceneRef, pivotRef, cubiesRef);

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

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight.position.set(10, 20, 10);
    scene.add(dirLight);
    
    const backLight = new THREE.DirectionalLight(0xffffff, 0.5);
    backLight.position.set(-10, -10, -10);
    scene.add(backLight);

    // Add pivot to scene
    scene.add(pivotRef.current);

    // Create cube
    cubiesRef.current = createRubiksCube(scene);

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
      
      camera.aspect = containerRef.current.clientWidth / containerRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    }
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

  // Handle reset
  useEffect(() => {
    if (needsReset && sceneRef.current) {
      // Clear old cubies
      clearCubies(sceneRef.current, cubiesRef.current);
      
      // Create new cube
      cubiesRef.current = createRubiksCube(sceneRef.current);
      
      // Reset pivot
      pivotRef.current.rotation.set(0, 0, 0);
      
      setNeedsReset(false);
    }
  }, [needsReset]);

  const handleReset = () => {
    const shouldReset = reset();
    if (shouldReset) {
      setNeedsReset(true);
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-cube-bg">
      {/* 3D Canvas */}
      <div ref={containerRef} className="w-full h-full" />

      {/* UI Overlay */}
      <div className="absolute inset-0 flex justify-between p-5 pointer-events-none">
        {/* Left Panel - Controls */}
        <div className="pointer-events-auto hidden lg:flex flex-col">
          <ControlPanel onMove={queueMove} isAnimating={isAnimating} />
          <div className="panel mt-4 flex-1 max-h-[40vh]">
            <h2 className="m-0 mb-2 text-xl text-center text-orange-400 uppercase tracking-[0.2em] font-display font-bold">
              History
            </h2>
            <HistoryLog history={history} />
          </div>
        </div>

        {/* Right Panel - Actions */}
        <div className="pointer-events-auto">
          <ActionPanel
            onScramble={scramble}
            onSolve={solve}
            onReset={handleReset}
            isAnimating={isAnimating}
          />
        </div>
      </div>

      {/* Mobile Controls - Bottom */}
      <div className="absolute bottom-0 left-0 right-0 lg:hidden pointer-events-auto">
        <div className="panel rounded-t-xl rounded-b-none max-h-[35vh] overflow-y-auto">
          <ControlPanel onMove={queueMove} isAnimating={isAnimating} />
        </div>
      </div>
    </div>
  );
}
