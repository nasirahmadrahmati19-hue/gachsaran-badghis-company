import type { Config } from "tailwindcss";
const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Vazirmatn", "system-ui", "sans-serif"] },
      colors: {
        paper: "rgb(var(--paper) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        raise: "rgb(var(--raise) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        mute: "rgb(var(--mute) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        brand: "#D97706", gold: "#F2B33D", wheat: "#E8C468",
        teal: "#0D9488", blue: "#2563EB", mag: "#DB2777",
        green: "#16A34A", red: "#DC2626", vio: "#7C3AED", amber: "#F59E0B",
        side: "#1C1917", side2: "#292524"
      },
      boxShadow: {
        soft: "0 1px 3px rgba(0,0,0,.04), 0 1px 2px rgba(0,0,0,.03)",
        card: "0 1px 3px rgba(0,0,0,.05), 0 8px 24px -12px rgba(0,0,0,.12)",
        lift: "0 4px 12px rgba(0,0,0,.08), 0 16px 40px -16px rgba(0,0,0,.16)"
      },
      keyframes: {
        fadeUp: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        pop: { from: { opacity: "0", transform: "scale(.97)" }, to: { opacity: "1", transform: "scale(1)" } },
        slideIn: { from: { transform: "translateX(100%)" }, to: { transform: "translateX(0)" } }
      },
      animation: {
        fadeUp: "fadeUp .35s cubic-bezier(.2,.8,.2,1) both",
        pop: "pop .2s cubic-bezier(.2,.8,.2,1) both",
        slideIn: "slideIn .3s cubic-bezier(.2,.8,.2,1) both"
      }
    }
  },
  plugins: []
};
export default config;
