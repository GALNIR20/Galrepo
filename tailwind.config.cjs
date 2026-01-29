/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'milestone-brief': '#6366f1',
        'milestone-pre-concept': '#06b6d4',
        'milestone-concept': '#8b5cf6',
        'milestone-art-sketch': '#ec4899',
        'milestone-sketch': '#f59e0b',
        'milestone-i-phase': '#3b82f6'
      }
    }
  },
  plugins: []
};
