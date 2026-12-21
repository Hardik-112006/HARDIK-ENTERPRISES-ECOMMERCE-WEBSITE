/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#30B0C0',
        secondary: '#208080',
        accent: '#E0F0F0',
        surface: '#FFFFFF',
        'surface-alt': '#F8FAFA',
        heading: '#243B3B',
        body: '#647878',
        border: '#E8EEEE',
      },
      fontFamily: {
        heading: ['Poppins', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 18px rgba(32, 128, 128, 0.08)',
      },
      borderRadius: {
        card: '14px',
        hero: '22px',
      },
    },
  },
  plugins: [],
};
