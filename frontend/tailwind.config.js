/** Design tokens: an Indian service-counter look.
 *  paper  – pale form-paper background
 *  ink    – stamp-pad navy, for text and primary UI
 *  marigold – the approval stamp (used sparingly)
 *  leaf   – call / approve green (what people recognise from phone calls)
 */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: { DEFAULT: '#F2F5EF', deep: '#E4EADF', line: '#D3DBCC' },
        ink: { DEFAULT: '#1B2559', soft: '#3A4578', muted: '#5B6478', faint: '#8A92A6' },
        marigold: { DEFAULT: '#F2A516', deep: '#9A5800', tint: '#FDF1D6' },
        leaf: { DEFAULT: '#12805C', deep: '#0C6447', tint: '#DCF0E7' },
        alert: { DEFAULT: '#B4232C', tint: '#FBE4E4' }
      },
      fontFamily: {
        display: ['"Baloo 2"', 'system-ui', 'sans-serif'],
        body: ['Mukta', 'system-ui', 'sans-serif']
      },
      fontSize: {
        // Modular scale (~1.25), large base for easy reading
        sm: ['0.9375rem', { lineHeight: '1.45' }],
        base: ['1.0625rem', { lineHeight: '1.6' }],
        lg: ['1.25rem', { lineHeight: '1.5' }],
        xl: ['1.5rem', { lineHeight: '1.3' }],
        '2xl': ['1.875rem', { lineHeight: '1.2' }],
        '3xl': ['2.375rem', { lineHeight: '1.12' }],
        '4xl': ['3rem', { lineHeight: '1.05' }],
        '5xl': ['3.75rem', { lineHeight: '1.02' }]
      },
      boxShadow: {
        slip: '0 1px 0 #D3DBCC, 0 12px 28px -12px rgba(27, 37, 89, 0.28)',
        lift: '0 18px 40px -18px rgba(27, 37, 89, 0.45)'
      }
    }
  },
  plugins: []
}
