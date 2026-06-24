/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          red: '#FF6B6B',
          teal: '#4ECDC4',
          gold: '#FFD93D',
        },
        surface: {
          darkest: '#0F1117',
          darker: '#1A1D27',
          dark: '#252836',
        },
        text: {
          primary: '#FFFFFF',
          secondary: '#A0A4B8',
          muted: '#6C7080',
        },
        functional: {
          success: '#22C55E',
          error: '#EF4444',
          info: '#3B82F6',
          warning: '#F59E0B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(78, 205, 196, 0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(78, 205, 196, 0.6)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      backdropBlur: {
        glass: '20px',
      },
    },
  },
  plugins: [
    require('tailwindcss-animate'),
  ],
}
