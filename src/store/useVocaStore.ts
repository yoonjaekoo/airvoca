import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  BOOSTER_VOCA_DECK,
  BOOSTER_VOCA_DECK_ID,
  BOOSTER_VOCA_WORDS,
} from '../data/boosterVocaSuneung'
import { SEED_WORDS } from '../data/seedWords'
import type {
  AttemptResult,
  QuizDirection,
  SessionHistoryItem,
  SessionMode,
  StudySession,
  VocabDeck,
  VocabWord,
  WrongRecord,
} from '../types'

export const DEFAULT_DECK_ID = 'default-deck'

const DEFAULT_DECK: VocabDeck = {
  id: DEFAULT_DECK_ID,
  name: '기본 단어장',
  createdAt: 0,
}

interface VocaState {
  decks: VocabDeck[]
  activeDeckId: string
  words: VocabWord[]
  wrongRecords: Record<string, WrongRecord>
  recentAttempts: AttemptResult[]
  combo: number
  bestCombo: number
  autoPlayTts: boolean
  koTtsEnabled: boolean
  radioMode: boolean
  quizDirection: QuizDirection

  // Gemini API config (stored only in localStorage)
  geminiApiKey: string
  geminiModel: string

  // Study session & history
  activeSession: StudySession | null
  sessionHistory: SessionHistoryItem[]

  // Deck management
  createDeck: (name: string) => string | null
  selectDeck: (id: string) => void
  deleteDeck: (id: string) => void

  addWord: (word: string, meanings: string[]) => boolean
  updateWord: (id: string, word: string, meanings: string[]) => boolean
  addWordsBulk: (entries: { word: string; meanings: string[] }[]) => number
  deleteWord: (id: string) => void
  resetToSeed: () => void

  removeWrongRecord: (wordId: string) => void
  clearWrongRecords: () => void

  setAutoPlayTts: (enabled: boolean) => void
  setKoTtsEnabled: (enabled: boolean) => void
  setRadioMode: (enabled: boolean) => void
  setQuizDirection: (dir: QuizDirection) => void
  setGeminiApiKey: (key: string) => void
  setGeminiModel: (model: string) => void

  startSession: (mode: SessionMode, day?: string) => boolean
  recordSessionAttempt: (attempt: AttemptResult) => void
  advanceSessionQueue: (verdict: AttemptResult['verdict'], wordId: string, willRequeue: boolean) => void
  abandonSession: () => void
  clearSessionHistory: () => void
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `w-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function getWordDeckId(word: VocabWord): string {
  return word.deckId || DEFAULT_DECK_ID
}

export const useVocaStore = create<VocaState>()(
  persist(
    (set, get) => ({
      decks: [DEFAULT_DECK, BOOSTER_VOCA_DECK],
      activeDeckId: DEFAULT_DECK_ID,
      words: [
        ...SEED_WORDS.map((w) => ({ ...w, deckId: DEFAULT_DECK_ID })),
        ...BOOSTER_VOCA_WORDS,
      ],
      wrongRecords: {},
      recentAttempts: [],
      combo: 0,
      bestCombo: 0,
      autoPlayTts: true,
      koTtsEnabled: true,
      radioMode: false,
      quizDirection: 'ko-to-en',

      geminiApiKey: '',
      geminiModel: 'gemini-3.5-flash-lite',

      activeSession: null,
      sessionHistory: [],

      createDeck: (rawName) => {
        const name = rawName.trim()
        if (!name) return null
        const id = `deck-${makeId()}`
        const newDeck: VocabDeck = {
          id,
          name,
          createdAt: Date.now(),
        }
        set((state) => ({
          decks: [...state.decks, newDeck],
          activeDeckId: id,
          activeSession: null,
          combo: 0,
        }))
        return id
      },

      selectDeck: (id) => {
        const exists = get().decks.some((d) => d.id === id)
        if (!exists || get().activeDeckId === id) return
        set({
          activeDeckId: id,
          activeSession: null,
          combo: 0,
        })
      },

      deleteDeck: (id) => {
        const { decks, words, wrongRecords, activeDeckId } = get()
        if (decks.length <= 1 || id === BOOSTER_VOCA_DECK_ID) return

        const remainingDecks = decks.filter((d) => d.id !== id)
        const removedWordIds = new Set(
          words.filter((w) => getWordDeckId(w) === id).map((w) => w.id),
        )
        const nextWrong = { ...wrongRecords }
        for (const wid of removedWordIds) {
          delete nextWrong[wid]
        }

        const nextActiveDeckId =
          activeDeckId === id ? remainingDecks[0].id : activeDeckId

        set({
          decks: remainingDecks,
          activeDeckId: nextActiveDeckId,
          words: words.filter((w) => getWordDeckId(w) !== id),
          wrongRecords: nextWrong,
          activeSession: null,
          combo: 0,
        })
      },

      addWord: (rawWord, rawMeanings) => {
        const word = rawWord.trim()
        const meanings = rawMeanings.map((m) => m.trim()).filter(Boolean)
        if (!word || meanings.length === 0) return false

        const activeDeckId = get().activeDeckId
        const exists = get().words.some(
          (item) =>
            getWordDeckId(item) === activeDeckId &&
            item.word.toLowerCase() === word.toLowerCase(),
        )
        if (exists) return false

        const newItem: VocabWord = {
          id: makeId(),
          deckId: activeDeckId,
          word,
          meanings,
          createdAt: Date.now(),
        }
        set((state) => ({ words: [newItem, ...state.words] }))
        return true
      },

      updateWord: (id, rawWord, rawMeanings) => {
        const word = rawWord.trim()
        const meanings = rawMeanings.map((m) => m.trim()).filter(Boolean)
        if (!word || meanings.length === 0) return false

        const target = get().words.find((w) => w.id === id)
        if (!target) return false
        const targetDeck = getWordDeckId(target)

        const dup = get().words.some(
          (item) =>
            item.id !== id &&
            getWordDeckId(item) === targetDeck &&
            item.word.toLowerCase() === word.toLowerCase(),
        )
        if (dup) return false

        set((state) => {
          const nextWrong = { ...state.wrongRecords }
          if (nextWrong[id]) {
            nextWrong[id] = { ...nextWrong[id], word, meanings }
          }
          return {
            words: state.words.map((w) =>
              w.id === id ? { ...w, word, meanings } : w,
            ),
            wrongRecords: nextWrong,
          }
        })
        return true
      },

      addWordsBulk: (entries) => {
        const activeDeckId = get().activeDeckId
        const existingLower = new Set(
          get()
            .words.filter((w) => getWordDeckId(w) === activeDeckId)
            .map((w) => w.word.toLowerCase()),
        )
        const toAdd: VocabWord[] = []
        const now = Date.now()

        for (let i = 0; i < entries.length; i++) {
          const word = entries[i].word.trim()
          const meanings = entries[i].meanings.map((m) => m.trim()).filter(Boolean)
          if (!word || meanings.length === 0) continue
          const lower = word.toLowerCase()
          if (existingLower.has(lower)) continue
          existingLower.add(lower)
          toAdd.push({
            id: makeId(),
            deckId: activeDeckId,
            word,
            meanings,
            createdAt: now - i,
          })
        }

        if (toAdd.length > 0) {
          set((state) => ({ words: [...toAdd, ...state.words] }))
        }
        return toAdd.length
      },

      deleteWord: (id) => {
        set((state) => {
          const nextWrong = { ...state.wrongRecords }
          delete nextWrong[id]
          const nextSession = state.activeSession
            ? {
                ...state.activeSession,
                queueIds: state.activeSession.queueIds.filter((qid) => qid !== id),
                masteredIds: state.activeSession.masteredIds.filter((mid) => mid !== id),
              }
            : null
          return {
            words: state.words.filter((w) => w.id !== id),
            wrongRecords: nextWrong,
            activeSession: nextSession && nextSession.queueIds.length > 0 ? nextSession : null,
          }
        })
      },

      resetToSeed: () => {
        const activeDeckId = get().activeDeckId
        set((state) => {
          const otherWords = state.words.filter((w) => getWordDeckId(w) !== activeDeckId)
          const seeded =
            activeDeckId === BOOSTER_VOCA_DECK_ID
              ? BOOSTER_VOCA_WORDS
              : SEED_WORDS.map((w) => ({
                  ...w,
                  id: `${activeDeckId}-${w.id}`,
                  deckId: activeDeckId,
                }))
          const nextWrong = { ...state.wrongRecords }
          for (const w of state.words) {
            if (getWordDeckId(w) === activeDeckId) delete nextWrong[w.id]
          }
          return {
            words: [...seeded, ...otherWords],
            wrongRecords: nextWrong,
            combo: 0,
            activeSession: null,
          }
        })
      },

      removeWrongRecord: (wordId) => {
        set((state) => {
          const nextWrong = { ...state.wrongRecords }
          delete nextWrong[wordId]
          return { wrongRecords: nextWrong }
        })
      },

      clearWrongRecords: () => set({ wrongRecords: {} }),

      setAutoPlayTts: (enabled) => set({ autoPlayTts: enabled }),

      setKoTtsEnabled: (enabled) => set({ koTtsEnabled: enabled }),

      setRadioMode: (enabled) => set({ radioMode: enabled }),

      setQuizDirection: (dir) => set({ quizDirection: dir }),

      setGeminiApiKey: (key) => set({ geminiApiKey: key.trim() }),

      setGeminiModel: (model) =>
        set({ geminiModel: model.trim() || 'gemini-3.5-flash-lite' }),

      startSession: (mode, day) => {
        const { words, wrongRecords, activeDeckId } = get()
        const baseDeckWords = words.filter((w) => getWordDeckId(w) === activeDeckId)
        const deckWords =
          day && day !== 'ALL'
            ? baseDeckWords.filter((w) => w.day === day)
            : baseDeckWords
        let pool: VocabWord[] = []

        if (mode === 'wrong') {
          const wrongIds = new Set(Object.keys(wrongRecords))
          pool = deckWords.filter((w) => wrongIds.has(w.id))
        } else if (mode === 'today20') {
          pool = shuffle(deckWords).slice(0, 20)
        } else {
          pool = shuffle(deckWords)
        }

        if (pool.length === 0) return false

        const session: StudySession = {
          id: makeId(),
          mode,
          startedAt: Date.now(),
          finishedAt: null,
          totalWords: pool.length,
          masteredIds: [],
          queueIds: shuffle(pool.map((w) => w.id)),
          requeueCounts: {},
          currentTries: 0,
          totalAttempts: 0,
          correctAttempts: 0,
          bestComboInSession: 0,
        }

        set({ activeSession: session, combo: 0 })
        return true
      },

      recordSessionAttempt: (attempt) => {
        set((state) => {
          const isExact = attempt.verdict === 'exact'
          const nextCombo = isExact
            ? state.combo + 1
            : attempt.verdict === 'similar'
              ? state.combo
              : 0
          const nextBest = Math.max(state.bestCombo, nextCombo)
          const nextWrong = { ...state.wrongRecords }

          if (attempt.verdict === 'exact') {
            delete nextWrong[attempt.wordId]
          } else if (attempt.willRequeue) {
            const prev = nextWrong[attempt.wordId]
            nextWrong[attempt.wordId] = {
              wordId: attempt.wordId,
              word: attempt.word,
              meanings: attempt.expectedMeanings,
              lastRecognized: attempt.recognizedText || '(응답 없음)',
              wrongCount: (prev?.wrongCount ?? 0) + 1,
              lastWrongAt: attempt.timestamp,
            }
          }

          let nextSession = state.activeSession
          if (nextSession) {
            const nextTries =
              attempt.verdict === 'wrong' && !attempt.willRequeue
                ? nextSession.currentTries + 1
                : nextSession.currentTries
            nextSession = {
              ...nextSession,
              totalAttempts: nextSession.totalAttempts + 1,
              correctAttempts: nextSession.correctAttempts + (isExact ? 1 : 0),
              currentTries: nextTries,
              bestComboInSession: Math.max(nextSession.bestComboInSession, nextCombo),
            }
          }

          return {
            combo: nextCombo,
            bestCombo: nextBest,
            wrongRecords: nextWrong,
            activeSession: nextSession,
            recentAttempts: [attempt, ...state.recentAttempts].slice(0, 40),
          }
        })
      },

      advanceSessionQueue: (verdict, wordId, willRequeue) => {
        set((state) => {
          const session = state.activeSession
          if (!session) return {}

          if (verdict === 'similar' || (verdict === 'wrong' && !willRequeue)) {
            return {}
          }

          const remaining = session.queueIds.slice(1)

          if (verdict === 'exact') {
            const masteredIds = session.masteredIds.includes(wordId)
              ? session.masteredIds
              : [...session.masteredIds, wordId]

            if (remaining.length === 0) {
              const finishedAt = Date.now()
              const completed: StudySession = {
                ...session,
                queueIds: [],
                masteredIds,
                currentTries: 0,
                finishedAt,
              }
              const accuracy =
                completed.totalAttempts > 0
                  ? Math.round((completed.correctAttempts / completed.totalAttempts) * 100)
                  : 100
              const historyItem: SessionHistoryItem = {
                id: completed.id,
                mode: completed.mode,
                startedAt: completed.startedAt,
                finishedAt,
                totalWords: completed.totalWords,
                totalAttempts: completed.totalAttempts,
                correctAttempts: completed.correctAttempts,
                accuracy,
                bestCombo: completed.bestComboInSession,
              }
              return {
                activeSession: completed,
                sessionHistory: [historyItem, ...state.sessionHistory].slice(0, 20),
              }
            }

            return {
              activeSession: {
                ...session,
                queueIds: remaining,
                masteredIds,
                currentTries: 0,
              },
            }
          }

          const nextQueue = [...remaining]
          if (nextQueue.length === 0) {
            nextQueue.push(wordId)
          } else {
            const minIdx = 1
            const maxIdx = nextQueue.length
            const insertIdx =
              maxIdx <= minIdx
                ? maxIdx
                : minIdx + Math.floor(Math.random() * (maxIdx - minIdx + 1))
            nextQueue.splice(insertIdx, 0, wordId)
          }

          const nextRequeueCounts = {
            ...session.requeueCounts,
            [wordId]: (session.requeueCounts[wordId] ?? 0) + 1,
          }

          return {
            activeSession: {
              ...session,
              queueIds: nextQueue,
              requeueCounts: nextRequeueCounts,
              currentTries: 0,
            },
          }
        })
      },

      abandonSession: () => set({ activeSession: null, combo: 0 }),

      clearSessionHistory: () => set({ sessionHistory: [] }),
    }),
    {
      name: 'airvoca-storage-v2',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<VocaState>
        const baseDecks =
          Array.isArray(persisted.decks) && persisted.decks.length > 0
            ? persisted.decks
            : [DEFAULT_DECK]
        const decks = baseDecks.some((d) => d.id === BOOSTER_VOCA_DECK_ID)
          ? baseDecks
          : [...baseDecks, BOOSTER_VOCA_DECK]
        const activeDeckId =
          persisted.activeDeckId && decks.some((d) => d.id === persisted.activeDeckId)
            ? persisted.activeDeckId
            : decks[0].id
        const baseWords = Array.isArray(persisted.words)
          ? persisted.words.map((w) => ({
              ...w,
              deckId: w.deckId || DEFAULT_DECK_ID,
            }))
          : currentState.words
        const hasBoosterWords = baseWords.some(
          (w) => getWordDeckId(w) === BOOSTER_VOCA_DECK_ID,
        )
        const words = hasBoosterWords
          ? baseWords
          : [...baseWords, ...BOOSTER_VOCA_WORDS]

        return {
          ...currentState,
          ...persisted,
          decks,
          activeDeckId,
          words,
        }
      },
    },
  ),
)
