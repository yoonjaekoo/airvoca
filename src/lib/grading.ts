import type { GradingVerdict } from '../types'

const KOREAN_PARTICLES = [
  '이라는',
  '라는',
  '이란',
  '란',
  '에서',
  '에게',
  '으로',
  '로',
  '은',
  '는',
  '이',
  '가',
  '을',
  '를',
  '에',
  '의',
  '도',
  '만',
  '와',
  '과',
  '야',
  '요',
  '다',
  '임',
  '함',
]

const CHOSEONG = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ',
  'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ',
  'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
] as const

/**
 * Extract Korean initial consonants (초성) from a string.
 * Non-Hangul syllables (spaces, letters, punctuation) are kept as-is.
 */
export function getKoreanInitials(input: string): string {
  let out = ''
  for (const ch of input.trim()) {
    const code = ch.charCodeAt(0)
    if (code >= 0xac00 && code <= 0xd7a3) {
      const syllableIndex = code - 0xac00
      const choseongIndex = Math.floor(syllableIndex / 588)
      out += CHOSEONG[choseongIndex]
    } else {
      out += ch
    }
  }
  return out
}

/**
 * Normalize Korean phrase for forgiving spoken matching:
 * removes whitespace, punctuation, and trailing common particles.
 */
export function normalizeKorean(input: string): string {
  let text = input
    .trim()
    .toLowerCase()
    .replace(/[.,!?~'"`()[\]{}\-_/·:;]/g, '')
    .replace(/\s+/g, '')

  if (text.length >= 2) {
    for (const p of KOREAN_PARTICLES) {
      if (text.length > p.length && text.endsWith(p)) {
        text = text.slice(0, -p.length)
        break
      }
    }
  }
  return text
}

/** Standard Levenshtein edit distance */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  const prev = new Array<number>(b.length + 1)
  const curr = new Array<number>(b.length + 1)

  for (let j = 0; j <= b.length; j++) prev[j] = j

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost,
      )
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]
  }
  return prev[b.length]
}

/** Similarity ratio in [0, 1] using normalized Levenshtein distance */
export function similarityRatio(a: string, b: string): number {
  if (!a && !b) return 1
  if (!a || !b) return 0
  const maxLen = Math.max(a.length, b.length)
  return Math.max(0, (maxLen - levenshtein(a, b)) / maxLen)
}

export interface GradeOutcome {
  verdict: GradingVerdict
  similarity: number // 0..1
  matchedMeaning: string | null
  distance: number
}

/**
 * Grade spoken/typed Korean input against comma-separated expected meanings.
 * - exact: exact match, containment match, or similarity >= 0.85
 * - similar: similarity in [0.60, 0.85) -> prompt retry
 * - wrong: similarity < 0.60
 */
export function gradeAnswer(
  input: string,
  expectedMeanings: string[],
): GradeOutcome {
  const normalizedInput = normalizeKorean(input)
  if (!normalizedInput) {
    return { verdict: 'wrong', similarity: 0, matchedMeaning: null, distance: 99 }
  }

  let bestSimilarity = 0
  let bestDistance = Number.POSITIVE_INFINITY
  let bestMeaning: string | null = null

  for (const rawMeaning of expectedMeanings) {
    const normalizedTarget = normalizeKorean(rawMeaning)
    if (!normalizedTarget) continue

    if (
      normalizedInput === normalizedTarget ||
      normalizedInput.includes(normalizedTarget)
    ) {
      return {
        verdict: 'exact',
        similarity: 1,
        matchedMeaning: rawMeaning,
        distance: 0,
      }
    }

    const dist = levenshtein(normalizedInput, normalizedTarget)
    const sim = similarityRatio(normalizedInput, normalizedTarget)
    if (sim > bestSimilarity || (sim === bestSimilarity && dist < bestDistance)) {
      bestSimilarity = sim
      bestDistance = dist
      bestMeaning = rawMeaning
    }
  }

  if (bestSimilarity >= 0.85) {
    return {
      verdict: 'exact',
      similarity: bestSimilarity,
      matchedMeaning: bestMeaning,
      distance: bestDistance,
    }
  }

  if (bestSimilarity >= 0.6) {
    return {
      verdict: 'similar',
      similarity: bestSimilarity,
      matchedMeaning: bestMeaning,
      distance: bestDistance,
    }
  }

  return {
    verdict: 'wrong',
    similarity: bestSimilarity,
    matchedMeaning: null,
    distance: Number.isFinite(bestDistance) ? bestDistance : 99,
  }
}

/** Normalize English word/phrase for spoken matching */
export function normalizeEnglish(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[.,!?~'"`()[\]{}\-_/·:;]/g, '')
    .replace(/\s+/g, '')
}

/** Hint for English target word on 1st wrong answer (e.g. "ser...") */
export function getEnglishHint(word: string): string {
  const trimmed = word.trim()
  if (trimmed.length <= 2) return trimmed[0] ?? ''
  const visible = trimmed.length >= 7 ? 2 : 1
  return `${trimmed.slice(0, visible)}${'_'.repeat(Math.min(4, trimmed.length - visible))}`
}

/** Spoken-friendly English hint letters (e.g. "s", "s, e") */
export function getEnglishSpokenHint(word: string): string {
  const trimmed = word.trim().toLowerCase()
  const count = trimmed.length >= 7 ? 2 : 1
  return trimmed.slice(0, count).split('').join(', ')
}

/**
 * Grade spoken/typed English input against expected English word.
 */
export function gradeEnglishAnswer(
  input: string,
  expectedWord: string,
): GradeOutcome {
  const normInput = normalizeEnglish(input)
  const normTarget = normalizeEnglish(expectedWord)
  if (!normInput || !normTarget) {
    return { verdict: 'wrong', similarity: 0, matchedMeaning: null, distance: 99 }
  }

  if (normInput === normTarget || normInput.includes(normTarget)) {
    return {
      verdict: 'exact',
      similarity: 1,
      matchedMeaning: expectedWord,
      distance: 0,
    }
  }

  const distance = levenshtein(normInput, normTarget)
  const similarity = similarityRatio(normInput, normTarget)

  if (similarity >= 0.85) {
    return { verdict: 'exact', similarity, matchedMeaning: expectedWord, distance }
  }
  if (similarity >= 0.6) {
    return { verdict: 'similar', similarity, matchedMeaning: expectedWord, distance }
  }
  return { verdict: 'wrong', similarity, matchedMeaning: null, distance }
}
