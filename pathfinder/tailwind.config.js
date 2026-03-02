/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'pf-bg': '#0F1117',
        'pf-surface': '#1A1D27',
        'pf-surface-2': '#232638',
        'pf-accent': '#C8973A',
        'pf-accent-dim': '#8A6425',
        'pf-text': '#E8E4D9',
        'pf-text-muted': '#9A9488',
        'pf-success': '#4A9B6F',
        'pf-warning': '#C85A3A',
        'pf-border': '#2E3147',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['"Source Serif 4"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
