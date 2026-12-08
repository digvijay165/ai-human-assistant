import React from 'react'
import { Link } from 'react-router-dom'
import {
  Phone, Mic, MonitorSmartphone, ShieldCheck, FileText, Search, ListChecks, Siren,
  Check, MousePointerClick, HardDrive
} from 'lucide-react'
import { useLang } from '../lib/lang'
import HeroScene from '../components/HeroScene'
import Footer from '../components/Footer'

const SAYINGS = [
  {
    icon: Siren,
    en: 'My phone was stolen. Please file a police complaint.',
    hi: 'मेरा फ़ोन चोरी हो गया, पुलिस में शिकायत दर्ज करवा दो।',
    send: 'Open the demo complaint portal at localhost:8000/demo/complaint, my phone was stolen'
  },
  {
    icon: FileText,
    en: 'Write a leave application for two days.',
    hi: 'दो दिन की छुट्टी की अर्ज़ी लिख दो।',
    send: 'Write a leave application for 2 days for a family function and save it as a Word file'
  },
  {
    icon: Search,
    en: 'How do I apply for a PAN card?',
    hi: 'PAN कार्ड के लिए कैसे अप्लाई करें?',
    send: 'Search the web for how to apply for a PAN card'
  },
  {
    icon: ListChecks,
    en: 'Remind me to pay the electricity bill by Friday.',
    hi: 'याद दिलाना, शुक्रवार तक बिजली का बिल भरना है।',
    send: 'मेरी टू-डू लिस्ट में जोड़ो: शुक्रवार तक बिजली का बिल भरना'
  }
]

const PROMISES = [
  {
    icon: ShieldCheck,
    title: { en: 'Nothing is sent without your yes', hi: 'आपकी हाँ के बिना कुछ नहीं जाता' },
    body: {
      en: 'Before any Submit, Send or Pay button, Aarav stops, reads out what will be sent and waits for you.',
      hi: 'सबमिट, भेजें या पेमेंट से पहले Aarav रुकता है, बताता है क्या भेजा जाएगा, और आपका इंतज़ार करता है।'
    }
  },
  {
    icon: MousePointerClick,
    title: { en: 'You can fix anything', hi: 'आप कुछ भी ठीक कर सकते हैं' },
    body: {
      en: 'Say “the city is Jaipur, not Jodhpur”, or click the field on screen and type it yourself.',
      hi: 'कहिए “शहर जयपुर है, जोधपुर नहीं”, या स्क्रीन पर उस खाने पर क्लिक करके ख़ुद लिखिए।'
    }
  },
  {
    icon: HardDrive,
    title: { en: 'Your files stay with you', hi: 'आपकी फ़ाइलें आपके पास' },
    body: {
      en: 'Letters and documents are saved on this computer, in your Documents folder. No account needed.',
      hi: 'चिट्ठियाँ और दस्तावेज़ इसी कंप्यूटर पर, आपके Documents फ़ोल्डर में सेव होते हैं। कोई अकाउंट नहीं चाहिए।'
    }
  }
]

const STEPS = [
  {
    icon: Mic,
    title: { en: 'Tell Aarav what you need', hi: 'Aarav को अपना काम बताइए' },
    body: {
      en: 'Speak in Hindi or English, like you would at a help desk. If something is missing, he asks.',
      hi: 'हिंदी या अंग्रेज़ी में बोलिए, जैसे किसी काउंटर पर बताते हैं। कुछ छूट जाए तो वह ख़ुद पूछेगा।'
    }
  },
  {
    icon: MonitorSmartphone,
    title: { en: 'Watch him do it', hi: 'उसे काम करते देखिए' },
    body: {
      en: 'The website opens next to the call. He explains each step out loud as he fills it in.',
      hi: 'वेबसाइट कॉल के बगल में खुलती है। हर खाना भरते हुए वह बोलकर बताता है।'
    }
  },
  {
    icon: ShieldCheck,
    title: { en: 'Say yes to send', hi: 'भेजने के लिए हाँ कहिए' },
    body: {
      en: 'Check the form, then say “haan” or press the green button. Only then does it go.',
      hi: 'फ़ॉर्म जाँचिए, फिर “हाँ” कहिए या हरा बटन दबाइए। तभी फ़ॉर्म जाता है।'
    }
  }
]

export default function HomePage() {
  const { pick, lang } = useLang()
  const other = lang === 'hi' ? 'en' : 'hi'

  return (
    <div className="overflow-x-clip">
      {/* ---------- Hero ---------- */}
      <section className="page pt-10 pb-16 sm:pt-14 lg:pt-20 lg:pb-24 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-14 lg:gap-16 items-center">
        <div>
          <h1 className={`font-extrabold text-ink text-4xl sm:text-5xl ${lang === 'hi' ? 'leading-[1.15]' : 'lg:text-6xl'}`}>
            {pick({ en: 'You speak. Aarav fills the form. You say yes.', hi: 'आप बोलिए। Aarav फ़ॉर्म भरेगा। आप हाँ कहिए।' })}
          </h1>
          <p className="lede mt-6">
            {pick({
              en: 'A helper on a video call who does online work with you, step by step: complaints, applications, forms and letters.',
              hi: 'वीडियो कॉल पर एक सहायक जो ऑनलाइन काम आपके साथ, क़दम-क़दम पर करता है: शिकायत, अर्ज़ी, फ़ॉर्म और चिट्ठी।'
            })}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link to="/assistant" className="btn-call shadow-lift">
              <Phone className="w-5 h-5" aria-hidden="true" />
              {pick({ en: 'Talk to Aarav', hi: 'Aarav से बात करें' })}
            </Link>
            <a href="#how" className="btn-quiet min-h-[52px] px-6">
              {pick({ en: 'How it works', hi: 'यह कैसे काम करता है' })}
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-ink-soft">
            {[
              { en: 'Hindi and English', hi: 'हिंदी और अंग्रेज़ी' },
              { en: 'Asks before submitting', hi: 'भेजने से पहले पूछता है' },
              { en: 'No sign-up', hi: 'साइन-अप नहीं' }
            ].map((x) => (
              <li key={x.en} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-leaf" aria-hidden="true" /> {pick(x)}
              </li>
            ))}
          </ul>
        </div>

        <HeroScene />
      </section>

      {/* ---------- Promises (trust) ---------- */}
      <section aria-labelledby="promises" className="bg-white border-y border-paper-line">
        <div className="page section grid lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] gap-10 lg:gap-16">
          <div>
            <h2 id="promises" className="h-section">{pick({ en: 'Made to be safe for everyone', hi: 'हर किसी के लिए सुरक्षित' })}</h2>
            <p className="lede mt-4">
              {pick({
                en: 'Aarav works like a careful helper sitting next to you. You can see everything, and you decide.',
                hi: 'Aarav आपके बगल में बैठे एक सावधान सहायक की तरह काम करता है। सब आपके सामने होता है, और फ़ैसला आपका।'
              })}
            </p>
          </div>
          <ul className="grid sm:grid-cols-3 gap-8 sm:gap-6">
            {PROMISES.map(({ icon: Icon, title, body }) => (
              <li key={title.en}>
                <span className="w-12 h-12 rounded-full bg-leaf-tint text-leaf-deep flex items-center justify-center">
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-xl font-bold">{pick(title)}</h3>
                <p className="mt-2 text-ink-soft">{pick(body)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Things you can say ---------- */}
      <section aria-labelledby="say" className="page section">
        <div className="max-w-measure">
          <h2 id="say" className="h-section">{pick({ en: 'Just say it the way you would', hi: 'जैसे आप बोलते हैं, वैसे ही कहिए' })}</h2>
          <p className="lede mt-4">{pick({ en: 'Tap one to start a call with it.', hi: 'किसी एक को दबाइए, कॉल उसी से शुरू होगी।' })}</p>
        </div>
        <ul className="mt-10 grid md:grid-cols-2 gap-5">
          {SAYINGS.map((s) => (
            <li key={s.en}>
              <Link to={`/assistant?say=${encodeURIComponent(s.send)}`}
                className="group flex gap-4 h-full bg-white rounded-card rounded-bl-md border border-paper-line p-5 sm:p-6 shadow-card hover:border-leaf/60 transition-colors duration-200">
                <span className="w-11 h-11 rounded-full bg-paper flex items-center justify-center shrink-0 group-hover:bg-leaf-tint transition-colors duration-200">
                  <s.icon className="w-5 h-5 text-leaf-deep" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-lg text-ink leading-snug">“{s[lang]}”</span>
                  <span className="block mt-1 text-sm text-ink-muted" lang={other}>{s[other]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- How it works (a real sequence) ---------- */}
      <section id="how" aria-labelledby="how-title" className="bg-paper-deep/60 border-y border-paper-line scroll-mt-20">
        <div className="page section">
          <h2 id="how-title" className="h-section">{pick({ en: 'How it works', hi: 'यह कैसे काम करता है' })}</h2>
          <ol className="mt-12 grid md:grid-cols-3 gap-10 md:gap-8 relative">
            <span className="hidden md:block absolute top-6 left-6 right-[calc(33%-1.5rem)] h-px bg-ink/20" aria-hidden="true" />
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <li key={i} className="relative">
                <span className="relative w-12 h-12 rounded-full bg-ink text-white font-display font-bold text-xl flex items-center justify-center pt-0.5 ring-8 ring-paper-deep" aria-hidden="true">{i + 1}</span>
                <h3 className="mt-5 text-xl font-bold flex items-center gap-2">
                  {pick(title)} <Icon className="w-5 h-5 text-ink-muted" aria-hidden="true" />
                </h3>
                <p className="mt-2 text-ink-soft max-w-[22rem]">{pick(body)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Closing call ---------- */}
      <section className="page section">
        <div className="relative overflow-hidden bg-ink text-white rounded-surface px-6 py-12 sm:px-14 sm:py-16 flex flex-col lg:flex-row lg:items-center gap-8 justify-between">
          <img src="/images/aarav-portrait.webp" alt="" width="480" height="480" loading="lazy"
            className="hidden lg:block absolute right-56 -bottom-10 w-56 opacity-90 pointer-events-none" />
          <div className="relative max-w-xl">
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              {pick({ en: 'Have a form to fill today?', hi: 'आज कोई फ़ॉर्म भरना है?' })}
            </h2>
            <p className="mt-3 text-lg text-white/80">
              {pick({ en: 'Start a call and tell Aarav what you need. It takes a minute.', hi: 'कॉल शुरू कीजिए और Aarav को अपना काम बताइए। एक मिनट लगेगा।' })}
            </p>
          </div>
          <Link to="/assistant" className="btn-call relative shrink-0 self-start lg:self-auto">
            <Phone className="w-5 h-5" aria-hidden="true" />
            {pick({ en: 'Talk to Aarav', hi: 'Aarav से बात करें' })}
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  )
}
