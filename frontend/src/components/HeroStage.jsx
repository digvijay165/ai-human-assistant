import React, { useEffect, useState } from 'react'
import { Mic, Keyboard, Pause, Play } from 'lucide-react'
import { useLang } from '../lib/lang'
import DotOrb from './DotOrb'

const LINES = [
  { en: 'Opening the police complaint form for you…', hi: 'आपके लिए पुलिस शिकायत का फ़ॉर्म खोल रहा हूँ…' },
  { en: 'I’ve filled your name and city. Shall I submit?', hi: 'नाम और शहर भर दिया है। सबमिट कर दूँ?' },
  { en: 'Your leave letter is ready in Documents.', hi: 'आपकी छुट्टी की अर्ज़ी Documents में तैयार है।' },
  { en: 'Playing “Tum Hi Ho” on YouTube.', hi: 'YouTube पर “तुम ही हो” चला रहा हूँ।' }
]

/** The hero picture: the assistant itself, talking, with live subtitles and the speak/type bar. */
export default function HeroStage() {
  const { pick } = useLang()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setI(n => (n + 1) % LINES.length), 3800)
    return () => clearInterval(id)
  }, [paused])

  return (
    <figure className="relative w-full">
      <figcaption className="sr-only">
        {pick({ en: 'The AI Assistant on a call: a moving circle of dots that talks, with subtitles below.',
          hi: 'कॉल पर AI सहायक: बिंदुओं का एक घूमता गोला जो बोलता है, नीचे उसके शब्द लिखे आते हैं।' })}
      </figcaption>
      <div aria-hidden="true" className="stage relative rounded-surface shadow-lift overflow-hidden aspect-[5/4] sm:aspect-[4/3]">
        <div className="absolute inset-0"><DotOrb demo dots={760} paused={paused} centerY={0.36} /></div>

        <div className="absolute top-4 left-4 flex items-center gap-2 bg-white/10 text-white/90 text-sm font-semibold rounded-full pl-2.5 pr-3 py-1">
          <span className="w-2 h-2 rounded-full bg-[#2AC48A]" /> {pick({ en: 'Speaking', hi: 'बोल रहा हूँ' })}
        </div>

        <div className="absolute inset-x-4 sm:inset-x-8 bottom-20 sm:bottom-24 flex justify-center">
          <p key={i} className="max-w-md text-center text-white text-lg sm:text-xl leading-snug bg-night/70 backdrop-blur px-4 py-2.5 rounded-2xl motion-safe:animate-[fadeUp_.5s_ease-out]">
            {pick(LINES[i])}
          </p>
        </div>

        <div className="absolute inset-x-4 sm:inset-x-8 bottom-4 sm:bottom-6 flex items-center gap-3 bg-white rounded-full pl-1.5 pr-5 py-1.5 shadow-card">
          <span className="w-11 h-11 rounded-full bg-leaf text-white flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5" />
          </span>
          <span className="text-ink-faint text-base truncate">{pick({ en: 'Speak or type what you need…', hi: 'बोलिए या लिखिए, क्या काम है…' })}</span>
          <Keyboard className="w-5 h-5 text-ink-faint ml-auto shrink-0" />
        </div>
      </div>
      <button type="button" onClick={() => setPaused(!paused)} aria-pressed={paused}
        aria-label={paused ? pick({ en: 'Play animation', hi: 'एनिमेशन चलाएँ' }) : pick({ en: 'Pause animation', hi: 'एनिमेशन रोकें' })}
        className="absolute top-3 right-3 w-11 h-11 rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white flex items-center justify-center transition-colors duration-200">
        {paused ? <Play className="w-4 h-4" aria-hidden="true" /> : <Pause className="w-4 h-4" aria-hidden="true" />}
      </button>
    </figure>
  )
}
