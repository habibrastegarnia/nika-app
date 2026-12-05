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
        background: "#1c2130",
        phone: "#242a39",
        panel: "#30394b",
        panel2: "#263247",
        text: "#f4f6fb",
        muted: "#a9b4c8",
        blue: "#7886d8",
        green: "#55c99a",
        orange: "#e8a65d",
        line: "rgba(220,230,250,0.12)",
      },
      fontFamily: {
        yekan: ["IRANYekanWeb", "Tahoma", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
