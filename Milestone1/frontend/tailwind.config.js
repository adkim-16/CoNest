/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/static/pages/**/*.html",   // your HTML pages
    "./src/**/*.js"                   // include any JS that may have Tailwind classes
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
