/** Configuración de compilación: reproduce el tailwind.config de la muestra. */
module.exports = {
  content: ['./index.html', './js/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Roboto', 'sans-serif'],
        mono: ['Roboto Mono', 'monospace'],
      },
      colors: {
        deep: {
          950: '#090E1A',
          900: '#0F172A',
          800: '#1E293B',
          700: '#1E3A8A',
        },
        liturgical: {
          purple: '#7E22CE',
          gold: '#F59E0B',
          green: '#15803D',
          red: '#DC2626',
        },
      },
    },
  },
  plugins: [],
};
