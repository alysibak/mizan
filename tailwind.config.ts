import type { Config } from "tailwindcss";

// The register: warm paper, ink, pine for actions, and one deep-green night
// panel per screen where the zakat figure sits in gold. Colours are CSS
// variables (see globals.css) so one set of classes serves light and dark
// themes; every text colour meets WCAG AA (4.5:1) on every surface.
const token = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  // Hover colours only where there is a pointer that hovers: on a phone a
  // tapped button would otherwise keep its hover colour, so the next
  // screen's Next button, in the same place, came up black.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        porcelain: token("porcelain"),
        paper: token("paper"),
        surface: token("surface"),
        ink: token("ink"),
        pine: token("pine"),
        sage: token("sage"),
        mist: token("mist"),
        brass: token("brass"),
        brassDeep: token("brass-deep"),
        gain: token("gain"),
        warn: token("warn"),
        danger: token("danger"),
        // The night panel (.hero) and what is written on it.
        night: token("night"),
        gold: token("gold"),
        nightInk: token("night-ink"),
        nightSage: token("night-sage"),
        // A field's edge: 3:1 against the page and the field, so it can be found.
        edge: token("edge"),
        // Words on a pine button: white, or night in the dark theme.
        onPine: token("on-pine"),
      },
      fontFamily: {
        serif: ["var(--font-newsreader)", "Georgia", "serif"],
        sans: ["var(--font-source)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      // The smallest text anywhere is 14px: "xs" is kept as a name, at the
      // size of "sm", so small print stays readable on a phone. Body text is
      // 17px; the named sizes are the type scale.
      fontSize: {
        xs: ["0.875rem", { lineHeight: "1.25rem" }],
        base: ["1.0625rem", { lineHeight: "1.5" }],
        label: ["0.9375rem", { lineHeight: "1.35" }],
        h2: ["1.375rem", { lineHeight: "1.25" }],
        h1: ["2rem", { lineHeight: "1.15" }],
        "h1-lg": ["2.5rem", { lineHeight: "1.15" }],
        figure: ["3.5rem", { lineHeight: "1" }],
        "figure-lg": ["4.5rem", { lineHeight: "1" }],
      },
      borderRadius: {
        card: "14px",
        tile: "12px",
        control: "10px",
        hero: "20px",
        sheet: "20px",
      },
      boxShadow: {
        card: "none",
        // Only what floats over the page: sticky bars, sheets and menus.
        lift: "0 1px 2px rgb(12 43 36 / 0.06), 0 8px 24px rgb(12 43 36 / 0.06)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "rule-draw": {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
        // A bar fills once, from its start, when the page opens.
        "bar-grow": {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
        // A finger's touch in the home page's how-to: a dot that spreads and fades.
        tap: {
          "0%": { opacity: "0.75", transform: "scale(0.5)" },
          "100%": { opacity: "0", transform: "scale(1.6)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.25s ease-out both",
        "rule-draw": "rule-draw 0.25s ease-out both",
        "bar-grow": "bar-grow 0.25s ease-out both",
        tap: "tap 0.7s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
