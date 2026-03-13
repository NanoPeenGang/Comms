/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        gaming: {
          bg: '#0f0f1a',
          sidebar: '#13131f',
          panel: '#1a1a2e',
          card: '#16213e',
          border: '#2a2a4a',
          accent: '#7c3aed',
          'accent-hover': '#6d28d9',
          cyan: '#06b6d4',
          text: '#e2e8f0',
          muted: '#64748b',
          online: '#22c55e',
          idle: '#f59e0b',
          dnd: '#ef4444',
          offline: '#64748b',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'speak': 'speak 0.5s ease-in-out infinite alternate',
        'slide-in': 'slide-in 0.2s ease-out',
        'fade-in': 'fade-in 0.15s ease-out',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(124, 58, 237, 0.4)' },
          '50%': { boxShadow: '0 0 20px rgba(124, 58, 237, 0.8)' }
        },
        'speak': {
          '0%': { boxShadow: '0 0 0 2px rgba(124, 58, 237, 0.6)' },
          '100%': { boxShadow: '0 0 0 4px rgba(124, 58, 237, 1)' }
        },
        'slide-in': {
          from: { transform: 'translateX(-10px)', opacity: '0' },
          to: { transform: 'translateX(0)', opacity: '1' }
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' }
        }
      }
    }
  },
  plugins: []
};
