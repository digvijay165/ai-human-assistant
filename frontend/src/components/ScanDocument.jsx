import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, X, Loader2, RotateCcw, Check, AlertTriangle, ScanLine, Lock } from 'lucide-react'
import { useLang } from '../lib/lang'

const T = {
  en: {
    title: 'Scan a card or bill', sub: 'Aadhaar, PAN, voter ID, licence, or a bill',
    tips: 'Hold it flat, in good light, so the whole card fills the box.',
    take: 'Take photo', choose: 'Choose a photo', close: 'Close',
    noCamera: 'The camera could not be opened. You can choose a photo of the card instead.',
    reading: 'Reading the details…',
    review: 'Check these details', reviewSub: 'Fix anything that is wrong. Nothing is filled until you press the green button.',
    retake: 'Take again', use: 'Use these details', cancel: 'Cancel',
    notFound: 'No card or bill could be read in that photo. Try again with the whole document in the box, flat and in good light.',
    failed: 'Could not read the photo right now. Please try again.',
    check: 'Please check this', unclear: 'Hard to read — please check',
    privacy: 'The photo is sent to the AI service only to read the text. It is not saved.',
    fields: {
      name: 'Name', father_or_husband_name: 'Father / husband name', dob: 'Date of birth', gender: 'Gender',
      aadhaar_number: 'Aadhaar number', pan_number: 'PAN number', voter_id_number: 'Voter ID number', dl_number: 'Licence number',
      passport_number: 'Passport number', other_id_number: 'ID number', mobile: 'Mobile', email: 'Email', address: 'Address',
      city: 'City', state: 'State', pincode: 'Pincode', provider: 'Company', consumer_number: 'Consumer number',
      bill_amount: 'Bill amount', due_date: 'Due date'
    }
  },
  hi: {
    title: 'कार्ड या बिल स्कैन करें', sub: 'आधार, पैन, वोटर आईडी, लाइसेंस, या कोई बिल',
    tips: 'कार्ड को सीधा रखिए, अच्छी रोशनी में, ताकि पूरा कार्ड डिब्बे में आ जाए।',
    take: 'फ़ोटो लें', choose: 'फ़ोटो चुनें', close: 'बंद करें',
    noCamera: 'कैमरा नहीं खुल सका। आप कार्ड की कोई फ़ोटो चुन सकते हैं।',
    reading: 'जानकारी पढ़ी जा रही है…',
    review: 'यह जानकारी जाँच लीजिए', reviewSub: 'जो ग़लत हो, ठीक कर दीजिए। हरा बटन दबाने तक कुछ नहीं भरा जाएगा।',
    retake: 'फिर से लें', use: 'यह जानकारी इस्तेमाल करें', cancel: 'रद्द करें',
    notFound: 'इस फ़ोटो में कोई कार्ड या बिल नहीं पढ़ा जा सका। पूरा कार्ड डिब्बे में, सीधा और रोशनी में रखकर फिर कोशिश कीजिए।',
    failed: 'अभी फ़ोटो नहीं पढ़ी जा सकी। कृपया फिर कोशिश कीजिए।',
    check: 'कृपया इसे जाँचिए', unclear: 'साफ़ नहीं दिखा — कृपया जाँचिए',
    privacy: 'फ़ोटो सिर्फ़ लिखावट पढ़ने के लिए AI सेवा को भेजी जाती है। इसे सेव नहीं किया जाता।',
    fields: {
      name: 'नाम', father_or_husband_name: 'पिता / पति का नाम', dob: 'जन्म तिथि', gender: 'लिंग',
      aadhaar_number: 'आधार नंबर', pan_number: 'पैन नंबर', voter_id_number: 'वोटर आईडी नंबर', dl_number: 'लाइसेंस नंबर',
      passport_number: 'पासपोर्ट नंबर', other_id_number: 'आईडी नंबर', mobile: 'मोबाइल', email: 'ईमेल', address: 'पता',
      city: 'शहर', state: 'राज्य', pincode: 'पिनकोड', provider: 'कंपनी', consumer_number: 'उपभोक्ता नंबर',
      bill_amount: 'बिल की रक़म', due_date: 'आख़िरी तारीख़'
    }
  }
}

const DOC_HI = {
  aadhaar: 'आधार कार्ड', pan: 'पैन कार्ड', voter_id: 'वोटर आईडी', driving_licence: 'ड्राइविंग लाइसेंस', passport: 'पासपोर्ट',
  ration_card: 'राशन कार्ड', electricity_bill: 'बिजली का बिल', water_bill: 'पानी का बिल', gas_bill: 'गैस का बिल',
  mobile_bill: 'फ़ोन का बिल', bank_passbook: 'बैंक पासबुक', other: 'दस्तावेज़'
}

const MAX_SIDE = 1600

// Shrink a photo before sending: faster, and enough to read the text.
function toJpeg (source, w, h) {
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h))
  const c = document.createElement('canvas')
  c.width = Math.round(w * scale)
  c.height = Math.round(h * scale)
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height)
  return new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.88))
}

/**
 * Camera scanner for ID cards and bills. Reads the details, lets the user fix them,
 * and only then hands them over with onUse(details).
 */
export default function ScanDocument ({ open, onClose, onUse }) {
  const { lang } = useLang()
  const t = T[lang]
  const video = useRef(null)
  const stream = useRef(null)
  const fileRef = useRef(null)
  const [stage, setStage] = useState('camera') // camera | reading | review
  const [camError, setCamError] = useState(false)
  const [error, setError] = useState('')
  const [doc, setDoc] = useState(null)
  const [values, setValues] = useState({})

  const stopCamera = useCallback(() => {
    stream.current?.getTracks().forEach((tr) => tr.stop())
    stream.current = null
  }, [])

  const startCamera = useCallback(async () => {
    setCamError(false)
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      stream.current = s
      if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}) }
    } catch {
      setCamError(true)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    setStage('camera'); setError(''); setDoc(null); setValues({})
    startCamera()
    return stopCamera
  }, [open, startCamera, stopCamera])

  // The video element comes back after "Take again": hand it the camera again.
  useEffect(() => {
    const v = video.current
    if (stage === 'camera' && v && stream.current && v.srcObject !== stream.current) {
      v.srcObject = stream.current
      v.play().catch(() => {})
    }
  })

  // Escape closes.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const send = async (blob) => {
    setStage('reading'); setError('')
    stopCamera()
    try {
      const fd = new FormData()
      fd.append('image', blob, 'document.jpg')
      const r = await fetch('/api/scan/document', { method: 'POST', body: fd })
      const data = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(data.detail || t.failed)
      if (!data.found) throw new Error(t.notFound)
      setDoc(data)
      setValues(data.fields)
      setStage('review')
    } catch (e) {
      setError(e.message || t.failed)
      setStage('camera')
      startCamera()
    }
  }

  const takePhoto = async () => {
    const v = video.current
    if (!v || !v.videoWidth) return
    send(await toJpeg(v, v.videoWidth, v.videoHeight))
  }

  const choosePhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = async () => { URL.revokeObjectURL(url); send(await toJpeg(img, img.naturalWidth, img.naturalHeight)) }
    img.onerror = () => { URL.revokeObjectURL(url); setError(t.failed) }
    img.src = url
  }

  const retake = () => { setStage('camera'); setDoc(null); setError(''); startCamera() }

  const use = () => {
    const fields = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, String(v).trim()]).filter(([, v]) => v))
    onUse({ docType: doc.doc_type, docName: doc.doc_name, docNameShown: lang === 'hi' ? DOC_HI[doc.doc_type] : doc.doc_name, fields })
    onClose()
  }

  if (!open) return null
  const warnFor = (k) => (doc?.warnings || []).some((w) => w.startsWith(k + ' '))

  return (
    <div className="fixed inset-0 z-50 bg-ink/60 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="scan-title">
      <div className="w-full sm:max-w-2xl max-h-[100dvh] sm:max-h-[92vh] bg-white sm:rounded-card shadow-lift flex flex-col overflow-hidden">
        <div className="flex items-start gap-3 px-5 pt-5 pb-3 border-b border-paper-line">
          <span className="w-11 h-11 rounded-full bg-marigold-tint text-marigold-deep flex items-center justify-center shrink-0">
            <ScanLine className="w-6 h-6" aria-hidden="true" />
          </span>
          <div className="flex-1 min-w-0">
            <h2 id="scan-title" className="text-2xl">{stage === 'review' ? t.review : t.title}</h2>
            <p className="text-ink-soft">{stage === 'review' ? t.reviewSub : t.sub}</p>
          </div>
          <button onClick={onClose} className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-paper-deep shrink-0" aria-label={t.close}>
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
          {stage !== 'review' && (
            <>
              <div className="relative aspect-[4/3] sm:aspect-video bg-ink rounded-card overflow-hidden flex items-center justify-center">
                {!camError && <video ref={video} playsInline muted className="absolute inset-0 w-full h-full object-cover" />}
                {/* card-shaped guide */}
                {!camError && stage === 'camera' && (
                  <div className="absolute inset-[12%_10%] border-4 border-white/85 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" aria-hidden="true" />
                )}
                {camError && <p className="relative text-white/90 text-center px-6">{t.noCamera}</p>}
                {stage === 'reading' && (
                  <div className="absolute inset-0 bg-ink/75 flex flex-col items-center justify-center gap-3 text-white" aria-live="polite">
                    <Loader2 className="w-10 h-10 animate-spin" aria-hidden="true" />
                    <span className="text-lg font-semibold">{t.reading}</span>
                  </div>
                )}
              </div>
              <p className="mt-3 text-ink-soft">{t.tips}</p>
              {error && (
                <p className="mt-3 flex items-start gap-2 bg-alert-tint text-alert rounded-field px-3 py-2" role="alert">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" /> {error}
                </p>
              )}
            </>
          )}

          {stage === 'review' && doc && (
            <>
              <p className="inline-flex items-center gap-2 bg-leaf-tint text-leaf-deep font-semibold rounded-full px-3 py-1">
                <Check className="w-4 h-4" aria-hidden="true" /> {lang === 'hi' ? DOC_HI[doc.doc_type] : doc.doc_name}
              </p>
              <div className="mt-4 grid sm:grid-cols-2 gap-x-4 gap-y-3">
                {Object.keys(values).map((k) => {
                  const flag = warnFor(k) ? t.check : (doc.unclear || []).includes(k) ? t.unclear : ''
                  return (
                    <label key={k} className={k === 'address' ? 'sm:col-span-2' : ''}>
                      <span className="block text-sm font-semibold text-ink-soft">{t.fields[k] || k}</span>
                      <input value={values[k]} onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
                        autoComplete="off" spellCheck={false}
                        className={`field !py-2 mt-1 w-full ${flag ? '!border-marigold' : ''}`} />
                      {flag && <span className="mt-1 flex items-center gap-1 text-sm text-marigold-deep"><AlertTriangle className="w-4 h-4" aria-hidden="true" /> {flag}</span>}
                    </label>
                  )
                })}
              </div>
            </>
          )}

          <p className="mt-4 flex items-start gap-2 text-sm text-ink-muted">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" /> {t.privacy}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 px-5 py-4 border-t border-paper-line bg-paper">
          {stage === 'review' ? (
            <>
              <button onClick={retake} className="btn-quiet min-h-[48px]"><RotateCcw className="w-4 h-4" aria-hidden="true" /> {t.retake}</button>
              <button onClick={use} className="btn btn-call !py-3 !text-base"><Check className="w-5 h-5" aria-hidden="true" /> {t.use}</button>
            </>
          ) : (
            <>
              <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={choosePhoto} tabIndex={-1} aria-hidden="true" />
              <button onClick={() => fileRef.current?.click()} disabled={stage === 'reading'} className="btn-quiet min-h-[48px]">
                <ImagePlus className="w-5 h-5" aria-hidden="true" /> {t.choose}
              </button>
              {!camError && (
                <button onClick={takePhoto} disabled={stage === 'reading'} className="btn btn-call !py-3 !text-base disabled:opacity-50">
                  <Camera className="w-5 h-5" aria-hidden="true" /> {t.take}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
