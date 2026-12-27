import colors from 'tailwindcss/colors'

/**
 * Dark mode. These classes change color by themselves when <html> has "dark":
 * "bg-white" is a dark card, "text-slate-900" is light text. Only what is
 * listed here changes, so a surface that is dark in both themes (bg-slate-900,
 * text-white) stays as it is.
 *
 *   fixed-white, fixed-dark   the same in both themes
 *   action, action-hover      main buttons and selected options
 *   dark:...                  one-off exceptions
 */
const DARK = {
  text: {
    slate: { 900: '#f1f5f9', 800: '#e2e8f0', 700: '#cbd5e1', 600: '#b4c0d0', 500: '#94a3b8', 400: '#8593a8' },
    gray: { 900: '#f1f5f9', 700: '#cbd5e1', 600: '#b4c0d0', 500: '#94a3b8', 400: '#8593a8' },
    stone: { 500: '#a8a29e', 400: '#a8a29e' },
    amber: { 800: '#fcd34d', 700: '#fcd34d', 600: '#fbbf24' },
    emerald: { 800: '#a7f3d0', 700: '#6ee7b7', 600: '#34d399' },
    green: { 700: '#86efac', 600: '#4ade80' },
    red: { 700: '#fca5a5', 600: '#f87171', 500: '#f87171' },
    blue: { 700: '#93c5fd', 600: '#60a5fa' },
    sky: { 800: '#7dd3fc', 700: '#7dd3fc' },
  },
  bg: {
    white: '#1a2436', // cards
    stone: { 50: '#0b1120', 100: '#27334a', 200: '#334155', 300: '#475569' }, // 50 is the page
    slate: { 50: '#222d42', 100: '#2a374d', 300: '#475569' },
    gray: { 50: '#222d42', 100: '#2a374d' },
    amber: { 50: '#2a2314', 100: '#3d3013' },
    emerald: { 50: '#0f2a22', 100: '#14392c' },
    green: { 100: '#14392c' },
    red: { 50: '#33191c', 100: '#45201f' },
    blue: { 100: '#1b3560' },
    sky: { 50: '#12304a', 100: '#153a58' },
    action: { DEFAULT: '#2563eb', hover: '#1d4ed8' },
  },
  border: {
    DEFAULT: '#334155',
    slate: { 100: '#2a374d', 200: '#334155', 300: '#475569', 500: '#94a3b8' },
    gray: { 100: '#2a374d', 200: '#334155', 300: '#475569' },
    stone: { 100: '#2a374d', 200: '#334155' },
    emerald: { 200: '#1f5a45' },
    red: { 200: '#6b2a2d' },
    action: '#2563eb',
  },
}

const { slate, gray, stone, amber, emerald, green, red, blue, sky, white } = colors
const LIGHT = {
  slate, gray, stone, amber, emerald, green, red, blue, sky, white,
  DEFAULT: gray[200], // Tailwind's own default border
  action: { DEFAULT: slate[900], hover: slate[800] },
}

const rgb = hex => hex.match(/[0-9a-f]{2}/gi).map(x => parseInt(x, 16)).join(' ')
const darkVariables = {}

/** The DARK colors of one kind, as variables that fall back to the light color. */
function themed(kind, dark = DARK[kind], light = LIGHT, name = kind) {
  return Object.fromEntries(Object.entries(dark).map(([key, value]) => {
    const id = `${name}-${key.toLowerCase()}`
    if (typeof value === 'object') return [key, themed(kind, value, light[key], id)]
    const lightHex = (light[key].DEFAULT ?? light[key]).replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3')
    darkVariables[`--${id}`] = rgb(value)
    return [key, `rgb(var(--${id}, ${rgb(lightHex)}) / <alpha-value>)`]
  }))
}

const textColor = themed('text')
const backgroundColor = themed('bg')
const borderColor = themed('border')

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      textColor,
      backgroundColor,
      borderColor,
      accentColor: { action: backgroundColor.action.DEFAULT },
      colors: {
        fixed: { white: '#ffffff', dark: slate[900] },
        navy: {
          50: '#f0f4f8',
          100: '#d9e2ec',
          200: '#bcccdc',
          300: '#9fb3c8',
          400: '#829ab1',
          500: '#627d98',
          600: '#486581',
          700: '#334e68',
          800: '#243b53',
          900: '#102a43',
          950: '#0a1929',
        },
        gold: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          300: '#fde047',
          400: '#facc15',
          500: '#d4a853',
          600: '#ca8a04',
          700: '#a16207',
          800: '#854d0e',
          900: '#713f12',
        },
        cream: {
          50: '#faf9f7',
          100: '#f5f3ef',
          200: '#e8e4dc',
          300: '#d6d0c4',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
        hebrew: ['Heebo', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [({ addBase }) => addBase({ '.dark': { colorScheme: 'dark', ...darkVariables } })],
}
