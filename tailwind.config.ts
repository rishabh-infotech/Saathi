import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        serif:  ['Playfair Display', 'Georgia', 'serif'],
        sans:   ['DM Sans', 'system-ui', 'sans-serif'],
        mono:   ['DM Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        sage: {
          50:  '#f0f7f0',
          100: '#ddeedd',
          200: '#c8ddc4',
          300: '#a8c5a0',
          400: '#82a87a',
          500: '#5e8a58',
          600: '#4a6e45',
          700: '#3a5537',
          800: '#2d4229',
          900: '#1a2d1a',
        },
        lavender: {
          50:  '#f4f0fb',
          100: '#e8def6',
          200: '#d4c4ee',
          300: '#c4b5d9',
          400: '#b4a0cd',
          500: '#9b84c4',
          600: '#7b5ea7',
          700: '#5f4480',
          800: '#432f5c',
          900: '#2a1c3a',
        },
        navy: {
          50:  '#eef0f8',
          100: '#d0d4ed',
          200: '#a8aed8',
          300: '#7880c0',
          400: '#5560ad',
          500: '#3d4580',
          600: '#2d3561',
          700: '#232a4f',
          800: '#171d38',
          900: '#0e1222',
        },
      },
      animation: {
        'breathe':      'breathe 4s ease-in-out infinite',
        'float':        'float 6s ease-in-out infinite',
        'pulse-slow':   'pulse 3s ease-in-out infinite',
        'bounce-dot':   'bounceDot 0.9s infinite',
        'slide-up':     'slideUp 0.5s cubic-bezier(0.16,1,0.3,1)',
        'fade-in':      'fadeIn 0.4s ease',
        'scale-in':     'scaleIn 0.3s cubic-bezier(0.16,1,0.3,1)',
        'shimmer':      'shimmer 2s linear infinite',
      },
      keyframes: {
        breathe: {
          '0%,100%': { transform: 'scale(1)',    opacity: '0.8' },
          '50%':     { transform: 'scale(1.15)',  opacity: '1'   },
        },
        float: {
          '0%,100%': { transform: 'translateY(0px)'   },
          '50%':     { transform: 'translateY(-12px)' },
        },
        bounceDot: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%':     { transform: 'translateY(-5px)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to:   { opacity: '1', transform: 'translateY(0)'    },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.95)' },
          to:   { opacity: '1', transform: 'scale(1)'    },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition:  '200% 0' },
        },
      },
      boxShadow: {
        'glow-sage':     '0 0 24px rgba(168,197,160,0.35)',
        'glow-lavender': '0 0 24px rgba(196,181,217,0.30)',
        'card':          '0 4px 24px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.04)',
        'card-dark':     '0 4px 32px rgba(0,0,0,0.45), 0 1px 4px rgba(0,0,0,0.3)',
      },
    },
  },
  plugins: [],
} satisfies Config
