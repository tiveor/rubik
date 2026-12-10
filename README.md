# 3D Interactive Rubik's Cube

A fully interactive 3D Rubik's Cube built with React, Three.js, Vite, and Tailwind CSS.

**Live demo:** https://alvarotech.dev/rubik/

## Features

- **3D Visualization**: Realistic Rubik's Cube rendering with proper colors and rotation animations
- **Manual Controls**: Individual face rotation controls (U, D, F, B, R, L and their inverses)
- **Scramble**: Randomly mix the cube with 20 moves
- **Undo all**: Return to the solved state by replaying the move history in reverse (not a general solver yet)
- **History Tracking**: Visual log of all moves performed
- **Keyboard Support**: Use keyboard shortcuts for quick moves (U, D, F, B, R, L + Shift for prime moves)
- **Responsive Design**: Optimized for both desktop and mobile devices
- **Smooth Animations**: Fluid rotation animations with proper easing

## Tech Stack

- **React 18**: Modern component-based UI
- **Vite**: Fast build tool and development server
- **Three.js**: 3D graphics rendering
- **Tailwind CSS**: Utility-first styling
- **OrbitControls**: Interactive 3D camera controls

## Project Structure

```
rubik/
├── src/
│   ├── components/
│   │   ├── RubiksCube3D.jsx    # Main 3D scene component
│   │   ├── ControlPanel.jsx    # Face rotation controls
│   │   ├── ActionPanel.jsx     # Scramble/Solve/Reset buttons
│   │   └── HistoryLog.jsx      # Move history display
│   ├── hooks/
│   │   └── useRubiksCube.js    # Custom hook for cube logic
│   ├── utils/
│   │   ├── constants.js        # Cube configuration & moves
│   │   ├── cubeCreator.js      # Cube geometry creation
│   │   └── rotationHandler.js  # Animation logic
│   ├── App.jsx                 # Root component
│   ├── main.jsx                # Entry point
│   └── index.css               # Global styles & Tailwind
├── v1/, V2/                    # Early single-file HTML prototypes (not part of the build)
├── docs/                       # Original spec
├── deploy.sh                   # Publishes the build to alvarotech.dev/rubik
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

## Installation

1. Install dependencies:
```bash
pnpm install
```

2. Start development server:
```bash
pnpm dev
```

3. Build for production:
```bash
pnpm build
```

4. Preview production build:
```bash
pnpm preview
```

## Usage

### Manual Controls

- Click the face buttons to rotate individual layers
- **U**: Upper face clockwise
- **D**: Down face clockwise
- **F**: Front face clockwise
- **B**: Back face clockwise
- **R**: Right face clockwise
- **L**: Left face clockwise
- Add **'** (prime) for counter-clockwise rotation (e.g., U')

### Keyboard Shortcuts

Press the face letters (U, D, F, B, R, L) directly. Hold Shift for prime moves.

### Actions

- **Mix Up**: Scramble the cube with 20 random moves
- **Solve**: Undo every move made so far, in reverse order
- **Reset**: Return to solved state immediately

### Camera Controls

- **Drag**: Rotate camera view
- **Scroll**: Zoom in/out
- **Touch**: Mobile pinch-to-zoom and drag

## Customization

### Modify Animation Speed

Edit `ANIMATION_SPEED` in `src/utils/constants.js`:

```javascript
export const ANIMATION_SPEED = 300; // milliseconds
```

### Change Cube Colors

Modify the `COLORS` object in `src/utils/constants.js`:

```javascript
export const COLORS = {
  R: 0xb90000,    // Red
  L: 0xff5900,    // Orange
  // ... etc
};
```

### Adjust Cube Size

Edit `CUBE_SIZE` and `SPACING` in `src/utils/constants.js`:

```javascript
export const CUBE_SIZE = 1;
export const SPACING = 0.05;
```

## Performance

- Optimized rendering with Three.js
- Smooth 60fps animations
- Efficient move queue processing
- Minimal re-renders with React hooks

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Contributing

Issues and pull requests are welcome.

## License

[MIT](LICENSE) © Alvaro Orellana

## Credits

Built with ❤️ using React, Three.js, and Tailwind CSS
