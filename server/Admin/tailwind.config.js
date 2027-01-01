// The colours are CSS variables in src/index.css, so light and dark share the same class names.
const colour = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: colour('canvas'),
        surface: colour('surface'),
        ink: colour('ink'),
        muted: colour('muted'),
        line: colour('line'),
        control: colour('control'),
        brand: { DEFAULT: colour('brand'), deep: colour('brand-deep'), soft: colour('brand-soft') },
        link: colour('link'),
        accent: { DEFAULT: colour('accent'), ink: colour('accent-ink'), soft: colour('accent-soft') },
        danger: { DEFAULT: colour('danger'), soft: colour('danger-soft') },
        warn: { DEFAULT: colour('warn'), soft: colour('warn-soft') },
        chart: { 1: colour('chart-1'), 2: colour('chart-2') },
      },
      // Two layers each: a tight one for the edge and a wide, faint one for the height.
      boxShadow: {
        soft: '0 1px 2px rgb(var(--shade) / calc(var(--shade-strength) * 0.7)), 0 8px 24px -8px rgb(var(--shade) / var(--shade-strength))',
        lift: '0 2px 4px rgb(var(--shade) / calc(var(--shade-strength) * 0.7)), 0 20px 48px -16px rgb(var(--shade) / calc(var(--shade-strength) * 2))',
      },
    },
  },
  plugins: [],
};
