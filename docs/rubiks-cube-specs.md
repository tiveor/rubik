# 3D Rubik's Cube - Implementation Prompt

Build an interactive 3D Rubik's Cube web application with manual solving, scrambling, and auto-solving capabilities. Support 3x3, 4x4, and 5x5 cube sizes with a size selector at initialization.

## Core Requirements

### 1. Cube Size Selection
- **Size selector dropdown**: 3x3, 4x4, 5x5 options at startup
- **Default**: 3x3 cube
- **Dynamic generation**: Generate cube structure based on selected size
- **Notation adjustments**: Adapt move notation for inner layers (4x4: r, l, u, d; 5x5: 2R, 2L, 2U, 2D)

### 2. 3D Visualization (Three.js)
- **Renderer**: WebGLRenderer with antialiasing
- **Camera**: PerspectiveCamera (FOV 50°) with OrbitControls (zoom, rotate, pan)
- **Cube construction**:
  - Individual cubelets as BoxGeometry (1x1x1 units, 0.05 gap between pieces)
  - Rounded edges via EdgesGeometry
  - Group cubelets by layers for rotation
- **Materials**: MeshStandardMaterial per face (roughness 0.7, metalness 0.1)
- **Colors**: White, Yellow, Red, Orange, Blue, Green (standard Rubik's colors)
- **Lighting**:
  - AmbientLight (intensity 0.6)
  - DirectionalLight (intensity 0.8, position [5, 5, 5], shadows enabled)
- **Animation**: GSAP or Tween.js for smooth 300ms rotations (easeInOutQuad)

### 3. Manual Interaction
- **Click-and-drag rotation**: 
  - Use Raycaster to detect face clicks
  - Calculate drag direction relative to face normal
  - Rotate 90° in drag direction
- **Keyboard controls**: Standard notation (U/U'/D/D'/L/L'/R/R'/F/F'/B/B' + modifiers for larger cubes)
- **Touch support**: Swipe gestures for mobile
- **Rotation locking**: Prevent simultaneous rotations (state machine: IDLE, ANIMATING, DRAGGING)
- **Move history**: Store last 50 moves with undo/redo
- **Move counter**: Display current move count

### 4. Scramble Function
- **Random move generation**:
  - 25 random moves for 3x3
  - 40 moves for 4x4
  - 60 moves for 5x5
  - Avoid consecutive same-face moves
- **Animated vs instant**: Option to show scramble animation or apply instantly
- **Reset move counter** after scramble

### 5. Auto-Solve Function
- **Solving approach**:
  - 3x3: Use Kociemba's two-phase algorithm (optimal <30 moves) or layer-by-layer
  - 4x4/5x5: Reduction method (solve centers → pair edges → solve as 3x3)
  - Use Web Worker to prevent UI blocking
- **Solution display**: 
  - Show full move sequence in notation (e.g., "U R U' L' D2 F...")
  - Highlight current move during playback
  - Display move counter: "Step 5/23"
- **Step-by-step navigation controls**:
  - **Previous button** (◀): Go back one move, undo last rotation
  - **Next button** (▶): Execute next move in sequence
  - **First button** (⏮): Jump to start, reset cube to pre-solve state
  - **Last button** (⏭): Jump to end, apply all remaining moves instantly
  - Disable previous/first when at step 0
  - Disable next/last when at final step
- **Auto-solve playback**:
  - **Play/Pause button** (▶/⏸): Start/stop automatic playback
  - **Speed slider**: Configure delay between moves (0.1s - 5s range)
    - Default: 1 second
    - Fast: 0.1-0.5s for quick demonstration
    - Slow: 2-5s for learning/following along
  - Display current playback speed (e.g., "1.5s per move")
  - Pause on any step, resume from current position
  - Stop button resets to beginning
- **Loading indicator** during solve computation

### 6. State Management
```typescript
interface CubeState {
  size: 3 | 4 | 5;
  stickers: string[]; // Color array for all facelets
  moveHistory: Move[];
  moveCount: number;
  isSolved: boolean;
}

interface Move {
  notation: string; // "U", "R'", "2R", etc.
  timestamp: number;
}

interface SolutionPlayback {
  solution: Move[];
  currentStep: number; // 0 = start, solution.length = complete
  isPlaying: boolean;
  playbackSpeed: number; // milliseconds between moves (100-5000)
  cubeStateAtStart: CubeState; // Store state before solving for reset
}
```
- **Persistence**: Auto-save to localStorage, restore on reload
- **Validation**: Check cube state validity after each move
- **Solution playback state**: Track current step, play/pause status, speed setting

### 7. User Interface
- **Layout**:
  - Canvas taking 70% width (desktop) or full width (mobile)
  - Control panel sidebar with:
    - **Size selector** (3x3, 4x4, 5x5) - only enabled when solved
    - **Scramble** button
    - **Solve** button (with loading state)
    - **Reset** button
    - **Undo/Redo** buttons
    - **Move counter** display
    - **Animation speed slider** (50-1000ms)
- **Solution playback controls** (visible when solution exists):
  - **Navigation buttons**: First (⏮) | Previous (◀) | Play/Pause (▶/⏸) | Next (▶) | Last (⏭)
  - **Progress indicator**: "Step 5 of 23"
  - **Playback speed slider**: 0.1s - 5s per move with value display
  - **Solution sequence display**: Scrollable move list with current move highlighted
- **Move history panel**: Scrollable list in standard notation

## Technical Stack
- **Language**: TypeScript
- **Framework**: React 18+ with Vite
- **3D**: Three.js
- **Animation**: GSAP or Tween.js
- **Styling**: Tailwind CSS
- **State**: React Context + useReducer or Zustand

## Key Implementation Details

### Solution Playback System
```typescript
interface SolutionController {
  solution: string[];
  currentStep: number;
  isPlaying: boolean;
  playbackSpeed: number;
  timer: NodeJS.Timeout | null;
}

// Navigation functions
function stepForward() {
  if (currentStep < solution.length) {
    executeMove(solution[currentStep]);
    currentStep++;
    updateUI();
  }
}

function stepBackward() {
  if (currentStep > 0) {
    currentStep--;
    const inverseMove = getInverseMove(solution[currentStep]);
    executeMove(inverseMove);
    updateUI();
  }
}

function jumpToStart() {
  // Apply all inverse moves in reverse order
  for (let i = currentStep - 1; i >= 0; i--) {
    executeMove(getInverseMove(solution[i]), false); // no animation
  }
  currentStep = 0;
  renderCubeState();
}

function jumpToEnd() {
  // Apply remaining moves instantly
  for (let i = currentStep; i < solution.length; i++) {
    executeMove(solution[i], false); // no animation
  }
  currentStep = solution.length;
  renderCubeState();
}

// Auto-playback
function togglePlayback() {
  isPlaying = !isPlaying;
  if (isPlaying) {
    playNextMove();
  } else {
    clearTimeout(timer);
  }
}

function playNextMove() {
  if (currentStep >= solution.length) {
    isPlaying = false;
    return;
  }
  
  stepForward();
  
  if (isPlaying && currentStep < solution.length) {
    timer = setTimeout(playNextMove, playbackSpeed);
  }
}

function setPlaybackSpeed(milliseconds: number) {
  playbackSpeed = milliseconds;
  // Restart timer if currently playing
  if (isPlaying) {
    clearTimeout(timer);
    timer = setTimeout(playNextMove, playbackSpeed);
  }
}

// Inverse move helper
function getInverseMove(move: string): string {
  if (move.endsWith("'")) return move.slice(0, -1);
  if (move.endsWith("2")) return move;
  return move + "'";
}
```

### Cube Generation (Size-Agnostic)
```typescript
function generateCube(size: number) {
  const cubelets = [];
  const offset = (size - 1) / 2;
  
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      for (let z = 0; z < size; z++) {
        // Skip internal pieces (not visible)
        if (x > 0 && x < size-1 && 
            y > 0 && y < size-1 && 
            z > 0 && z < size-1) continue;
            
        const cubelet = createCubelet(
          (x - offset) * 1.05,
          (y - offset) * 1.05,
          (z - offset) * 1.05
        );
        cubelets.push(cubelet);
      }
    }
  }
  return cubelets;
}
```

### Rotation Logic
```typescript
function rotateFace(face: string, direction: 1 | -1) {
  // 1. Identify affected cubelets based on face and cube size
  const layer = getLayerCubelets(face, cubeSize);
  
  // 2. Create temporary Group
  const rotationGroup = new THREE.Group();
  layer.forEach(c => rotationGroup.add(c));
  
  // 3. Animate rotation
  const axis = getRotationAxis(face); // X, Y, or Z
  const angle = (Math.PI / 2) * direction;
  await animateRotation(rotationGroup, axis, angle, 300);
  
  // 4. Update state and remove group
  updateCubeState(face, direction);
  layer.forEach(c => scene.add(c));
}
```

### Scramble Implementation
```typescript
function generateScramble(size: number): string[] {
  const moveCount = size === 3 ? 25 : size === 4 ? 40 : 60;
  const moves = [];
  const faces = ['U', 'D', 'L', 'R', 'F', 'B'];
  const modifiers = ['', '\'', '2'];
  
  // Add inner layer notation for 4x4 and 5x5
  const allMoves = size > 3 
    ? [...faces, ...faces.map(f => f.toLowerCase())]
    : faces;
  
  for (let i = 0; i < moveCount; i++) {
    let move;
    do {
      const face = allMoves[Math.floor(Math.random() * allMoves.length)];
      const mod = modifiers[Math.floor(Math.random() * modifiers.length)];
      move = face + mod;
    } while (moves[i-1] && moves[i-1][0] === move[0]);
    
    moves.push(move);
  }
  return moves;
}
```

## Professional Code Architecture

### Technology Stack
- **Language**: TypeScript (strict mode)
- **Framework**: React 18+ with Vite
- **3D Library**: Three.js
- **Animation**: GSAP or Tween.js
- **Styling**: Tailwind CSS or CSS Modules
- **State Management**: React Context + useReducer or Zustand
- **Build Tool**: Vite for development and production

### Project Structure
```
rubiks-cube-3d/
├── src/
│   ├── components/
│   │   ├── Canvas/
│   │   │   ├── Canvas3D.tsx           # Main 3D canvas wrapper
│   │   │   └── index.ts
│   │   ├── Controls/
│   │   │   ├── ControlPanel.tsx       # Main control container
│   │   │   ├── SizeSelector.tsx       # 3x3/4x4/5x5 dropdown
│   │   │   ├── ActionButtons.tsx      # Scramble/Solve/Reset
│   │   │   ├── HistoryControls.tsx    # Undo/Redo
│   │   │   ├── AnimationSpeedSlider.tsx
│   │   │   └── index.ts
│   │   ├── SolutionPlayback/
│   │   │   ├── PlaybackControls.tsx   # Play/Pause/Step buttons
│   │   │   ├── PlaybackSpeedSlider.tsx
│   │   │   ├── ProgressIndicator.tsx  # Step X of Y display
│   │   │   ├── SolutionSequence.tsx   # Move list with highlight
│   │   │   └── index.ts
│   │   ├── Display/
│   │   │   ├── MoveCounter.tsx
│   │   │   ├── MoveHistory.tsx
│   │   │   └── index.ts
│   │   └── ui/                        # Reusable UI components
│   │       ├── Button.tsx
│   │       ├── Slider.tsx
│   │       ├── Select.tsx
│   │       └── index.ts
│   ├── lib/
│   │   ├── cube/
│   │   │   ├── CubeEngine.ts          # Core cube logic class
│   │   │   ├── CubeState.ts           # State representation
│   │   │   ├── MoveParser.ts          # Parse notation strings
│   │   │   ├── MoveExecutor.ts        # Execute moves on state
│   │   │   ├── Scrambler.ts           # Generate scrambles
│   │   │   ├── Solver.ts              # Solve algorithm wrapper
│   │   │   ├── Validator.ts           # Validate cube states
│   │   │   └── index.ts
│   │   ├── three/
│   │   │   ├── SceneManager.ts        # Three.js scene setup
│   │   │   ├── CubeRenderer.ts        # Visual cube rendering
│   │   │   ├── CubeletFactory.ts      # Create cubelet meshes
│   │   │   ├── AnimationController.ts # Handle rotations
│   │   │   ├── InteractionHandler.ts  # Raycasting & input
│   │   │   └── index.ts
│   │   ├── playback/
│   │   │   ├── SolutionController.ts  # Playback state machine
│   │   │   ├── PlaybackEngine.ts      # Timer-based execution
│   │   │   └── index.ts
│   │   └── utils/
│   │       ├── storage.ts             # LocalStorage wrapper
│   │       ├── debounce.ts
│   │       ├── constants.ts           # Color maps, defaults
│   │       └── index.ts
│   ├── hooks/
│   │   ├── useCubeState.ts           # Main cube state hook
│   │   ├── useThreeScene.ts          # Three.js scene hook
│   │   ├── useSolutionPlayback.ts    # Playback controls hook
│   │   ├── useKeyboardControls.ts    # Keyboard shortcuts
│   │   ├── useLocalStorage.ts        # Persistence hook
│   │   └── index.ts
│   ├── context/
│   │   ├── CubeContext.tsx           # Global cube state
│   │   ├── PlaybackContext.tsx       # Solution playback state
│   │   └── index.ts
│   ├── types/
│   │   ├── cube.types.ts             # Cube-related types
│   │   ├── three.types.ts            # Three.js types
│   │   ├── playback.types.ts         # Playback types
│   │   └── index.ts
│   ├── workers/
│   │   └── solver.worker.ts          # Web Worker for solving
│   ├── styles/
│   │   └── global.css
│   ├── App.tsx
│   └── main.tsx
├── public/
│   └── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js (optional)
└── README.md
```

### Core Type Definitions

```typescript
// types/cube.types.ts
export type CubeSize = 3 | 4 | 5;
export type Face = 'U' | 'D' | 'L' | 'R' | 'F' | 'B';
export type Color = 'white' | 'yellow' | 'red' | 'orange' | 'blue' | 'green';
export type Direction = 1 | -1; // Clockwise or counterclockwise

export interface Move {
  notation: string;
  face: Face;
  direction: Direction;
  layer?: number; // For 4x4 and 5x5
  timestamp: number;
}

export interface CubeState {
  size: CubeSize;
  stickers: Color[]; // All facelet colors
  moveHistory: Move[];
  moveCount: number;
  isSolved: boolean;
}

export interface CubeConfig {
  size: CubeSize;
  animationSpeed: number;
  colors: Record<Face, Color>;
}

// types/playback.types.ts
export interface SolutionPlayback {
  solution: Move[];
  currentStep: number;
  isPlaying: boolean;
  playbackSpeed: number;
  startState: CubeState;
}

export type PlaybackAction = 
  | { type: 'PLAY' }
  | { type: 'PAUSE' }
  | { type: 'STEP_FORWARD' }
  | { type: 'STEP_BACKWARD' }
  | { type: 'JUMP_TO_START' }
  | { type: 'JUMP_TO_END' }
  | { type: 'SET_SPEED'; payload: number }
  | { type: 'SET_SOLUTION'; payload: Move[] };
```

### Core Classes (Object-Oriented Approach)

```typescript
// lib/cube/CubeEngine.ts
export class CubeEngine {
  private state: CubeState;
  private validator: Validator;
  private moveExecutor: MoveExecutor;
  
  constructor(size: CubeSize) {
    this.state = this.initializeState(size);
    this.validator = new Validator();
    this.moveExecutor = new MoveExecutor(size);
  }
  
  public executeMove(move: Move): void {
    this.moveExecutor.apply(this.state, move);
    this.state.moveHistory.push(move);
    this.state.moveCount++;
    this.state.isSolved = this.validator.isSolved(this.state);
  }
  
  public undo(): Move | null {
    const lastMove = this.state.moveHistory.pop();
    if (!lastMove) return null;
    
    const inverseMove = this.getInverseMove(lastMove);
    this.moveExecutor.apply(this.state, inverseMove);
    this.state.moveCount--;
    return lastMove;
  }
  
  public getState(): CubeState {
    return { ...this.state };
  }
  
  public setState(newState: CubeState): void {
    this.state = newState;
  }
  
  private initializeState(size: CubeSize): CubeState { /* ... */ }
  private getInverseMove(move: Move): Move { /* ... */ }
}

// lib/three/SceneManager.ts
export class SceneManager {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public controls: OrbitControls;
  
  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.camera = this.createCamera();
    this.renderer = this.createRenderer(canvas);
    this.controls = this.createControls();
    this.setupLighting();
  }
  
  private createCamera(): THREE.PerspectiveCamera {
    const camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.set(5, 5, 7);
    return camera;
  }
  
  private createRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    return renderer;
  }
  
  private setupLighting(): void {
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(5, 5, 5);
    directional.castShadow = true;
    this.scene.add(ambient, directional);
  }
  
  public animate(callback: () => void): void {
    const animate = () => {
      requestAnimationFrame(animate);
      this.controls.update();
      callback();
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }
  
  public resize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
  
  public dispose(): void {
    this.renderer.dispose();
  }
}

// lib/playback/SolutionController.ts
export class SolutionController {
  private state: SolutionPlayback;
  private timer: NodeJS.Timeout | null = null;
  private onStepChange?: (step: number) => void;
  
  constructor(solution: Move[], startState: CubeState) {
    this.state = {
      solution,
      currentStep: 0,
      isPlaying: false,
      playbackSpeed: 1000,
      startState
    };
  }
  
  public play(onStep: (move: Move) => void): void {
    if (this.state.isPlaying) return;
    this.state.isPlaying = true;
    this.playNextMove(onStep);
  }
  
  public pause(): void {
    this.state.isPlaying = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
  
  public stepForward(executeMove: (move: Move) => void): boolean {
    if (this.state.currentStep >= this.state.solution.length) return false;
    
    const move = this.state.solution[this.state.currentStep];
    executeMove(move);
    this.state.currentStep++;
    this.onStepChange?.(this.state.currentStep);
    return true;
  }
  
  public stepBackward(executeMove: (move: Move) => void): boolean {
    if (this.state.currentStep <= 0) return false;
    
    this.state.currentStep--;
    const move = this.state.solution[this.state.currentStep];
    const inverseMove = this.getInverseMove(move);
    executeMove(inverseMove);
    this.onStepChange?.(this.state.currentStep);
    return true;
  }
  
  public jumpToStart(cubeEngine: CubeEngine): void {
    cubeEngine.setState(this.state.startState);
    this.state.currentStep = 0;
    this.onStepChange?.(this.state.currentStep);
  }
  
  public jumpToEnd(executeMove: (move: Move, animate: boolean) => void): void {
    while (this.state.currentStep < this.state.solution.length) {
      executeMove(this.state.solution[this.state.currentStep], false);
      this.state.currentStep++;
    }
    this.onStepChange?.(this.state.currentStep);
  }
  
  public setSpeed(milliseconds: number): void {
    this.state.playbackSpeed = milliseconds;
  }
  
  public getState(): SolutionPlayback {
    return { ...this.state };
  }
  
  private playNextMove(onStep: (move: Move) => void): void {
    if (this.state.currentStep >= this.state.solution.length) {
      this.pause();
      return;
    }
    
    const move = this.state.solution[this.state.currentStep];
    onStep(move);
    this.state.currentStep++;
    this.onStepChange?.(this.state.currentStep);
    
    if (this.state.isPlaying) {
      this.timer = setTimeout(
        () => this.playNextMove(onStep),
        this.state.playbackSpeed
      );
    }
  }
  
  private getInverseMove(move: Move): Move {
    const inverse = { ...move };
    inverse.direction = (move.direction === 1 ? -1 : 1) as Direction;
    inverse.notation = move.notation.includes("'") 
      ? move.notation.replace("'", "")
      : move.notation + "'";
    return inverse;
  }
}
```

### Custom React Hooks

```typescript
// hooks/useCubeState.ts
export function useCubeState(initialSize: CubeSize) {
  const [cubeEngine] = useState(() => new CubeEngine(initialSize));
  const [state, setState] = useState<CubeState>(cubeEngine.getState());
  
  const executeMove = useCallback((move: Move) => {
    cubeEngine.executeMove(move);
    setState(cubeEngine.getState());
  }, [cubeEngine]);
  
  const undo = useCallback(() => {
    const lastMove = cubeEngine.undo();
    if (lastMove) setState(cubeEngine.getState());
    return lastMove;
  }, [cubeEngine]);
  
  const reset = useCallback(() => {
    cubeEngine.setState(createInitialState(initialSize));
    setState(cubeEngine.getState());
  }, [cubeEngine, initialSize]);
  
  return { state, executeMove, undo, reset, cubeEngine };
}

// hooks/useSolutionPlayback.ts
export function useSolutionPlayback(
  solution: Move[] | null,
  cubeEngine: CubeEngine,
  executeMove: (move: Move, animate?: boolean) => void
) {
  const [controller, setController] = useState<SolutionController | null>(null);
  const [playbackState, setPlaybackState] = useState<SolutionPlayback | null>(null);
  
  useEffect(() => {
    if (solution) {
      const startState = cubeEngine.getState();
      const newController = new SolutionController(solution, startState);
      setController(newController);
      setPlaybackState(newController.getState());
    }
  }, [solution, cubeEngine]);
  
  const play = useCallback(() => {
    controller?.play((move) => {
      executeMove(move, true);
      setPlaybackState(controller.getState());
    });
  }, [controller, executeMove]);
  
  const pause = useCallback(() => {
    controller?.pause();
    setPlaybackState(controller?.getState() || null);
  }, [controller]);
  
  const stepForward = useCallback(() => {
    controller?.stepForward(executeMove);
    setPlaybackState(controller?.getState() || null);
  }, [controller, executeMove]);
  
  const stepBackward = useCallback(() => {
    controller?.stepBackward(executeMove);
    setPlaybackState(controller?.getState() || null);
  }, [controller, executeMove]);
  
  return {
    playbackState,
    play,
    pause,
    stepForward,
    stepBackward,
    jumpToStart: () => controller?.jumpToStart(cubeEngine),
    jumpToEnd: () => controller?.jumpToEnd(executeMove),
    setSpeed: (speed: number) => controller?.setSpeed(speed)
  };
}

// hooks/useThreeScene.ts
export function useThreeScene(
  canvasRef: RefObject<HTMLCanvasElement>,
  cubeSize: CubeSize
) {
  const [sceneManager, setSceneManager] = useState<SceneManager | null>(null);
  const [cubeRenderer, setCubeRenderer] = useState<CubeRenderer | null>(null);
  
  useEffect(() => {
    if (!canvasRef.current) return;
    
    const manager = new SceneManager(canvasRef.current);
    const renderer = new CubeRenderer(manager.scene, cubeSize);
    
    setSceneManager(manager);
    setCubeRenderer(renderer);
    
    manager.animate(() => {
      // Animation loop callback
    });
    
    const handleResize = () => manager.resize();
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      manager.dispose();
    };
  }, [canvasRef, cubeSize]);
  
  return { sceneManager, cubeRenderer };
}
```

### Reusable UI Components

```typescript
// components/ui/Button.tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className,
  ...props
}) => {
  const baseStyles = 'rounded font-medium transition-colors disabled:opacity-50';
  const variantStyles = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'bg-gray-200 hover:bg-gray-300 text-gray-800',
    danger: 'bg-red-600 hover:bg-red-700 text-white'
  };
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };
  
  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className || ''}`}
      {...props}
    >
      {icon && <span className="mr-2">{icon}</span>}
      {children}
    </button>
  );
};

// components/ui/Slider.tsx
interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  label?: string;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
}

export const Slider: React.FC<SliderProps> = ({
  value,
  min,
  max,
  step = 1,
  label,
  onChange,
  formatValue = (v) => v.toString()
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium mb-2">
          {label}: {formatValue(value)}
        </label>
      )}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
      />
    </div>
  );
};
```

### Build Configuration

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@lib': path.resolve(__dirname, './src/lib'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
      '@types': path.resolve(__dirname, './src/types'),
      '@utils': path.resolve(__dirname, './src/utils')
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'three': ['three'],
          'react-vendor': ['react', 'react-dom']
        }
      }
    }
  },
  worker: {
    format: 'es'
  }
});

// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"],
      "@components/*": ["./src/components/*"],
      "@lib/*": ["./src/lib/*"],
      "@hooks/*": ["./src/hooks/*"],
      "@types/*": ["./src/types/*"],
      "@utils/*": ["./src/utils/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}

// package.json
{
  "name": "rubiks-cube-3d",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0",
    "type-check": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "three": "^0.160.0",
    "@react-three/drei": "^9.96.0",
    "gsap": "^3.12.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@types/three": "^0.160.0",
    "@typescript-eslint/eslint-plugin": "^6.0.0",
    "@typescript-eslint/parser": "^6.0.0",
    "@vitejs/plugin-react": "^4.2.0",
    "eslint": "^8.56.0",
    "eslint-plugin-react-hooks": "^4.6.0",
    "eslint-plugin-react-refresh": "^0.4.5",
    "typescript": "^5.3.0",
    "vite": "^5.0.0"
  }
}
```

### Development Guidelines

1. **Code Organization**:
   - One component/class per file
   - Use index.ts for clean exports
   - Separate business logic from UI components
   - Keep TypeScript strict mode enabled

2. **Naming Conventions**:
   - PascalCase for components and classes
   - camelCase for functions and variables
   - UPPER_SNAKE_CASE for constants
   - Descriptive names over abbreviations

3. **Component Structure**:
   - Define Props interface above each component
   - Use functional components with hooks
   - Extract complex logic to custom hooks
   - Keep components under 200 lines

4. **State Management**:
   - Use Context API for global state
   - Local state for component-specific data
   - Reducers for complex state logic
   - Memoize expensive computations with useMemo/useCallback

5. **Performance Best Practices**:
   - Lazy load heavy dependencies
   - Debounce expensive operations
   - Use Web Workers for solving algorithms
   - Implement proper cleanup in useEffect

6. **Type Safety**:
   - Define explicit types for all props and state
   - Use union types for constrained values
   - Avoid 'any' type - use 'unknown' if necessary
   - Export types from dedicated type files

7. **Error Handling**:
   - Try-catch blocks for async operations
   - Validate user input before processing
   - Provide meaningful error messages
   - Gracefully handle WebGL unavailability

### Build Process
```bash
# Development
npm run dev          # Start development server

# Production
npm run type-check   # Check TypeScript errors
npm run lint         # Run ESLint
npm run build        # Build for production (outputs to dist/)
npm run preview      # Preview production build

# Deploy dist/ folder to any static hosting service
```

### Performance Optimization
- **60fps target**: Use requestAnimationFrame loop
- **Debounce**: Expensive operations (state validation, localStorage saves)
- **Tree shaking**: Import only needed Three.js modules
- **Lazy loading**: Load solving algorithm library on demand

## Deliverables
Single HTML file (or React app bundle) with:
1. Size selector (3x3, 4x4, 5x5) that rebuilds cube
2. Interactive 3D cube with click-drag rotation
3. Keyboard shortcuts for all moves
4. Scramble button (animated)
5. Auto-solve button with solution display
6. **Solution playback controls**:
   - Step forward/backward buttons
   - Jump to start/end buttons
   - Play/Pause auto-playback
   - Configurable speed slider (0.1s - 5s per move)
   - Progress indicator (current step / total steps)
   - Highlighted current move in solution sequence
7. Undo/redo functionality
8. Move counter and history
9. Persistent state across sessions
