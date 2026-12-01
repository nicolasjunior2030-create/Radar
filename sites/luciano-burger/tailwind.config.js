/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#0c0c0c', 900: '#131313', 850: '#181818', 800: '#1f1f1f', 700: '#2a2a2a', 600: '#3a3a3a' },
        paper: { DEFAULT: '#f3eee5', dim: '#b9b3a8', mute: '#8a857c' },
        mustard: { DEFAULT: '#e3a21a', light: '#f0b93f', dark: '#b97f0b' },
        whats: '#1fae55',
      },
      fontFamily: {
        sans: ['"Archivo Variable"', 'Archivo', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
