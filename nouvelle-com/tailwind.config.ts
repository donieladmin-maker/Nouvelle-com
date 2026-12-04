import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: "#1E2226",
          card: "#272C31",
          cyan: "#19B5D8",
          gold: "#F59E0B",
        },
      },
    },
  },
  plugins: [],
};
export default config;
