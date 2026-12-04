/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: {
          base: '#F2ECE1',
          card: '#FAF7F2',
          dimmed: '#E5DEC9',
        },
        ink: {
          primary: '#232220',
          secondary: '#57534E',
        },
        coastal: {
          sky: '#7C93A6',
          coral: '#E2725B',
          sea: '#88C9B9',
          ocean: '#3B7A9E',
        },
        brand: {
          50: '#FAF7F2',
          100: '#E5DEC9',
          500: '#88C9B9',
          600: '#3B7A9E',
          700: '#232220',
          900: '#232220'
        }
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        hand: ['"Patrick Hand"', '"Segoe Print"', 'cursive'],
        sans: ['Nunito', 'ui-rounded', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
