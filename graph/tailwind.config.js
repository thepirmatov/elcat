/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Oswald", "'Arial Narrow'", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "Menlo", "monospace"],
        body: ["system-ui", "-apple-system", "'Segoe UI'", "Roboto", "sans-serif"],
      },
      colors: { ink: { 950: "#0F1115", 900: "#151821", 800: "#1C202B", 700: "#272C3A", 600: "#3A4152" } },
    },
  },
  plugins: [],
};
