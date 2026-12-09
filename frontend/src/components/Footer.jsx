import React from 'react'
import { Link } from 'react-router-dom'
import { useLang, LangSwitch } from '../lib/lang'

export default function Footer() {
  const { pick } = useLang()
  const link = 'text-ink-soft hover:text-ink underline-offset-4 hover:underline'

  return (
    <footer className="border-t border-paper-line bg-white">
      <div className="page py-12 grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="max-w-sm">
          <Link to="/" className="inline-flex items-center gap-2 rounded-lg">
            <img src="/favicon.svg" alt="" width="32" height="32" className="w-8 h-8" />
            <span translate="no" className="font-display font-bold text-xl text-ink pt-1">AI Assistant</span>
          </Link>
          <p className="mt-3 text-sm text-ink-muted">
            {pick({
              en: 'The AI Assistant is a helper, not a government service. Always check a form before you approve it.',
              hi: 'AI सहायक एक मददगार प्रोग्राम है, सरकारी सेवा नहीं। मंज़ूरी देने से पहले फ़ॉर्म ज़रूर जाँच लें।'
            })}
          </p>
        </div>

        <nav aria-label={pick({ en: 'Footer', hi: 'फ़ुटर' })}>
          <h2 className="font-display font-bold text-ink">{pick({ en: 'Pages', hi: 'पेज' })}</h2>
          <ul className="mt-3 space-y-2">
            <li><Link to="/assistant" className={link}>{pick({ en: 'Start talking', hi: 'बात शुरू करें' })}</Link></li>
            <li><Link to="/help" className={link}>{pick({ en: 'Help and setup', hi: 'मदद और सेटअप' })}</Link></li>
            <li><a href="/#how" className={link}>{pick({ en: 'How it works', hi: 'यह कैसे काम करता है' })}</a></li>
          </ul>
        </nav>

        <div>
          <h2 className="font-display font-bold text-ink">{pick({ en: 'Language', hi: 'भाषा' })}</h2>
          <LangSwitch className="mt-3" />
        </div>
      </div>
    </footer>
  )
}
