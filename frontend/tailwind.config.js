/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f2f9f4',
          100: '#e1f2e6',
          200: '#c4e5ce',
          300: '#97d1ab',
          400: '#63b582',
          500: '#3c9860',
          600: '#2d7c4c',
          700: '#25633e',
          800: '#204f33',
          900: '#1c412c',
          950: '#0b2416',
        },
        earth: {
          50: '#fbf7ee',
          100: '#f4ebd8',
          200: '#e8d4af',
          300: '#dab881',
          400: '#cb9c56',
          500: '#bd823b',
          600: '#a36730',
          700: '#814c29',
          800: '#6b3f27',
          900: '#5a3623',
        },
        harvest: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          300: '#fde047',
          400: '#facc15',
          500: '#eab308',
          600: '#ca8a04',
          700: '#a16207',
          800: '#854d0e',
          900: '#713f12',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
