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
        brand: "#D97706",
        gold: "#F2B33D",
        wheat: "#E8C468",
        teal: "#12A5A5",
        blue: "#3E63DD",
        mag: "#D6409F",
        green: "#2F9E44",
        red: "#E5484D",
        vio: "#7C5CFC",
        amber: "#F59E0B",
        side: "#14110B",
        side2: "#1E1913"
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(242,179,61,.25), 0 8px 30px -8px rgba(242,179,61,.35)",
        card: "0 1px 2px rgba(20,17,11,.06), 0 12px 32px -16px rgba(20,17,11,.25)"
      },
      keyframes: {
        fadeUp: { from: { opacity: "0", transform: "translateY(14px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        drift: { "0%,100%": { transform: "translate(0,0) scale(1)" }, "50%": { transform: "translate(40px,-30px) scale(1.15)" } },
        pop: { from: { opacity: "0", transform: "scale(.92)" }, to: { opacity: "1", transform: "scale(1)" } },
        pulseDot: { "0%,100%": { opacity: "1" }, "50%": { opacity: ".35" } }
      },
      animation: {
        fadeUp: "fadeUp .5s cubic-bezier(.2,.7,.2,1) both",
        drift: "drift 16s ease-in-out infinite",
        pop: "pop .22s cubic-bezier(.2,.7,.2,1) both",
        pulseDot: "pulseDot 1.6s ease-in-out infinite"
      }
    }
  },
  plugins: []
};
export default config;
