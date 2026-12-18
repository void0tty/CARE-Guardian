import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fff1eb",
          100: "#ffe0d3",
          200: "#ffc2a8",
          300: "#ff9f78",
          400: "#ff8350",
          500: "#ff6a3d",
          600: "#e5532a",
          700: "#bf4120",
          800: "#8f3219",
          900: "#5f2211",
        },
        iris: "#b79cff",
        mint: "#4fe3b5",
        success: { 50: "#0f2a22", 500: "#4fe3b5", 600: "#4fe3b5", 700: "#4fe3b5" },
        warning: { 50: "#2c2410", 500: "#ffc247", 600: "#ffc247", 700: "#ffc247" },
        critical: { 50: "#2e1218", 500: "#ff4d6a", 600: "#ff8a9d", 700: "#ff8a9d" },
        surface: "#0a0708",
      },
      fontFamily: {
        sans: ["var(--font-instrument-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-instrument-serif)", "Georgia", "serif"],
      },
      borderRadius: {
        xl2: "1.5rem",
      },
    },
  },
  plugins: [],
};
export default config;
