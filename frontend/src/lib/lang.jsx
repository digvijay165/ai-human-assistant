import React, { createContext, useContext, useEffect, useState } from 'react'

/** One language choice for the whole site, remembered between visits. */
const LangContext = createContext({ lang: 'en', setLang: () => {} })

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('aarav-lang') || 'en')

  useEffect(() => {
    localStorage.setItem('aarav-lang', lang)
    document.documentElement.lang = lang
  }, [lang])

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>
}

/** `pick({ en, hi })` returns the text for the current language. */
export function useLang() {
  const { lang, setLang } = useContext(LangContext)
  const pick = (pair) => (pair && typeof pair === 'object' ? pair[lang] ?? pair.en : pair)
  return { lang, setLang, pick }
}

/** Two-button switch: English | हिंदी */
export function LangSwitch({ className = '', onChange }) {
  const { lang, setLang } = useLang()
  const choose = (l) => { if (l !== lang) { setLang(l); onChange?.(l) } }
  return (
    <div role="group" aria-label="Language / भाषा"
      className={`inline-flex rounded-full bg-white border border-paper-line p-1 gap-1 ${className}`}>
      {[['en', 'English'], ['hi', 'हिंदी']].map(([key, label]) => (
        <button key={key} type="button" onClick={() => choose(key)} aria-pressed={lang === key}
          className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors duration-200 ${
            lang === key ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink hover:bg-paper'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}
