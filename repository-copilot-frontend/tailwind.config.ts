import type { Config } from 'tailwindcss'

// One stepped neutral scale. Each step has exactly one job, so a surface's
// colour tells you where it sits in the layout:
//   rail     recessed chrome (sidebar, info panel)
//   canvas   the reading area
//   surface  inputs, code blocks, anything you type into or read code from
//   raised   hover states, popovers, menus
//   line     dividers and borders
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        rail: '#0B0C0C',
        canvas: '#111312',
        surface: '#181B1A',
        raised: '#212524',
        line: {
          DEFAULT: '#272B2A',
          strong: '#353A38',
        },
        fg: {
          DEFAULT: '#ECEEEA',
          muted: '#A4A9A5',
          subtle: '#7A807C',
        },
        accent: {
          DEFAULT: '#2F7C80', // fills; white text on it passes AA
          hover: '#378D91',
          fg: '#82C8C8', // accent used as text or icon on dark
          wash: 'rgba(130, 200, 200, 0.08)',
        },
        bubble: '#588B90', // your own messages in the chat
        ok: '#4CB782',
        err: '#E5675B',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      boxShadow: {
        pop: '0 12px 32px -8px rgba(0, 0, 0, 0.6), 0 0 0 1px #272B2A',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        // Uses the standalone translate/scale properties, not transform, so
        // it composes with Tailwind's centring (-translate-x-1/2) instead of
        // overwriting it.
        'pop-in': {
          '0%': { opacity: '0', translate: '0 4px', scale: '0.98' },
          '100%': { opacity: '1', translate: '0 0', scale: '1' },
        },
        'pulse-dot': {
          '0%, 100%': { opacity: '0.25' },
          '50%': { opacity: '1' },
        },
        blink: {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out both',
        'pop-in': 'pop-in 0.16s cubic-bezier(0.2, 0.9, 0.3, 1) both',
        'pulse-dot': 'pulse-dot 1.4s ease-in-out infinite',
        blink: 'blink 1s step-end infinite',
        shimmer: 'shimmer 2s linear infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config
