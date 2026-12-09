import React from 'react'
import { ShieldCheck, Pencil, Lock } from 'lucide-react'
import { useLang } from '../lib/lang'
import DotOrb from './DotOrb'

/**
 * A composed picture of the product (not a screenshot): the AI Assistant on a call, filling a real-looking
 * complaint form in the live browser, and stopping to ask for the user's yes.
 * Purely illustrative; screen readers get one sentence instead.
 */
export default function HeroScene() {
  const { pick, lang } = useLang()

  const fields = [
    { label: pick({ en: 'Full name', hi: 'पूरा नाम' }), value: lang === 'hi' ? 'रमेश कुमार' : 'Ramesh Kumar' },
    { label: pick({ en: 'Mobile number', hi: 'मोबाइल नंबर' }), value: '98765 43210' },
    { label: pick({ en: 'City', hi: 'शहर' }), value: lang === 'hi' ? 'जयपुर' : 'Jaipur', active: true },
    { label: pick({ en: 'Complaint type', hi: 'शिकायत का प्रकार' }), value: pick({ en: 'Theft', hi: 'चोरी' }) }
  ]

  return (
    <figure className="relative w-full max-w-[38rem] mx-auto lg:mx-0 pb-28 sm:pb-36">
      <figcaption className="sr-only">
        {pick({
          en: 'Example: the AI Assistant fills a complaint form on screen and waits for your yes before submitting.',
          hi: 'उदाहरण: AI सहायक स्क्रीन पर शिकायत फ़ॉर्म भरता है और भेजने से पहले आपकी हाँ का इंतज़ार करता है।'
        })}
      </figcaption>

      <div aria-hidden="true">
        {/* The live browser window */}
        <div className="bg-white rounded-surface border border-paper-line shadow-lift overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3 bg-paper-deep border-b border-paper-line">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-ink-faint/50" />
              <span className="w-2.5 h-2.5 rounded-full bg-ink-faint/50" />
              <span className="w-2.5 h-2.5 rounded-full bg-ink-faint/50" />
            </div>
            <div className="flex-1 flex items-center gap-2 bg-white rounded-full px-3 py-1 text-xs text-ink-muted border border-paper-line">
              <Lock className="w-3 h-3" /> citizen-portal.example/complaint
            </div>
          </div>

          <div className="p-5 sm:p-7">
            <p className="font-display font-bold text-xl text-ink">{pick({ en: 'Register a complaint', hi: 'शिकायत दर्ज करें' })}</p>
            <div className="mt-4 grid sm:grid-cols-2 gap-x-4 gap-y-3">
              {fields.map((f) => (
                <div key={f.label}>
                  <p className="text-xs font-semibold text-ink-muted mb-1">{f.label}</p>
                  <div className={`rounded-field px-3 py-2 text-sm text-ink border ${
                    f.active ? 'border-marigold ring-4 ring-marigold/20 bg-marigold-tint/40' : 'border-paper-line bg-paper/60'}`}>
                    {f.value}
                    {f.active && <span className="inline-block w-px h-4 bg-ink align-middle ml-0.5 motion-safe:animate-caret" />}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3">
              <p className="text-xs font-semibold text-ink-muted mb-1">{pick({ en: 'What happened', hi: 'क्या हुआ' })}</p>
              <div className="rounded-field px-3 py-2 text-sm text-ink border border-paper-line bg-paper/60 h-14">
                {pick({ en: 'My phone was snatched near the market.', hi: 'बाज़ार के पास मेरा फ़ोन छीन लिया गया।' })}
              </div>
            </div>
          </div>
        </div>

        {/* The AI Assistant on the call */}
        <div className="absolute -left-3 sm:-left-10 bottom-0 w-36 sm:w-52 rounded-card overflow-hidden shadow-lift bg-gradient-to-b from-ink-soft to-ink ring-4 ring-paper">
          <div className="w-full h-36 sm:h-40 bg-[radial-gradient(ellipse_at_center,#2A3478_0%,#161D4A_75%)]">
            <DotOrb demo dots={420} />
          </div>
          <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-ink/70 text-white text-xs font-semibold rounded-full px-2.5 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-alert" /> AI Assistant
          </div>
          <p className="px-3 py-2.5 text-xs sm:text-sm text-white leading-snug bg-ink">
            {pick({ en: '“I’ve written Jaipur as the city. Is that right?”', hi: '“शहर में जयपुर लिख दिया है। सही है?”' })}
          </p>
        </div>

        {/* Asking for permission */}
        <div className="absolute -right-2 sm:-right-8 bottom-0 sm:bottom-6 w-52 sm:w-64 bg-white rounded-card border-2 border-marigold shadow-lift p-3 sm:p-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-marigold-deep shrink-0 mt-0.5" />
            <p className="font-display font-bold text-ink leading-tight">
              {pick({ en: 'Waiting for your yes', hi: 'आपकी हाँ का इंतज़ार' })}
            </p>
          </div>
          <div className="mt-3 flex gap-2">
            <span className="flex-1 inline-flex items-center justify-center gap-1 rounded-full border border-paper-line text-ink text-sm font-semibold py-1.5">
              <Pencil className="w-3.5 h-3.5" /> {pick({ en: 'Change', hi: 'बदलें' })}
            </span>
            <span className="flex-1 inline-flex items-center justify-center rounded-full bg-leaf text-white text-sm font-semibold py-1.5">
              {pick({ en: 'Yes, submit', hi: 'हाँ, भेजो' })}
            </span>
          </div>
        </div>
      </div>
    </figure>
  )
}
