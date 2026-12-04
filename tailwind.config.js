/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Portfolio (Blueprint) tokens, defined as CSS variables in app/(portfolio)/site.css.
      // color-mix keeps opacity modifiers (e.g. bg-bp-bg/80) working with hex variables.
      colors: Object.fromEntries(
        ['bg', 'surface', 'line', 'fg', 'muted', 'accent', 'on-accent', 'java', 'front', 'design', 'ai', 'game', 'plan'].map(
          (name) => [
            `bp-${name}`,
            `color-mix(in srgb, var(--bp-${name}) calc(<alpha-value> * 100%), transparent)`,
          ]
        )
      ),
      fontFamily: {
        plex: ['var(--font-plex-sans)', 'system-ui', 'sans-serif'],
        'plex-mono': ['var(--font-plex-mono)', 'ui-monospace', 'monospace'],
      },
      maxWidth: {
        site: '72rem',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
  darkMode: "class",
}
