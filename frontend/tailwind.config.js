/** Design tokens for the AI Assistant, a public helper for everyday online work.
 *  paper    – pale form-paper background; white is the working surface
 *  ink      – navy for text and structure (trust)
 *  leaf     – the one action colour: start / talk / approve (people know green from phone calls)
 *  marigold – only where the AI Assistant asks your permission
 *  alert    – errors and ending the call
 */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: { DEFAULT: '#F2F5EF', deep: '#E4EADF', line: '#D3DBCC' },
        night: { DEFAULT: '#161D4A', soft: '#2A3478' },   // the assistant's dark stage
        sky: { DEFAULT: '#3559C7', tint: '#E3EAFB' },     // information / search tasks
        ink: { DEFAULT: '#1B2559', soft: '#3A4578', muted: '#5B6478', faint: '#8A92A6' },
        marigold: { DEFAULT: '#F2A516', deep: '#9A5800', tint: '#FDF1D6' },
        leaf: { DEFAULT: '#12805C', deep: '#0C6447', tint: '#DCF0E7' },
        alert: { DEFAULT: '#B4232C', tint: '#FBE4E4' }
      },
      fontFamily: {
        // Anek (Ek Type): one design for Latin and Devanagari, so Hindi and English headings match
        display: ['"Anek Latin Variable"', '"Anek Devanagari Variable"', 'system-ui', 'sans-serif'],
        // Mukta (Ek Type): calm, very readable Latin + Devanagari text face
        body: ['Mukta', '"Anek Devanagari Variable"', 'system-ui', 'sans-serif']
      },
      fontSize: {
        // Modular scale (~1.25) on a large, easy-to-read base
        xs: ['0.8125rem', { lineHeight: '1.4' }],
        sm: ['0.9375rem', { lineHeight: '1.45' }],
        base: ['1.0625rem', { lineHeight: '1.6' }],
        lg: ['1.25rem', { lineHeight: '1.5' }],
        xl: ['1.5rem', { lineHeight: '1.3' }],
        '2xl': ['1.875rem', { lineHeight: '1.2' }],
        '3xl': ['2.375rem', { lineHeight: '1.12' }],
        '4xl': ['3rem', { lineHeight: '1.05' }],
        '5xl': ['3.75rem', { lineHeight: '1.02' }],
        '6xl': ['4.5rem', { lineHeight: '1' }]
      },
      borderRadius: {
        // Radius hierarchy: page surfaces > cards > fields; controls are pills
        surface: '28px',
        card: '20px',
        field: '12px'
      },
      boxShadow: {
        card: '0 1px 2px rgba(27, 37, 89, 0.06), 0 8px 24px -12px rgba(27, 37, 89, 0.18)',
        slip: '0 1px 0 #D3DBCC, 0 12px 28px -12px rgba(27, 37, 89, 0.28)',
        lift: '0 24px 48px -20px rgba(27, 37, 89, 0.45)'
      },
      maxWidth: { page: '74rem', measure: '36rem' },
      keyframes: {
        caret: { '0%, 49%': { opacity: '1' }, '50%, 100%': { opacity: '0' } }
      },
      animation: { caret: 'caret 1.1s steps(1) infinite' }
    }
  },
  plugins: []
}
