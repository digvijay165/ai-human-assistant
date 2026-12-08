import React from 'react'
import { Link } from 'react-router-dom'
import { Phone, Mic, MonitorSmartphone, ShieldCheck, FileText, Search, ListChecks, Siren } from 'lucide-react'
import { useLang } from '../lib/lang'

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

const STEPS = [
  {
    icon: Mic,
    title: { en: 'Tell Aarav what you need', hi: 'Aarav को अपना काम बताइए' },
    body: {
      en: 'Speak in Hindi or English, like you would to a person at a help desk. Aarav asks if anything is missing.',
      hi: 'हिंदी या अंग्रेज़ी में बोलिए, जैसे किसी काउंटर पर बताते हैं। कुछ छूट जाए तो Aarav ख़ुद पूछेगा।'
    }
  },
  {
    icon: MonitorSmartphone,
    title: { en: 'Watch him fill it in', hi: 'उसे भरते हुए देखिए' },
    body: {
      en: 'The website opens next to the call. Every field he types is shown and explained out loud. Click any field to fix it yourself.',
      hi: 'वेबसाइट कॉल के बगल में खुलती है। हर खाना भरते हुए Aarav बोलकर बताता है। कुछ ग़लत हो तो उस खाने पर क्लिक करके ख़ुद ठीक कीजिए।'
    }
  },
  {
    icon: ShieldCheck,
    title: { en: 'Nothing is sent until you say yes', hi: 'आपकी हाँ के बिना कुछ नहीं भेजा जाता' },
    body: {
      en: 'Before any Submit button, Aarav stops and asks. Say “haan” or press Approve, and only then it goes.',
      hi: 'सबमिट करने से पहले Aarav रुककर पूछता है। “हाँ” कहिए या Approve दबाइए, तभी फ़ॉर्म जाएगा।'
    }
  }
]

export default function HomePage() {
  const { pick, lang } = useLang()

  return (
    <div className="overflow-x-clip">
      {/* ---------- Hero ---------- */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 lg:pt-16 lg:pb-24 grid lg:grid-cols-[1.05fr_1fr] gap-12 items-center">
        <div>
          <h1 className={`font-extrabold text-ink ${lang === 'hi' ? 'text-4xl sm:text-5xl leading-tight' : 'text-4xl sm:text-5xl'}`}>
            {pick({ en: 'You speak. Aarav fills the form. You say yes.', hi: 'आप बोलिए। Aarav फ़ॉर्म भरेगा। आप हाँ कहिए।' })}
          </h1>
          <p className="mt-5 text-lg text-ink-soft max-w-[34rem]">
            {pick({
              en: 'A helper on a video call who does online work with you: complaints, applications, forms and letters. In Hindi or English, free, on your own computer.',
              hi: 'वीडियो कॉल पर एक सहायक जो ऑनलाइन काम आपके साथ करता है: शिकायत, अर्ज़ी, फ़ॉर्म और चिट्ठी। हिंदी या अंग्रेज़ी में, मुफ़्त, आपके अपने कंप्यूटर पर।'
            })}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link to="/assistant" className="btn-call shadow-lift">
              <Phone className="w-5 h-5" aria-hidden="true" />
              {pick({ en: 'Talk to Aarav', hi: 'Aarav से बात करें' })}
            </Link>
            <a href="#how" className="btn-quiet min-h-[52px]">
              {pick({ en: 'How it works', hi: 'यह कैसे काम करता है' })}
            </a>
          </div>
        </div>

        {/* The filled form, stamped */}
        <figure className="relative mx-auto w-full max-w-[34rem]">
          <div className="bg-white rounded-2xl shadow-slip p-2 rotate-[1.2deg]">
            <img src="/images/form-filling.jpg" width="800" height="630" loading="eager" fetchpriority="high"
              alt={pick({ en: 'A complaint form filled in by Aarav: name Ramesh Kumar, city Jaipur, complaint type Theft.', hi: 'Aarav द्वारा भरा गया शिकायत फ़ॉर्म: नाम रमेश कुमार, शहर जयपुर, शिकायत चोरी।' })}
              className="rounded-xl w-full h-auto" />
          </div>
          <div className="absolute -bottom-6 -left-3 sm:-left-8">
            <div className="stamp text-2xl sm:text-3xl bg-paper/90">
              {pick({ en: 'Sent only with your yes', hi: 'आपकी हाँ के बाद ही' })}
            </div>
          </div>
          <figcaption className="sr-only">{pick({ en: 'Example of a filled form', hi: 'भरे हुए फ़ॉर्म का उदाहरण' })}</figcaption>
        </figure>
      </section>

      {/* ---------- Things you can say ---------- */}
      <section className="bg-white border-y border-paper-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <h2 className="text-3xl font-bold">{pick({ en: 'Things you can say', hi: 'आप ऐसे बोल सकते हैं' })}</h2>
          <p className="mt-2 text-ink-muted">{pick({ en: 'Tap one to start a call with it.', hi: 'किसी एक को दबाइए, कॉल उसी से शुरू होगी।' })}</p>
          <ul className="mt-8 grid sm:grid-cols-2 gap-x-8 gap-y-5">
            {SAYINGS.map(({ icon: Icon, en, hi, send }) => (
              <li key={en}>
                <Link to={`/assistant?say=${encodeURIComponent(send)}`}
                  className="group flex items-start gap-3 rounded-2xl rounded-bl-sm bg-paper border border-paper-line px-5 py-4 min-h-[64px] hover:border-ink/40 transition-colors duration-200">
                  <Icon className="w-6 h-6 text-leaf shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-lg text-ink leading-snug">“{lang === 'hi' ? hi : en}”</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- How it works (a real sequence) ---------- */}
      <section id="how" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 scroll-mt-20">
        <h2 className="text-3xl font-bold">{pick({ en: 'How it works', hi: 'यह कैसे काम करता है' })}</h2>
        <ol className="mt-10 grid md:grid-cols-3 gap-10">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={i} className="relative">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-full bg-ink text-white font-display font-bold text-xl flex items-center justify-center pt-0.5" aria-hidden="true">{i + 1}</span>
                <Icon className="w-6 h-6 text-ink-muted" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-xl font-bold">{pick(title)}</h3>
              <p className="mt-2 text-ink-soft">{pick(body)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Closing call ---------- */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div className="bg-ink text-white rounded-3xl px-6 py-10 sm:px-12 sm:py-12 flex flex-col md:flex-row md:items-center gap-6 justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white">{pick({ en: 'Free, and your details stay on your computer.', hi: 'मुफ़्त, और आपकी जानकारी आपके कंप्यूटर पर ही रहती है।' })}</h2>
            <p className="mt-2 text-white/80">{pick({ en: 'No account, no sign-up. Works best in Chrome or Edge.', hi: 'न अकाउंट, न साइन-अप। Chrome या Edge में सबसे अच्छा चलता है।' })}</p>
          </div>
          <Link to="/assistant" className="btn-call shrink-0">
            <Phone className="w-5 h-5" aria-hidden="true" />
            {pick({ en: 'Talk to Aarav', hi: 'Aarav से बात करें' })}
          </Link>
        </div>
      </section>

      <footer className="border-t border-paper-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap gap-4 justify-between text-sm text-ink-muted">
          <p>{pick({ en: 'Aarav is a helper, not a government service. Always check a form before you approve it.', hi: 'Aarav एक सहायक है, सरकारी सेवा नहीं। मंज़ूरी देने से पहले फ़ॉर्म ज़रूर जाँच लें।' })}</p>
          <Link to="/help" className="underline underline-offset-4 hover:text-ink">{pick({ en: 'Help and setup', hi: 'मदद और सेटअप' })}</Link>
        </div>
      </footer>
    </div>
  )
}
