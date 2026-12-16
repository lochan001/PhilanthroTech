import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { 950: "#08162B", 900: "#0B1B33", 800: "#0F2747", 700: "#17375E", 600: "#1F4A80", 500: "#56657D", 400: "#8794AA", 300: "#B4BFD0", 200: "#D3DCEA", 100: "#E3EBF6", 50: "#F1F5FB" },
        leaf: { 700: "#1B6B47", 600: "#238457", 500: "#2E9E6B", 400: "#4FB88A", 100: "#D5F0E3", 50: "#ECF7F1" },
        saffron: { 600: "#D97716", 500: "#F28C28", 400: "#F6A857", 100: "#FDE7CE", 50: "#FFF5E8" },
        canvas: "#F6F8FC",
      },
      fontFamily: {
        sans: ["'Inter Variable'", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["'Plus Jakarta Sans Variable'", "'Inter Variable'", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,39,71,.05), 0 4px 16px rgba(15,39,71,.06)",
        lift: "0 2px 4px rgba(15,39,71,.06), 0 12px 32px rgba(15,39,71,.12)",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        toastIn: { "0%": { opacity: "0", transform: "translateY(12px) scale(.98)" }, "100%": { opacity: "1", transform: "none" } },
      },
      animation: { fadeUp: "fadeUp .45s ease-out both", toastIn: "toastIn .25s ease-out both" },
    },
  },
  plugins: [],
};
export default config;
