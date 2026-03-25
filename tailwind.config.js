/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      boxShadow: {
        soft: '0 10px 30px rgba(0, 0, 0, 0.35)',
      },
      colors: {
        aurora: {
          violet: '#aa3bff',
          cyan: '#38bdf8',
          blue: '#3b82f6',
        },
      },
    },
  },
}

