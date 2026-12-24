/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Luminous, richer warm Takumi palette — crisp contrast without looking dull
        cream: '#FFF9F0',
        ivory: '#F7ECE0',
        parchment: '#EFE0CE',
        terracotta: {
          DEFAULT: '#D15B34',
          deep: '#AD4523',
          soft: '#FDE7DE',
        },
        ochre: {
          DEFAULT: '#E59A28',
          deep: '#B46E0D',
          soft: '#FFF1D6',
        },
        brown: {
          DEFAULT: '#3B261E',
          deep: '#281812',
        },
        cocoa: {
          DEFAULT: '#725A4D',
          light: '#9A8274',
        },
        sand: {
          DEFAULT: '#E5D2BC',
          deep: '#CEB497',
        },
        // Integrated warm semantic tokens (zero generic blue/purple/neon)
        olive: {
          DEFAULT: '#486A3F',
          soft: '#EBF3E7',
          border: '#BDD0B4',
        },
        brick: {
          DEFAULT: '#B23A2D',
          soft: '#FDE9E6',
          border: '#E9BBB4',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Nunito Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        ticket: '0 2px 0 #E5D2BC, 0 12px 28px -18px rgba(59, 38, 30, 0.28)',
        'ticket-hover': '0 4px 0 #CEB497, 0 18px 34px -18px rgba(59, 38, 30, 0.34)',
        button: '0 2px 0 #8E371A, 0 8px 18px -10px rgba(173, 69, 35, 0.55)',
        'button-pressed': '0 1px 0 #8E371A',
        card: '0 1px 2px rgba(59, 38, 30, 0.06), 0 10px 26px -18px rgba(59, 38, 30, 0.25)',
        popover: '0 16px 38px -12px rgba(59, 38, 30, 0.28), 0 2px 8px rgba(59, 38, 30, 0.08)',
      },
      borderRadius: {
        takumi: '14px',
        'takumi-sm': '10px',
        'takumi-lg': '20px',
      },
    },
  },
  plugins: [],
};
