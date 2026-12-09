import { Siren, Contact, FileText, Receipt, Search, Music, ShieldAlert, BookOpen } from 'lucide-react'

/**
 * The everyday jobs people come for. Shown as big picture-buttons on the home page and the call page.
 * Each one starts the call with a plain request; the assistant then asks only what it needs.
 * tone = colour of the icon circle, so the same job always looks the same.
 */
export const TASKS = [
  {
    icon: Siren, tone: 'alert',
    title: { en: 'File a complaint', hi: 'शिकायत दर्ज करें' },
    hint: { en: 'Police, fraud, bank, railway', hi: 'पुलिस, धोखाधड़ी, बैंक, रेलवे' },
    say: { en: 'I want to file a complaint', hi: 'मुझे शिकायत दर्ज करनी है' }
  },
  {
    icon: Contact, tone: 'marigold',
    title: { en: 'Apply for a card', hi: 'कार्ड के लिए आवेदन' },
    hint: { en: 'PAN, Aadhaar, voter ID, ration', hi: 'पैन, आधार, वोटर आईडी, राशन' },
    say: { en: 'I want to apply for an ID card or certificate', hi: 'मुझे कोई कार्ड या प्रमाण पत्र बनवाना है' }
  },
  {
    icon: FileText, tone: 'leaf',
    title: { en: 'Write a letter', hi: 'चिट्ठी लिखवाएँ' },
    hint: { en: 'Leave, request, application', hi: 'छुट्टी, अनुरोध, अर्ज़ी' },
    say: { en: 'I need to write a letter or application', hi: 'मुझे एक चिट्ठी या अर्ज़ी लिखवानी है' }
  },
  {
    icon: Receipt, tone: 'sky',
    title: { en: 'Pay a bill', hi: 'बिल भरें' },
    hint: { en: 'Electricity, water, mobile', hi: 'बिजली, पानी, मोबाइल' },
    say: { en: 'I want to pay a bill', hi: 'मुझे बिल भरना है' }
  },
  {
    icon: Search, tone: 'ink',
    title: { en: 'Find information', hi: 'जानकारी खोजें' },
    hint: { en: 'Schemes, trains, prices', hi: 'योजनाएँ, ट्रेन, दाम' },
    say: { en: 'I want to find some information', hi: 'मुझे कुछ जानकारी चाहिए' }
  },
  {
    icon: ShieldAlert, tone: 'alert',
    title: { en: 'Check for fraud', hi: 'धोखा तो नहीं?' },
    hint: { en: 'SMS, WhatsApp, call, link', hi: 'SMS, व्हाट्सऐप, कॉल, लिंक' },
    say: { en: 'I got a message. Check if it is a fraud', hi: 'मुझे एक मैसेज आया है, देखो कहीं धोखा तो नहीं' }
  },
  {
    icon: BookOpen, tone: 'leaf',
    title: { en: 'Read for me', hi: 'पढ़कर सुनाएँ' },
    hint: { en: 'Pages, letters, documents', hi: 'पेज, चिट्ठी, दस्तावेज़' },
    say: { en: 'Read something out loud for me', hi: 'मुझे कुछ पढ़कर सुनाओ' }
  },
  {
    icon: Music, tone: 'plum',
    title: { en: 'Play a song', hi: 'गाना चलाएँ' },
    hint: { en: 'Songs, videos, bhajans', hi: 'गाने, वीडियो, भजन' },
    say: { en: 'Play a nice song for me', hi: 'कोई अच्छा गाना चलाओ' }
  }
]

// Full class names (so Tailwind keeps them) for each tone.
export const TONE = {
  alert: 'bg-alert-tint text-alert',
  marigold: 'bg-marigold-tint text-marigold-deep',
  leaf: 'bg-leaf-tint text-leaf-deep',
  sky: 'bg-sky-tint text-sky',
  ink: 'bg-paper-deep text-ink',
  plum: 'bg-[#F1E6F7] text-[#7A3E9D]'
}
