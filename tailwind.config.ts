import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        duck: '#1D94A8',
        duckDeep: '#146A79',
        coral: '#1D94A8',
        gold: '#E8A33D',
        ink: '#08211E',
        inkSoft: '#526864',
        sand: '#FBF8F1'
      },
      borderRadius: {
        xl2: '22px'
      }
    }
  },
  plugins: []
};

export default config;
