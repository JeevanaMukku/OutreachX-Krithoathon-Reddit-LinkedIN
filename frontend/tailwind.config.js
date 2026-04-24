/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        mono: {
          100: '#d9d6d8',
          200: '#c0b8bc',
          300: '#a69ca1',
          400: '#8f8087',
          500: '#754f70',
          600: '#5c3e5c',
          700: '#3f2a3f',
          800: '#2a1a2a', // extended darker shade
          900: '#1a101a', // extended darkest shade
        },
      },
      animation: {
        'fade-in':    'fadeIn 0.4s ease-out',
        'fade-in-up': 'fadeInUp 0.6s ease-out forwards',
        'slide-up':   'slideUp 0.3s ease-out forwards',
        'pulse-soft': 'pulseSoft 2s infinite',
        'shimmer':    'shimmer 1.5s infinite',
      },
      keyframes: {
        fadeIn:    { from: { opacity: 0 }, to: { opacity: 1 } },
        fadeInUp:  { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideUp:   { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        pulseSoft: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.6 } },
        shimmer:   { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
    },
  },
  plugins: [],
}
