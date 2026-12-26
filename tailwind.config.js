/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        swiss: {
          paper: '#EFECE5',
          white: '#F8F6F1',
          tint: '#E7E2D8',
          graphite: '#1C1B19',
          grey: '#625E56',
          grid: '#D8D2C6',
          red: '#D63F35',
          cobalt: '#2453B8',
          green: '#1A7A58',
          amber: '#C48112',
          darkCanvas: '#0D0D0D',
          darkSurface: '#151515',
          darkTint: '#1D1D1D',
          darkGrid: '#2A2A2A',
          darkInk: '#F4F3EE',
          darkGrey: '#9C9A93',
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
