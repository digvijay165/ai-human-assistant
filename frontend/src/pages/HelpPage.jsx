import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2, XCircle, Loader2, Mic, Plus, Phone, Siren, HeartPulse, ShieldAlert, UserRound, Baby,
  ShoppingBag, TrainFront, Landmark, Fingerprint, Zap
} from 'lucide-react'
import { useLang } from '../lib/lang'
import { canListen } from '../lib/voice'
import Footer from '../components/Footer'

function useChecks() {
  const [server, setServer] = useState('checking')
  const [groq, setGroq] = useState('checking')
  useEffect(() => {
    fetch('/api/work/status')
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => { setServer('ok'); setGroq(d.groq_key ? 'ok' : 'fail') })
      .catch(() => { setServer('fail'); setGroq('fail') })
  }, [])
  return { server, groq, mic: canListen ? 'ok' : 'fail' }
}

// National helplines (free to call from any phone in India).
const HELPLINES = [
  { n: '112', icon: Siren, tone: 'bg-alert-tint text-alert', en: 'Emergency: police, fire, ambulance', hi: 'आपातकाल: पुलिस, फ़ायर, एम्बुलेंस' },
  { n: '108', icon: HeartPulse, tone: 'bg-alert-tint text-alert', en: 'Ambulance', hi: 'एम्बुलेंस' },
  { n: '1930', icon: ShieldAlert, tone: 'bg-sky-tint text-sky', en: 'Online fraud and cyber crime', hi: 'ऑनलाइन धोखाधड़ी और साइबर अपराध' },
  { n: '181', icon: UserRound, tone: 'bg-marigold-tint text-marigold-deep', en: 'Women helpline', hi: 'महिला हेल्पलाइन' },
  { n: '1098', icon: Baby, tone: 'bg-marigold-tint text-marigold-deep', en: 'Child helpline', hi: 'बाल हेल्पलाइन' },
  { n: '1915', icon: ShoppingBag, tone: 'bg-leaf-tint text-leaf-deep', en: 'Consumer complaints', hi: 'उपभोक्ता शिकायत' },
  { n: '139', icon: TrainFront, tone: 'bg-sky-tint text-sky', en: 'Railway help', hi: 'रेलवे सहायता' },
  { n: '14448', icon: Landmark, tone: 'bg-leaf-tint text-leaf-deep', en: 'Bank complaints (RBI)', hi: 'बैंक की शिकायत (RBI)' },
  { n: '1947', icon: Fingerprint, tone: 'bg-paper-deep text-ink', en: 'Aadhaar help', hi: 'आधार सहायता' },
  { n: '1912', icon: Zap, tone: 'bg-marigold-tint text-marigold-deep', en: 'Electricity complaints', hi: 'बिजली की शिकायत' }
]

const FAQ = [
  {
    q: { en: 'The AI Assistant says “not connected”. What do I do?', hi: 'AI सहायक “कनेक्ट नहीं है” बोल रहा है, क्या करूँ?' },
    a: {
      en: 'The helper program on your computer is not running. Double-click start-assistant.bat in the project folder, wait for two black windows to open, then refresh this page.',
      hi: 'कंप्यूटर पर सहायक प्रोग्राम चालू नहीं है। प्रोजेक्ट फ़ोल्डर में start-assistant.bat पर डबल-क्लिक कीजिए, दो काली विंडो खुलने तक रुकिए, फिर यह पेज रिफ़्रेश कीजिए।'
    }
  },
  {
    q: { en: 'It does not hear me.', hi: 'वह मेरी आवाज़ नहीं सुन रहा।' },
    a: {
      en: 'Use Chrome or Edge. When the browser asks for the microphone, press Allow. If you pressed Block by mistake, click the lock icon next to the address and allow the microphone. You can always type instead.',
      hi: 'Chrome या Edge इस्तेमाल कीजिए। ब्राउज़र माइक्रोफ़ोन माँगे तो Allow दबाइए। ग़लती से Block दबा दिया हो, तो पते के पास ताले के निशान पर क्लिक करके माइक्रोफ़ोन चालू कीजिए। आप लिखकर भी बात कर सकते हैं।'
    }
  },
  {
    q: { en: 'Can I talk in Hindi, English or Hinglish?', hi: 'क्या मैं हिंदी, अंग्रेज़ी या हिंग्लिश में बात कर सकता हूँ?' },
    a: {
      en: 'Yes. Speak or type the way you normally do, for example “mujhe bijli ka bill bharna hai”. It notices your language by itself and answers the same way. The English | हिंदी switch at the top only changes the words on the screen.',
      hi: 'हाँ। जैसे आप आम तौर पर बोलते हैं, वैसे ही बोलिए या लिखिए, जैसे “mujhe bijli ka bill bharna hai”। वह आपकी भाषा ख़ुद पहचानकर उसी में जवाब देता है। ऊपर का English | हिंदी बटन सिर्फ़ स्क्रीन के शब्द बदलता है।'
    }
  },
  {
    q: { en: 'Can I see the website in my own browser too?', hi: 'क्या मैं वेबसाइट अपने ब्राउज़र में भी देख सकता हूँ?' },
    a: {
      en: 'Yes. On the live screen, turn on the “My browser” switch. Every website the AI Assistant opens will also open in your own browser. You can also use the live screen like a normal browser: search, go back, click and type.',
      hi: 'हाँ। लाइव स्क्रीन पर “मेरा ब्राउज़र” बटन चालू कीजिए। AI सहायक जो भी वेबसाइट खोलेगा, वह आपके अपने ब्राउज़र में भी खुलेगी। लाइव स्क्रीन को आम ब्राउज़र की तरह भी चला सकते हैं: खोजिए, पीछे जाइए, क्लिक कीजिए और लिखिए।'
    }
  },
  {
    q: { en: 'It is slow to answer.', hi: 'वह जवाब देने में देर लगाता है।' },
    a: {
      en: 'The AI Assistant thinks with Groq over the internet, so a slow connection makes it slower. Each step it takes is shown in the list under the screen.',
      hi: 'AI सहायक इंटरनेट पर Groq से सोचता है, इसलिए धीमे इंटरनेट पर वह भी धीमा चलता है। वह क्या कर रहा है, यह स्क्रीन के नीचे की सूची में दिखता है।'
    }
  },
  {
    q: { en: 'It filled something wrong.', hi: 'उसने कुछ ग़लत भर दिया।' },
    a: {
      en: 'Just say it: “the city is Jaipur, not Jodhpur”. Or click the field on the screen and type the right value yourself.',
      hi: 'बस बोल दीजिए: “शहर जयपुर है, जोधपुर नहीं”। या स्क्रीन पर उस खाने पर क्लिक करके सही जानकारी ख़ुद लिखिए।'
    }
  },
  {
    q: { en: 'Can it submit a form without asking me?', hi: 'क्या वह मुझसे पूछे बिना फ़ॉर्म भेज सकता है?' },
    a: {
      en: 'No. Before any Submit, Send or Pay button it stops and waits for your yes.',
      hi: 'नहीं। सबमिट, भेजें या पेमेंट वाले किसी भी बटन से पहले वह रुकता है और आपकी हाँ का इंतज़ार करता है।'
    }
  },
  {
    q: { en: 'Where are my letters and documents saved?', hi: 'मेरी चिट्ठियाँ और दस्तावेज़ कहाँ सेव होते हैं?' },
    a: {
      en: 'In the folder Documents › AI Assistant Work on this computer. Open the “My work” tab during a call to see them.',
      hi: 'इसी कंप्यूटर पर Documents › AI Assistant Work फ़ोल्डर में। कॉल के दौरान “मेरा काम” टैब खोलकर देख सकते हैं।'
    }
  }
]

export default function HelpPage() {
  const { pick } = useLang()
  const { server, groq, mic } = useChecks()

  const Check = ({ state, title, ok, fail, checking }) => (
    <li className="flex items-start gap-3 py-4">
      {state === 'ok' ? <CheckCircle2 className="w-6 h-6 text-leaf shrink-0" aria-hidden="true" />
        : state === 'checking' ? <Loader2 className="w-6 h-6 text-ink-muted animate-spin shrink-0" aria-hidden="true" />
        : <XCircle className="w-6 h-6 text-alert shrink-0" aria-hidden="true" />}
      <span>
        <span className="block font-semibold text-ink">{title}</span>
        <span className={`block mt-0.5 text-sm ${state === 'fail' ? 'text-alert' : 'text-ink-muted'}`}>
          {state === 'ok' ? ok : state === 'checking' ? checking : fail}
        </span>
      </span>
    </li>
  )
  const checking = pick({ en: 'Checking…', hi: 'जाँच हो रही है…' })
  const allOk = server === 'ok' && groq === 'ok'

  return (
    <div>
      <header className="border-b border-paper-line">
        <div className="page pt-12 pb-10 sm:pt-16 sm:pb-12">
          <h1 className="text-4xl sm:text-5xl font-extrabold">{pick({ en: 'Help and setup', hi: 'मदद और सेटअप' })}</h1>
          <p className="lede mt-4">
            {pick({
              en: 'Check that the AI Assistant is ready on this computer, and find quick answers to common problems.',
              hi: 'देखिए कि AI सहायक इस कंप्यूटर पर तैयार है या नहीं, और आम परेशानियों के जल्दी जवाब पाइए।'
            })}
          </p>
        </div>
      </header>

      <div className="page py-12 sm:py-16 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12 lg:gap-16 items-start">
        <section aria-labelledby="check" className="surface px-6 py-5 lg:sticky lg:top-24">
          <h2 id="check" className="text-xl font-bold">{pick({ en: 'Is everything ready?', hi: 'क्या सब तैयार है?' })}</h2>
          <ul className="mt-1 divide-y divide-paper-line" aria-live="polite">
            <Check state={server} checking={checking}
              title={pick({ en: 'Helper program', hi: 'सहायक प्रोग्राम' })}
              ok={pick({ en: 'Running on this computer.', hi: 'इस कंप्यूटर पर चालू है।' })}
              fail={pick({ en: 'Not running. Double-click start-assistant.bat.', hi: 'चालू नहीं है। start-assistant.bat पर डबल-क्लिक कीजिए।' })} />
            <Check state={groq} checking={checking}
              title={pick({ en: 'Groq key', hi: 'Groq की चाबी' })}
              ok={pick({ en: 'Set, so the AI Assistant can think.', hi: 'लगी है, AI सहायक सोच सकता है।' })}
              fail={pick({ en: 'Missing. Put it after GROQ_API_KEY= in backend/.env, then restart.', hi: 'नहीं मिली। backend/.env में GROQ_API_KEY= के बाद लिखें, फिर दोबारा चालू करें।' })} />
            <Check state={mic}
              title={pick({ en: 'Voice', hi: 'आवाज़' })}
              ok={pick({ en: 'This browser can hear you.', hi: 'यह ब्राउज़र आपको सुन सकता है।' })}
              fail={pick({ en: 'Needs Chrome or Edge. You can still type.', hi: 'Chrome या Edge चाहिए। लिखकर बात कर सकते हैं।' })} />
          </ul>
          <Link to="/assistant" className={`${allOk ? 'btn-call' : 'btn-quiet'} w-full mt-4`}>
            <Mic className="w-5 h-5" aria-hidden="true" />
            {pick({ en: 'Start talking', hi: 'बात शुरू करें' })}
          </Link>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className="h-section">{pick({ en: 'Common questions', hi: 'आम सवाल' })}</h2>
          <div className="mt-6 divide-y divide-paper-line border-y border-paper-line">
            {FAQ.map(({ q, a }) => (
              <details key={q.en} className="group">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-4 py-5 min-h-[56px] text-lg font-semibold text-ink hover:text-ink-soft [&::-webkit-details-marker]:hidden">
                  {pick(q)}
                  <span className="w-9 h-9 shrink-0 rounded-full bg-white border border-paper-line flex items-center justify-center transition-transform duration-200 group-open:rotate-45" aria-hidden="true">
                    <Plus className="w-4 h-4" />
                  </span>
                </summary>
                <p className="pb-6 -mt-1 text-ink-soft max-w-prose">{pick(a)}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <section aria-labelledby="helplines" className="bg-white border-t border-paper-line">
        <div className="page section">
          <h2 id="helplines" className="h-section">{pick({ en: 'Helpline numbers', hi: 'हेल्पलाइन नंबर' })}</h2>
          <p className="lede mt-3">
            {pick({
              en: 'Free to call from any phone. In an emergency, call 112 first. On a phone, tap a number to call.',
              hi: 'किसी भी फ़ोन से मुफ़्त कॉल। आपातकाल में सबसे पहले 112 पर कॉल कीजिए। फ़ोन पर नंबर दबाकर सीधे कॉल करें।'
            })}
          </p>
          <ul className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {HELPLINES.map(({ icon: Icon, ...h }) => (
              <li key={h.n}>
                <a href={`tel:${h.n}`} className="group h-full min-h-[88px] flex lg:flex-col items-center lg:items-start gap-4 lg:gap-3 rounded-card border border-paper-line bg-paper/40 hover:bg-white hover:border-ink/30 hover:shadow-card p-4 lg:p-5 transition-colors">
                  <span className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center ${h.tone}`}>
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 font-display text-3xl text-ink tabular-nums" style={{ fontWeight: 680 }}>
                      {h.n}
                      <Phone className="w-4 h-4 text-ink-faint group-hover:text-leaf" aria-hidden="true" />
                    </span>
                    <span className="block text-ink-soft leading-snug">{pick(h)}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Footer />
    </div>
  )
}
