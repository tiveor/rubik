/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'cube-bg': '#1a1a1a',
        'panel-bg': 'rgba(0, 0, 0, 0.85)',
        'rubik': {
          red: '#b90000',
          orange: '#ff5900',
          white: '#ffffff',
          yellow: '#ffd500',
          green: '#009b48',
          blue: '#0045ad',
        }
      },
      fontFamily: {
        'display': ['Orbitron', 'monospace'],
        'sans': ['Inter', 'system-ui', 'sans-serif'],
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
