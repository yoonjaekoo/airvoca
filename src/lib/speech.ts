export interface SpeechRecognitionResultEventLike {
  resultIndex: number
  results: ArrayLike<{
    isFinal: boolean
    0: { transcript: string; confidence: number }
  }>
}

export interface SpeechRecognitionErrorEventLike {
  error: string
  message?: string
}

export interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onstart: (() => void) | null
  onend: (() => void) | null
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

const JAMO_NAMES: Record<string, string> = {
  ㄱ: '기역',
  ㄲ: '쌍기역',
  ㄴ: '니은',
  ㄷ: '디귿',
  ㄸ: '쌍디귿',
  ㄹ: '리을',
  ㅁ: '미음',
  ㅂ: '비읍',
  ㅃ: '쌍비읍',
  ㅅ: '시옷',
  ㅆ: '쌍시옷',
  ㅇ: '이응',
  ㅈ: '지읒',
  ㅉ: '쌍지읒',
  ㅊ: '치읓',
  ㅋ: '키읔',
  ㅌ: '티읕',
  ㅍ: '피읖',
  ㅎ: '히읗',
}

export interface SpeechSegment {
  text: string
  lang: 'en-US' | 'ko-KR'
  rate?: number
  pauseAfterMs?: number
}

let speechRunId = 0

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function cancelSpeech(): void {
  speechRunId += 1
  if (!isSpeechSynthesisSupported()) return
  window.speechSynthesis.cancel()
}

/**
 * Convert bare Korean initial consonants (초성) to readable letter names
 * separated by commas so TTS pronounces each one slowly and clearly.
 */
export function expandInitialsForSpeech(initials: string): string {
  const parts: string[] = []
  for (const ch of initials.trim()) {
    if (ch in JAMO_NAMES) {
      parts.push(JAMO_NAMES[ch])
    } else if (ch === ' ') {
      parts.push(' ')
    }
  }
  return parts
    .join(', ')
    .replace(/\s*,\s*,\s*/g, ', ')
    .replace(/,\s+,\s*/g, ', ')
    .trim()
}

let selectedKoVoiceName = ''
let selectedEnVoiceName = ''

export function setPreferredVoiceNames(koName?: string, enName?: string): void {
  if (koName !== undefined) selectedKoVoiceName = koName
  if (enName !== undefined) selectedEnVoiceName = enName
}

export function getVoicesReady(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (!isSpeechSynthesisSupported()) {
      resolve([])
      return
    }
    const existing = window.speechSynthesis.getVoices()
    const hasOnline = existing.some((v) => v.name.toLowerCase().includes('online'))
    if (existing.length > 0 && hasOnline) {
      resolve(existing)
      return
    }
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged)
      resolve(window.speechSynthesis.getVoices())
    }
    const onVoicesChanged = () => {
      const list = window.speechSynthesis.getVoices()
      if (list.some((v) => v.name.toLowerCase().includes('online')) || list.length > 0) {
        finish()
      }
    }
    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged)
    window.setTimeout(finish, 1500)
  })
}

export function isKoreanVoice(v: SpeechSynthesisVoice): boolean {
  const lang = v.lang.toLowerCase()
  const name = v.name.toLowerCase()
  return (
    lang === 'ko-kr' ||
    lang.startsWith('ko') ||
    name.includes('korean') ||
    name.includes('한국어')
  )
}

export function isEnglishVoice(v: SpeechSynthesisVoice): boolean {
  const lang = v.lang.toLowerCase()
  const name = v.name.toLowerCase()
  return (
    lang === 'en-us' ||
    lang.startsWith('en') ||
    name.includes('english')
  )
}

/**
 * Prefer Microsoft Edge Online (Natural) voices first, then other Microsoft voices,
 * then any voice matching the requested language.
 */
export function pickEdgeVoice(
  voices: SpeechSynthesisVoice[],
  langPrefix: 'en-US' | 'ko-KR',
): SpeechSynthesisVoice | null {
  if (!voices.length) return null

  const isKo = langPrefix === 'ko-KR'
  const preferredExactName = isKo ? selectedKoVoiceName : selectedEnVoiceName
  if (preferredExactName) {
    const manual = voices.find((v) => v.name === preferredExactName)
    if (manual) return manual
  }

  const preferredNames = isKo
    ? ['sunhi', '선희', 'injoon', '인준', 'hyunsu', '현수', 'bongjin', 'gookmin', 'jimin', 'seohyeon', 'yujin']
    : ['aria', 'jenny', 'guy', 'andrew', 'emma', 'ava', 'brian']

  const langVoices = voices.filter(isKo ? isKoreanVoice : isEnglishVoice)
  if (!langVoices.length) return null

  // 1. Edge Online (Natural) voices matching preferred names
  for (const name of preferredNames) {
    const natural = langVoices.find((v) => {
      const n = v.name.toLowerCase()
      return n.includes('online') && n.includes('natural') && n.includes(name)
    })
    if (natural) return natural
  }

  // 2. Any Edge Online (Natural) voice for this language
  const anyNatural = langVoices.find((v) => {
    const n = v.name.toLowerCase()
    return (n.includes('online') && n.includes('natural')) || n.includes('natural')
  })
  if (anyNatural) return anyNatural

  // 3. Any Microsoft voice (even offline SAPI like Heami/David)
  const anyMs = langVoices.find((v) => v.name.toLowerCase().includes('microsoft'))
  if (anyMs) return anyMs

  // 4. Exact locale match fallback
  return (
    langVoices.find((v) => v.lang.toLowerCase() === langPrefix.toLowerCase()) ??
    langVoices[0]
  )
}

function speakSingleUtterance(
  text: string,
  lang: 'en-US' | 'ko-KR',
  rate: number,
  voices: SpeechSynthesisVoice[],
  runId: number,
): Promise<void> {
  return new Promise((resolve) => {
    if (
      !isSpeechSynthesisSupported() ||
      !text.trim() ||
      speechRunId !== runId
    ) {
      resolve()
      return
    }
    try {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = lang
      utterance.rate = rate
      utterance.pitch = 1
      const voice = pickEdgeVoice(voices, lang)
      if (voice) utterance.voice = voice

      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        resolve()
      }

      utterance.onend = done
      utterance.onerror = done
      const perCharMs = rate < 0.8 ? 360 : 220
      const timeoutMs = Math.max(1800, text.length * perCharMs)
      window.setTimeout(done, timeoutMs)

      window.speechSynthesis.speak(utterance)
    } catch {
      resolve()
    }
  })
}

export async function speakText(
  text: string,
  lang: 'en-US' | 'ko-KR',
  rate = 0.96,
): Promise<void> {
  if (!isSpeechSynthesisSupported() || !text.trim()) return
  const runId = ++speechRunId
  window.speechSynthesis.cancel()
  const voices = await getVoicesReady()
  if (speechRunId !== runId) return
  await speakSingleUtterance(text, lang, rate, voices, runId)
}

export async function speakSegments(segments: SpeechSegment[]): Promise<void> {
  if (!isSpeechSynthesisSupported() || segments.length === 0) return
  const runId = ++speechRunId
  window.speechSynthesis.cancel()
  const voices = await getVoicesReady()
  if (speechRunId !== runId) return

  for (const seg of segments) {
    if (speechRunId !== runId) return
    if (!seg.text.trim()) continue
    await speakSingleUtterance(seg.text, seg.lang, seg.rate ?? 1.0, voices, runId)
    if (seg.pauseAfterMs && seg.pauseAfterMs > 0 && speechRunId === runId) {
      await new Promise((r) => window.setTimeout(r, seg.pauseAfterMs))
    }
  }
}
