/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    './app/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B132B', light: '#111827' },
        teal: { 400: '#2DD4BF', 500: '#14B8A6', 600: '#0D9488' },
        slate: {
          700: '#334155', 800: '#1E293B', 900: '#0F172A',
          300: '#CBD5E1', 400: '#94A3B8', 100: '#F1F5F9'
        },
      },
      fontFamily: { sans: ['Inter', 'sans-serif'] },
      animation: {
        'spin-slow': 'spin 2s linear infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};
