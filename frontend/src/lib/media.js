// Controls for the video/song player on the live screen.
// The player registers itself here; buttons, voice and the AI all send commands through it.

const ACTIONS = new Set([
  'play', 'pause', 'toggle', 'volume_up', 'volume_down', 'set_volume', 'mute', 'unmute',
  'forward', 'back', 'restart', 'faster', 'slower', 'normal_speed', 'fullscreen', 'stop'
])

class Media {
  constructor () {
    this.player = null // { command(action, value) }
  }

  get active () { return !!this.player }

  attach (player) {
    this.player = player
    return () => { if (this.player === player) this.player = null }
  }

  /** Run a command. Returns true when a player took it. */
  run (action, value) {
    if (!this.player || !ACTIONS.has(action)) return false
    this.player.command(action, value)
    return true
  }

  /** Turn the sound down while the user talks or the assistant speaks, then back up. */
  duck (on) { this.player?.duck?.(on) }
}

export const media = new Media()

// ---------- understanding spoken / typed commands (English, Hindi, Hinglish)

const has = (s, words) => words.some((w) => s.includes(w))

const LOUDER = ['louder', 'increase', 'raise', 'turn up', 'volume up', 'badha', 'badhao', 'badha do', 'tez', 'zyada', 'jyada', 'ऊँची', 'ऊंची', 'बढ़', 'बढा', 'तेज़', 'तेज', 'ज़्यादा', 'ज्यादा']
const SOFTER = ['softer', 'quieter', 'decrease', 'lower', 'reduce', 'turn down', 'volume down', 'kam', 'ghata', 'dheere', 'dheema', 'धीम', 'धीरे', 'कम', 'घटा']
const VOLUME = ['volume', 'sound', 'awaaz', 'awaz', 'aawaz', 'आवाज़', 'आवाज', 'वॉल्यूम', 'वोल्यूम']

/**
 * Turn a short sentence into a player command, or null if it isn't one.
 * Only short sentences count, so "play arijit singh song" still goes to the assistant.
 */
export function parseMediaCommand (text) {
  const s = ` ${(text || '').toLowerCase().replace(/[.,!?।]/g, ' ').replace(/\s+/g, ' ').trim()} `
  const words = s.trim().split(' ').filter(Boolean)
  if (!words.length || words.length > 7) return null

  const aboutVolume = has(s, VOLUME)
  const num = s.match(/(\d{1,3})\s*(%|percent|pratishat|प्रतिशत)?/)
  if (aboutVolume && num) return { action: 'set_volume', value: Math.min(100, +num[1]) }
  if (has(s, [' full volume', 'poori awaaz', 'puri awaz', 'पूरी आवाज़', 'पूरी आवाज', 'max volume'])) return { action: 'set_volume', value: 100 }

  if (has(s, [' unmute', 'sound on', 'awaaz chalu', 'awaz chalu', 'आवाज़ चालू', 'आवाज चालू', 'awaaz wapas', 'आवाज़ वापस'])) return { action: 'unmute' }
  if (has(s, [' mute', 'sound off', 'awaaz band', 'awaz band', 'aawaz band', 'आवाज़ बंद', 'आवाज बंद', 'चुप'])) return { action: 'mute' }

  if (aboutVolume || has(s, [' louder', ' quieter', ' softer'])) {
    if (has(s, SOFTER)) return { action: 'volume_down' }
    if (has(s, LOUDER)) return { action: 'volume_up' }
  }

  // Speed (check before forward/back, since "tez" also means fast).
  if (has(s, ['speed', 'स्पीड', 'raftaar', 'रफ़्तार'])) {
    if (has(s, ['normal', 'नॉर्मल', 'theek', 'सामान्य'])) return { action: 'normal_speed' }
    if (has(s, SOFTER) || has(s, ['slow'])) return { action: 'slower' }
    if (has(s, LOUDER) || has(s, ['fast'])) return { action: 'faster' }
  }

  if (has(s, [' forward', 'skip', 'aage', 'आगे'])) return { action: 'forward', value: /\d+/.test(s) ? +s.match(/\d+/)[0] : 10 }
  if (has(s, [' rewind', 'go back', 'peeche', 'piche', 'पीछे'])) return { action: 'back', value: /\d+/.test(s) ? +s.match(/\d+/)[0] : 10 }
  if (has(s, [' restart', 'start again', 'from the start', 'shuru se', 'phir se chala', 'शुरू से', 'फिर से चला'])) return { action: 'restart' }
  if (has(s, ['full screen', 'fullscreen', 'bada karo', 'bada kar do', 'बड़ा कर', 'पूरी स्क्रीन'])) return { action: 'fullscreen' }

  if (has(s, [' stop ', 'band karo', 'band kar do', 'बंद करो', 'बंद कर दो', 'hatao', 'हटाओ'])) return { action: 'stop' }
  if (has(s, [' pause', ' ruko', ' roko', ' rok do', ' ruk ', 'रुको', 'रोको', 'रोक दो', 'ठहरो', 'thehro'])) return { action: 'pause' }
  if (has(s, [' resume', ' continue', ' play ', 'chalao', 'chala do', 'chalu karo', 'चलाओ', 'चला दो', 'चालू करो']) && words.length <= 3) return { action: 'play' }
  return null
}

const SAID = {
  en: {
    play: 'Playing', pause: 'Paused', volume_up: 'Volume up', volume_down: 'Volume down', set_volume: (v) => `Volume ${v}`,
    mute: 'Sound off', unmute: 'Sound on', forward: (v) => `Forward ${v} seconds`, back: (v) => `Back ${v} seconds`,
    restart: 'From the start', faster: 'Faster', slower: 'Slower', normal_speed: 'Normal speed', fullscreen: 'Full screen', stop: 'Stopped', toggle: 'OK'
  },
  hi: {
    play: 'चल रहा है', pause: 'रोक दिया', volume_up: 'आवाज़ बढ़ा दी', volume_down: 'आवाज़ कम कर दी', set_volume: (v) => `आवाज़ ${v}`,
    mute: 'आवाज़ बंद', unmute: 'आवाज़ चालू', forward: (v) => `${v} सेकंड आगे`, back: (v) => `${v} सेकंड पीछे`,
    restart: 'शुरू से', faster: 'तेज़ कर दिया', slower: 'धीमा कर दिया', normal_speed: 'सामान्य रफ़्तार', fullscreen: 'पूरी स्क्रीन', stop: 'बंद कर दिया', toggle: 'ठीक है'
  }
}

/** A short confirmation for the conversation log. */
export function mediaSaid (action, value, lang) {
  const m = SAID[lang === 'hi' ? 'hi' : 'en'][action] || 'OK'
  return typeof m === 'function' ? m(value ?? 10) : m
}
