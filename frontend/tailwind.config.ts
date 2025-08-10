import type { Config } from 'tailwindcss'
import { fontFamily } from 'tailwindcss/defaultTheme'

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [ 'Inter var', ...fontFamily.sans ],
      },
      colors: {
        border: 'hsl(214, 32%, 91%)',
        background: 'hsl(210, 17%, 98%)',
        foreground: 'hsl(222, 47%, 11%)',
        primary: {
          DEFAULT: 'hsl(222, 84%, 55%)',
          foreground: 'white',
        },
        accent: {
          DEFAULT: 'hsl(200, 98%, 39%)',
          foreground: 'white'
        }
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
export default config
