import type { Config } from "tailwindcss";

// The register: warm paper, ink, pine for actions, and one deep-green night
// panel per screen where the zakat figure sits in gold. Colours are CSS
// variables (see globals.css) so one set of classes serves light and dark
// themes; every text colour meets WCAG AA (4.5:1) on every surface.
const token = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

// Display sizes, for headings and the words set beside the big figures.
// Markazi, the Arabic heading face, draws its letters small for their size
// (an alif stands about as tall as a Latin x), so on Arabic pages these
// sizes are scaled up by --display-scale (see globals.css) to carry the
// weight the Latin headings carry. Everywhere else the scale is 1.
const display = (size: string) => `calc(${size} * var(--display-scale, 1))`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  // Hover colours only where there is a pointer that hovers: on a phone a
  // tapped button would otherwise keep its hover colour, so the next
  // screen's Next button, in the same place, came up black.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      spacing: {
        // The page's side margin: 1.25rem, but never more than a twentieth of the
        // screen. At normal text it is the same 20 pixels; with large text on a
        // phone the margin stays put and the room goes to the words.
        gutter: "min(1.25rem, 5vw)",
      },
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
        lg: [display("1.125rem"), { lineHeight: display("1.75rem") }],
        xl: [display("1.25rem"), { lineHeight: display("1.75rem") }],
        "2xl": [display("1.5rem"), { lineHeight: display("2rem") }],
        "3xl": [display("1.875rem"), { lineHeight: display("2.25rem") }],
        "4xl": [display("2.25rem"), { lineHeight: display("2.5rem") }],
        "5xl": [display("3rem"), { lineHeight: "1" }],
        "6xl": [display("3.75rem"), { lineHeight: "1" }],
        h2: [display("1.375rem"), { lineHeight: "1.25" }],
        h1: [display("2rem"), { lineHeight: "1.15" }],
        "h1-lg": [display("2.5rem"), { lineHeight: "1.15" }],
        // Words in a panel or beside a figure, a step above a heading.
        "display-sm": [display("1.75rem"), { lineHeight: "1.2" }],
        display: [display("2rem"), { lineHeight: "1.2" }],
        "display-md": [display("2.25rem"), { lineHeight: "1.2" }],
        "display-lg": [display("2.75rem"), { lineHeight: "1.15" }],
        // Figures are Latin in every language, so they are never scaled.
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
