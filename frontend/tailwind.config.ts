import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        tvk: {
          red: "#A90000",
          "red-dark": "#840000",
          "red-light": "#C81E1E",
          gold: "#FFC400",
          "gold-dark": "#D9A400",
          surface: "#FFFFFF",
          bg: "#F7F5F0",
          text: "#333333",
          muted: "#6B6560",
          border: "#E6E0D8",
        },
      },
      boxShadow: {
        card: "0 2px 12px rgba(51, 30, 20, 0.05)",
        "card-hover": "0 8px 24px rgba(169, 0, 0, 0.09)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-noto-tamil)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
