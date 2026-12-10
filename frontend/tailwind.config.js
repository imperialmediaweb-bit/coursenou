import colors from 'tailwindcss/colors';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FFF3EC',
          100: '#FFE3D3',
          200: '#FFC5A6',
          300: '#FF9F70',
          400: '#FF7A45',
          500: '#FF5A1F',
          600: '#E84A12',
          700: '#C23B0D',
          800: '#9A3010',
          900: '#7C2911',
        },
        gray: colors.stone,
        base: '#0E0D0B',
        surface: '#1A1815',
        border: '#2C2924',
        accent: '#FF5A1F',
        'accent-glow': '#FF7A45',
        muted: '#8C857A',
        prose: '#CFC8BB',
        white: '#F3EEE4',
        // Homepage editorial palette
        ink: '#0E0D0B',
        'ink-2': '#1A1815',
        'ink-line': '#2C2924',
        paper: '#F3EEE4',
        'paper-2': '#E6DECF',
        signal: '#FF5A1F',
        ash: '#8C857A',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        serif: ['Fraunces', 'Georgia', 'serif'],
        grotesk: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        hand: ['Caveat', 'cursive'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        sans: ['"Bricolage Grotesque"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '0.8' },
        },
        'typing-cursor': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        'progress-fill': {
          '0%': { width: '0%' },
          '100%': { width: '78%' },
        },
      },
      animation: {
        marquee: 'marquee 30s linear infinite',
        float: 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
        'typing-cursor': 'typing-cursor 1s steps(1) infinite',
        'progress-fill': 'progress-fill 2s ease-out forwards',
      },
    },
  },
  plugins: [],
};
