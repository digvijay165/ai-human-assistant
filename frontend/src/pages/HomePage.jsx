import React from 'react'
import { Link } from 'react-router-dom'
import { Mic, Check, ShieldCheck, MousePointerClick, HardDrive } from 'lucide-react'
import { useLang } from '../lib/lang'
import { TASKS } from '../lib/tasks'
import HeroStage from '../components/HeroStage'
import HeroScene from '../components/HeroScene'
import TaskTile from '../components/TaskTile'
import DotOrb from '../components/DotOrb'
import Footer from '../components/Footer'

const STEPS = [
  {
    title: { en: 'Say what you need', hi: 'अपना काम बताइए' },
    body: { en: 'In Hindi or English, by voice or by typing.', hi: 'हिंदी या अंग्रेज़ी में, बोलकर या लिखकर।' }
  },
  {
    title: { en: 'Watch it happen', hi: 'काम होते देखिए' },
    body: { en: 'The website opens on screen. It fills it in and tells you each step.', hi: 'वेबसाइट स्क्रीन पर खुलती है। सहायक उसे भरता है और हर क़दम बताता है।' }
  },
  {
    title: { en: 'Say yes to send', hi: 'भेजने के लिए हाँ कहिए' },
    body: { en: 'Nothing is sent until you check it and say yes.', hi: 'जब तक आप देखकर हाँ न कहें, कुछ नहीं भेजा जाता।' }
  }
]

const PROMISES = [
  { icon: ShieldCheck, en: 'Asks before sending anything', hi: 'कुछ भी भेजने से पहले पूछता है' },
  { icon: MousePointerClick, en: 'You can correct anything', hi: 'आप कुछ भी ठीक कर सकते हैं' },
  { icon: HardDrive, en: 'Your files stay on this computer', hi: 'फ़ाइलें इसी कंप्यूटर पर रहती हैं' }
]

const PEOPLE = [
  {
    src: '/images/man-laptop.webp', w: 1400, h: 900, wide: true, pos: '50% 30%',
    alt: { en: 'An older man with glasses working on a laptop', hi: 'चश्मा पहने एक बुज़ुर्ग, लैपटॉप पर काम करते हुए' },
    say: { en: 'Fill a government form without a cyber cafe.', hi: 'साइबर कैफ़े जाए बिना सरकारी फ़ॉर्म भरिए।' }
  },
  {
    src: '/images/vendor-phone.webp', w: 800, h: 1000, pos: '50% 35%',
    alt: { en: 'A street vendor in an orange turban talking on his phone at his stall', hi: 'नारंगी पगड़ी पहने एक दुकानदार, अपनी दुकान पर फ़ोन पर बात करते हुए' },
    say: { en: 'Pay the electricity bill from your stall.', hi: 'दुकान से ही बिजली का बिल भरिए।' }
  },
  {
    src: '/images/woman-sari.webp', w: 800, h: 1000, pos: '50% 30%',
    alt: { en: 'A woman in a pink sari typing on her phone', hi: 'गुलाबी साड़ी में एक महिला, फ़ोन पर लिखते हुए' },
    say: { en: 'Apply for a PAN card, one step at a time.', hi: 'पैन कार्ड का आवेदन, एक-एक क़दम।' }
  }
]

export default function HomePage() {
  const { pick, lang } = useLang()

  return (
    <div className="overflow-x-clip">
      {/* ---------- Hero: the assistant itself ---------- */}
      <section className="page pt-8 pb-16 sm:pt-12 lg:pt-16 lg:pb-24 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-10 lg:gap-16 items-center">
        <div>
          <h1 className={`font-display text-ink text-[2.75rem] sm:text-6xl lg:text-[4.25rem] ${lang === 'hi' ? 'leading-[1.2]' : 'leading-[1.02]'}`}
            style={{ fontWeight: 680 }}>
            <span className="block">{pick({ en: 'Say what you need.', hi: 'बोलिए,' })}</span>
            <span className="block">{pick({ en: 'It gets done.', hi: 'काम हो जाएगा।' })}</span>
          </h1>
          <p className="lede mt-6">
            {pick({
              en: 'Your helper for online work: complaints, forms, letters and bills. Just talk, like you would at a help desk.',
              hi: 'ऑनलाइन काम का आपका सहायक: शिकायत, फ़ॉर्म, चिट्ठी और बिल। बस बात कीजिए, जैसे किसी काउंटर पर करते हैं।'
            })}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/assistant" className="btn-call shadow-lift !min-h-[60px] !px-8 !text-xl">
              <Mic className="w-6 h-6" aria-hidden="true" />
              {pick({ en: 'Start talking', hi: 'बात शुरू करें' })}
            </Link>
            <a href="#how" className="btn-quiet !min-h-[60px] !px-6 !text-lg">
              {pick({ en: 'How it works', hi: 'कैसे काम करता है' })}
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-ink-soft">
            {[
              { en: 'Hindi and English', hi: 'हिंदी और अंग्रेज़ी' },
              { en: 'Speak or type', hi: 'बोलकर या लिखकर' },
              { en: 'No sign-up', hi: 'कोई साइन-अप नहीं' }
            ].map((x) => (
              <li key={x.en} className="flex items-center gap-2">
                <Check className="w-5 h-5 text-leaf" aria-hidden="true" /> {pick(x)}
              </li>
            ))}
          </ul>
        </div>

        <HeroStage />
      </section>

      {/* ---------- What do you need today? ---------- */}
      <section aria-labelledby="tasks" className="bg-white border-y border-paper-line">
        <div className="page section">
          <h2 id="tasks" className="h-section">{pick({ en: 'What do you need today?', hi: 'आज क्या काम है?' })}</h2>
          <p className="lede mt-3">{pick({ en: 'Tap one to begin. You can also just say it.', hi: 'किसी एक को दबाइए। या बस बोलकर बताइए।' })}</p>
          <ul className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {TASKS.map((t) => <li key={t.title.en}><TaskTile task={t} /></li>)}
          </ul>
        </div>
      </section>

      {/* ---------- Who it is for: real people, real jobs ---------- */}
      <section aria-labelledby="people" className="page section">
        <h2 id="people" className="h-section max-w-measure">
          {pick({ en: 'Made for everyday work', hi: 'रोज़ के काम के लिए बना' })}
        </h2>
        <p className="lede mt-3">
          {pick({
            en: 'For anyone who finds websites hard: at home, at the shop, on the go. If you can talk, you can use it.',
            hi: 'उन सबके लिए जिन्हें वेबसाइट मुश्किल लगती है: घर पर, दुकान पर, रास्ते में। अगर आप बोल सकते हैं, तो इसे चला सकते हैं।'
          })}
        </p>
        <ul className="mt-10 grid gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PEOPLE.map((p) => (
            <li key={p.src} className={`relative overflow-hidden rounded-surface bg-night ${p.wide ? 'sm:col-span-2 aspect-[4/3] sm:aspect-[16/9]' : 'aspect-[4/5]'} lg:aspect-auto lg:h-[30rem]`}>
              <img src={p.src} alt={pick(p.alt)} width={p.w} height={p.h} loading="lazy" decoding="async"
                className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: p.pos }} />
              <div className="absolute inset-x-0 bottom-0 p-5 pt-14 bg-gradient-to-t from-night/90 via-night/45 to-transparent">
                <p className={`font-display text-white leading-snug ${p.wide ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'}`} style={{ fontWeight: 620 }}>{pick(p.say)}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-soft">{pick({ en: 'Photos from Unsplash.', hi: 'तस्वीरें Unsplash से।' })}</p>
      </section>

      {/* ---------- How it works: steps beside a picture of the real thing ---------- */}
      <section id="how" aria-labelledby="how-title" className="page section !pt-6 sm:!pt-8 lg:!pt-10 scroll-mt-20 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-14 lg:gap-20 items-center">
        <div>
          <h2 id="how-title" className="h-section">{pick({ en: 'How it works', hi: 'यह कैसे काम करता है' })}</h2>
          <ol className="mt-10 space-y-8">
            {STEPS.map(({ title, body }, i) => (
              <li key={i} className="flex gap-5">
                <span className="w-12 h-12 shrink-0 rounded-full bg-ink text-white font-display text-xl flex items-center justify-center" style={{ fontWeight: 650 }} aria-hidden="true">{i + 1}</span>
                <span>
                  <h3 className="text-2xl">{pick(title)}</h3>
                  <p className="mt-1 text-lg text-ink-soft">{pick(body)}</p>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <HeroScene />
      </section>

      {/* ---------- Safety, in one line each ---------- */}
      <section aria-labelledby="safe" className="bg-leaf-tint/60 border-y border-leaf/15">
        <div className="page py-12 sm:py-14">
          <h2 id="safe" className="sr-only">{pick({ en: 'You stay in control', hi: 'फ़ैसला आपका' })}</h2>
          <ul className="grid sm:grid-cols-3 gap-6">
            {PROMISES.map(({ icon: Icon, ...p }) => (
              <li key={p.en} className="flex items-center gap-4">
                <span className="w-12 h-12 shrink-0 rounded-full bg-white text-leaf-deep flex items-center justify-center shadow-card">
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </span>
                <span className="text-lg font-semibold text-ink leading-snug">{pick(p)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Closing call ---------- */}
      <section className="page section">
        <div className="stage relative overflow-hidden text-white rounded-surface px-6 py-12 sm:px-14 sm:py-16 flex flex-col lg:flex-row lg:items-center gap-8 justify-between">
          <div className="hidden lg:block absolute inset-0 pointer-events-none" aria-hidden="true">
            <DotOrb dots={520} centerX={0.63} centerY={0.46} />
          </div>
          <div className="relative max-w-xl">
            <h2 className="text-3xl sm:text-4xl text-white">{pick({ en: 'Have some work today?', hi: 'आज कोई काम है?' })}</h2>
            <p className="mt-3 text-lg text-white/80">
              {pick({ en: 'Start talking. It takes a minute.', hi: 'बात शुरू कीजिए। एक मिनट लगेगा।' })}
            </p>
          </div>
          <Link to="/assistant" className="btn-call relative shrink-0 self-start lg:self-auto !min-h-[60px] !px-8 !text-xl">
            <Mic className="w-6 h-6" aria-hidden="true" />
            {pick({ en: 'Start talking', hi: 'बात शुरू करें' })}
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  )
}
