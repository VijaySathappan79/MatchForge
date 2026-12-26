/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        swiss: {
          paper: '#FAFAF8',
          white: '#FFFFFF',
          tint: '#F3F3F0',
          graphite: '#171717',
          grey: '#737373',
          grid: '#E5E5E5',
          red: '#E53935',
          cobalt: '#2457D6',
          green: '#16845B',
          amber: '#D99016',
          darkCanvas: '#111111',
          darkSurface: '#171717',
          darkTint: '#1F1F1F',
          darkGrid: '#2C2C2C',
          darkInk: '#F5F5F3',
          darkGrey: '#9A9A9A',
        },
      },
      fontFamily: {
        sans: ['"Helvetica Neue"', 'Inter', 'Arial', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      keyframes: {
        'swiss-enter': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'swiss-enter': 'swiss-enter 0.18s ease-out',
      },
    },
  },
  plugins: [],
};
