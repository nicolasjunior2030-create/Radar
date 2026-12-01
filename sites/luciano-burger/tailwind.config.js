/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#0b0b0c', 900: '#111113', 850: '#161618', 800: '#1c1c1f', 700: '#26262a', 600: '#34343a' },
        flame: { 400: '#ff8a3d', 500: '#f26a1b', 600: '#d9530c' },
        ember: { 500: '#e63323', 600: '#c4231a' },
        gold: { 300: '#f5cf7a', 400: '#f0b545', 500: '#e29a1c' },
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'Impact', 'sans-serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 10px 40px -10px rgba(242,106,27,.55)',
        card: '0 20px 40px -24px rgba(0,0,0,.8)',
      },
      keyframes: {
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        pop: { '0%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.25)' }, '100%': { transform: 'scale(1)' } },
        spinSlow: { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        floaty: 'floaty 6s ease-in-out infinite',
        pop: 'pop .45s ease',
        spinSlow: 'spinSlow 40s linear infinite',
      },
    },
  },
  plugins: [],
};
