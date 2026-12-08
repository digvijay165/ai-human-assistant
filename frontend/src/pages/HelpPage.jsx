import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, XCircle, Loader2, Phone } from 'lucide-react'
import { useLang } from '../lib/lang'
import { canListen } from '../lib/voice'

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

const FAQ = [
  {
    q: { en: 'Aarav says “not connected”. What do I do?', hi: 'Aarav “कनेक्ट नहीं है” बोल रहा है, क्या करूँ?' },
    a: {
      en: 'The helper program on your computer is not running. Double-click start-assistant.bat in the project folder, wait for two black windows to open, then refresh this page.',
      hi: 'कंप्यूटर पर सहायक प्रोग्राम चालू नहीं है। प्रोजेक्ट फ़ोल्डर में start-assistant.bat पर डबल-क्लिक कीजिए, दो काली विंडो खुलने तक रुकिए, फिर यह पेज रिफ़्रेश कीजिए।'
    }
  },
  {
    q: { en: 'He does not hear me.', hi: 'वह मेरी आवाज़ नहीं सुन रहा।' },
    a: {
      en: 'Use Chrome or Edge. When the browser asks for the microphone, press Allow. If you pressed Block by mistake, click the lock icon next to the address and allow the microphone. You can always type instead.',
      hi: 'Chrome या Edge इस्तेमाल कीजिए। ब्राउज़र माइक्रोफ़ोन माँगे तो Allow दबाइए। ग़लती से Block दबा दिया हो, तो पते के पास ताले के निशान पर क्लिक करके माइक्रोफ़ोन चालू कीजिए। आप लिखकर भी बात कर सकते हैं।'
    }
  },
  {
    q: { en: 'He is slow to answer.', hi: 'वह जवाब देने में देर लगाता है।' },
    a: {
      en: 'Aarav thinks with Groq over the internet, so a slow connection makes him slower. Each step he takes is shown in the list under the screen.',
      hi: 'Aarav इंटरनेट पर Groq से सोचता है, इसलिए धीमे इंटरनेट पर वह भी धीमा चलता है। वह क्या कर रहा है, यह स्क्रीन के नीचे की सूची में दिखता है।'
    }
  },
  {
    q: { en: 'He filled something wrong.', hi: 'उसने कुछ ग़लत भर दिया।' },
    a: {
      en: 'Just say it: “the city is Jaipur, not Jodhpur”. Or click the field on the screen and type the right value yourself.',
      hi: 'बस बोल दीजिए: “शहर जयपुर है, जोधपुर नहीं”। या स्क्रीन पर उस खाने पर क्लिक करके सही जानकारी ख़ुद लिखिए।'
    }
  },
  {
    q: { en: 'Can he submit a form without asking me?', hi: 'क्या वह मुझसे पूछे बिना फ़ॉर्म भेज सकता है?' },
    a: {
      en: 'No. Before any Submit, Send or Pay button he stops and waits for your yes.',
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

  const Check = ({ state, ok, fail, checking }) => (
    <li className="flex items-start gap-3 py-3">
      {state === 'ok' ? <CheckCircle2 className="w-6 h-6 text-leaf shrink-0" aria-hidden="true" />
        : state === 'checking' ? <Loader2 className="w-6 h-6 text-ink-muted animate-spin shrink-0" aria-hidden="true" />
        : <XCircle className="w-6 h-6 text-alert shrink-0" aria-hidden="true" />}
      <span className="text-lg">{state === 'ok' ? ok : state === 'checking' ? checking : fail}</span>
    </li>
  )

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-4xl font-extrabold">{pick({ en: 'Help', hi: 'मदद' })}</h1>

      <section aria-labelledby="check" className="mt-8 bg-white rounded-2xl border border-paper-line px-6 py-4">
        <h2 id="check" className="text-xl font-bold pt-2">{pick({ en: 'Is everything ready?', hi: 'क्या सब तैयार है?' })}</h2>
        <ul className="divide-y divide-paper-line" aria-live="polite">
          <Check state={server}
            ok={pick({ en: 'Aarav is running on this computer.', hi: 'Aarav इस कंप्यूटर पर चालू है।' })}
            fail={pick({ en: 'Aarav is not running. Double-click start-assistant.bat.', hi: 'Aarav चालू नहीं है। start-assistant.bat पर डबल-क्लिक कीजिए।' })}
            checking={pick({ en: 'Checking…', hi: 'जाँच हो रही है…' })} />
          <Check state={groq}
            ok={pick({ en: 'The Groq key is set, so Aarav can think.', hi: 'Groq की चाबी लगी है, Aarav सोच सकता है।' })}
            fail={pick({ en: 'No Groq key. Put it after GROQ_API_KEY= in backend/.env, then restart.', hi: 'Groq की चाबी नहीं है। backend/.env में GROQ_API_KEY= के बाद लिखें, फिर दोबारा चालू करें।' })}
            checking={pick({ en: 'Checking…', hi: 'जाँच हो रही है…' })} />
          <Check state={mic}
            ok={pick({ en: 'This browser can hear your voice.', hi: 'यह ब्राउज़र आपकी आवाज़ सुन सकता है।' })}
            fail={pick({ en: 'Voice needs Chrome or Edge. You can still type.', hi: 'बोलने के लिए Chrome या Edge चाहिए। लिखकर बात कर सकते हैं।' })} />
        </ul>
      </section>

      <section aria-labelledby="faq" className="mt-12">
        <h2 id="faq" className="text-2xl font-bold">{pick({ en: 'Common questions', hi: 'आम सवाल' })}</h2>
        <div className="mt-4 divide-y divide-paper-line border-y border-paper-line">
          {FAQ.map(({ q, a }) => (
            <details key={q.en} className="group py-1">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 py-4 min-h-[56px] text-lg font-semibold">
                {pick(q)}
                <span className="text-2xl text-ink-muted transition-transform duration-200 group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="pb-5 text-ink-soft max-w-prose">{pick(a)}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="mt-12">
        <Link to="/assistant" className="btn-call">
          <Phone className="w-5 h-5" aria-hidden="true" />
          {pick({ en: 'Talk to Aarav', hi: 'Aarav से बात करें' })}
        </Link>
      </div>
    </div>
  )
}
