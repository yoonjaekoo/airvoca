export interface VocabDeck {
  id: string
  name: string
  createdAt: number
}

export interface VocabWord {
  id: string
  deckId?: string
  day?: string
  word: string
  meanings: string[] // Korean meanings separated by comma
  createdAt: number
}

export interface WrongRecord {
  wordId: string
  word: string
  meanings: string[]
  lastRecognized: string
  wrongCount: number
  lastWrongAt: number
}

export type GradingVerdict = 'exact' | 'similar' | 'wrong'

export type BanterCategory =
  | 'fast_correct'
  | 'normal_correct'
  | 'slow_correct'
  | 'similar'
  | 'wrong_first'
  | 'wrong_second'

export interface AttemptResult {
  wordId: string
  word: string
  expectedMeanings: string[]
  recognizedText: string
  verdict: GradingVerdict
  similarity: number
  matchedMeaning: string | null
  elapsedMs: number
  banterCategory: BanterCategory
  banterText: string
  hintInitials: string | null
  willRequeue: boolean
  timestamp: number
}

export type SessionMode = 'today20' | 'all' | 'wrong'

export type QuizDirection = 'ko-to-en' | 'en-to-ko'

export interface StudySession {
  id: string
  mode: SessionMode
  startedAt: number
  finishedAt: number | null
  totalWords: number
  masteredIds: string[]
  queueIds: string[] // Remaining word IDs; failed words get randomly re-inserted
  requeueCounts: Record<string, number>
  currentTries: number // 0 = fresh attempt, 1 = already missed once on current display
  totalAttempts: number
  correctAttempts: number
  bestComboInSession: number
}

export interface SessionHistoryItem {
  id: string
  mode: SessionMode
  startedAt: number
  finishedAt: number
  totalWords: number
  totalAttempts: number
  correctAttempts: number
  accuracy: number
  bestCombo: number
}

export type AppTab = 'home' | 'test' | 'vocab' | 'settings'

export type MicStatus =
  | 'idle'
  | 'speaking_tts'
  | 'countdown'
  | 'listening'
  | 'speaking_banter'
  | 'result'
