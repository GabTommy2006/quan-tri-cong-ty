import type { Config } from "tailwindcss";
import { BRAND_THEME } from "./src/lib/brand-theme";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: BRAND_THEME,
    },
  },
  plugins: [],
};

export default config;
