import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Check,
  HelpCircle,
  MessageSquare,
  Mic,
  MicOff,
  Play,
  Radio,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import {
  playCorrectSound,
  playCountdownBeep,
  playMicStartBeep,
  playSessionCompleteSound,
  playWrongSound,
} from '../lib/audio'
import { buildBanter } from '../lib/banter'
import {
  getEnglishHint,
  getEnglishSpokenHint,
  getKoreanInitials,
  gradeAnswer,
  gradeEnglishAnswer,
} from '../lib/grading'
import {
  isLocalSttReady,
  recordAudioForWhisper,
  transcribeWithLocalStt,
} from '../lib/localStt'
import {
  cancelSpeech,
  expandInitialsForSpeech,
  getSpeechRecognitionCtor,
  isSpeechRecognitionSupported,
  speakSegments,
  speakText,
  type SpeechRecognitionLike,
} from '../lib/speech'
import { useGooseStore } from '../store/useGooseStore'
import { useVocaStore } from '../store/useVocaStore'
import type { AttemptResult, MicStatus, SessionMode, VocabWord } from '../types'
import { MicWaveform } from './MicWaveform'

interface OralTestViewProps {
  onGoToVocab: () => void
  isActive: boolean
}

const MODE_LABEL: Record<SessionMode, string> = {
  today20: '오늘의 20단어',
  all: '전체 단어장',
  wrong: '오답만',
}

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(2)}s`
}

export function OralTestView({ onGoToVocab, isActive }: OralTestViewProps) {
  const decks = useVocaStore((s) => s.decks)
  const activeDeckId = useVocaStore((s) => s.activeDeckId)
  const selectDeck = useVocaStore((s) => s.selectDeck)
  const words = useVocaStore((s) => s.words)
  const wrongRecords = useVocaStore((s) => s.wrongRecords)
  const combo = useVocaStore((s) => s.combo)
  const bestCombo = useVocaStore((s) => s.bestCombo)
  const autoPlayTts = useVocaStore((s) => s.autoPlayTts)
  const koTtsEnabled = useVocaStore((s) => s.koTtsEnabled)
  const radioMode = useVocaStore((s) => s.radioMode)
  const quizDirection = useVocaStore((s) => s.quizDirection)
  const activeSession = useVocaStore((s) => s.activeSession)

  const setAutoPlayTts = useVocaStore((s) => s.setAutoPlayTts)
  const setKoTtsEnabled = useVocaStore((s) => s.setKoTtsEnabled)
  const setRadioMode = useVocaStore((s) => s.setRadioMode)
  const setQuizDirection = useVocaStore((s) => s.setQuizDirection)
  const startSession = useVocaStore((s) => s.startSession)
  const recordSessionAttempt = useVocaStore((s) => s.recordSessionAttempt)
  const advanceSessionQueue = useVocaStore((s) => s.advanceSessionQueue)
  const abandonSession = useVocaStore((s) => s.abandonSession)
  const gooseReact = useGooseStore((s) => s.react)
  const gooseSetPose = useGooseStore((s) => s.setPose)

  const srSupported = useMemo(() => isSpeechRecognitionSupported(), [])
  const activeDeck = useMemo(
    () => decks.find((d) => d.id === activeDeckId) ?? decks[0],
    [decks, activeDeckId],
  )
  const deckWords = useMemo(
    () => words.filter((w) => (w.deckId || 'default-deck') === activeDeckId),
    [words, activeDeckId],
  )
  const wrongCount = useMemo(
    () => deckWords.filter((w) => Boolean(wrongRecords[w.id])).length,
    [deckWords, wrongRecords],
  )

  const wordMap = useMemo(() => {
    const map = new Map<string, VocabWord>()
    for (const w of words) map.set(w.id, w)
    return map
  }, [words])

  const currentWordId =
    activeSession && !activeSession.finishedAt
      ? activeSession.queueIds[0] ?? null
      : null
  const currentWord = currentWordId ? wordMap.get(currentWordId) ?? null : null

  const [micStatus, setMicStatus] = useState<MicStatus>('idle')
  const [countdown, setCountdown] = useState(3)
  const [liveTranscript, setLiveTranscript] = useState('')
  const [textInput, setTextInput] = useState('')
  const [lastResult, setLastResult] = useState<AttemptResult | null>(null)
  const [cachedResult, setCachedResult] = useState<AttemptResult | null>(null)
  const [micError, setMicError] = useState<string | null>(null)
  const [radioActive, setRadioActive] = useState(false)
  const [cardKey, setCardKey] = useState(0)

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const timerRef = useRef<number | null>(null)
  const countdownIntervalRef = useRef<number | null>(null)
  const attemptStartRef = useRef<number>(0)
  const transcriptRef = useRef('')
  const gradedRef = useRef(false)
  const runTokenRef = useRef(0)

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }
  }, [])

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null
        recognitionRef.current.onend = null
        recognitionRef.current.onerror = null
        recognitionRef.current.abort()
      } catch {
        // ignore abort errors
      }
      recognitionRef.current = null
    }
  }, [])

  const cancelAllAsync = useCallback(() => {
    runTokenRef.current += 1
    clearTimers()
    stopRecognition()
    cancelSpeech()
  }, [clearTimers, stopRecognition])

  useEffect(() => {
    if (!isActive) {
      cancelAllAsync()
      setMicStatus(lastResult ? 'result' : 'idle')
      setRadioActive(false)
    }
  }, [isActive, cancelAllAsync, lastResult])

  useEffect(() => {
    return () => {
      cancelAllAsync()
    }
  }, [cancelAllAsync])

  const finalizeGrade = useCallback(
    async (rawInput: string, wordObj: VocabWord, fromRadio: boolean, token: number) => {
      if (gradedRef.current) return
      gradedRef.current = true
      stopRecognition()
      clearTimers()

      const session = useVocaStore.getState().activeSession
      const currentTries = session?.currentTries ?? 0

      const isKoToEn = quizDirection === 'ko-to-en'
      const elapsedMs = Math.max(0, Date.now() - attemptStartRef.current)
      const outcome = isKoToEn
        ? gradeEnglishAnswer(rawInput, wordObj.word)
        : gradeAnswer(rawInput, wordObj.meanings)
      const primaryMeaning = wordObj.meanings[0] ?? ''
      const hintValue = isKoToEn
        ? getEnglishHint(wordObj.word)
        : getKoreanInitials(primaryMeaning)
      const answerText = isKoToEn
        ? wordObj.word
        : wordObj.meanings.slice(0, 2).join(', ')

      const { category, text: banterText } = buildBanter({
        verdict: outcome.verdict,
        elapsedMs,
        currentTries,
        initials: hintValue,
        answerText,
        hintLabel: isKoToEn ? '첫 글자' : '초성',
      })

      const willRequeue = outcome.verdict === 'wrong' && currentTries >= 1
      const hintInitials =
        outcome.verdict === 'wrong' && currentTries === 0 ? hintValue : null

      const result: AttemptResult = {
        wordId: wordObj.id,
        word: wordObj.word,
        expectedMeanings: wordObj.meanings,
        recognizedText: rawInput.trim(),
        verdict: outcome.verdict,
        similarity: outcome.similarity,
        matchedMeaning: outcome.matchedMeaning,
        elapsedMs,
        banterCategory: category,
        banterText,
        hintInitials,
        willRequeue,
        timestamp: Date.now(),
      }

      setLastResult(result)
      setCachedResult(result)
      recordSessionAttempt(result)

      if (outcome.verdict === 'exact') {
        const nextCombo = useVocaStore.getState().combo
        const remaining = useVocaStore.getState().activeSession?.queueIds.length ?? 0
        if (remaining <= 1) {
          playSessionCompleteSound()
          gooseReact({
            pose: 'happy',
            bubble: '완벽해! 이번 세션 전부 통과했어!',
            speak: true,
            speakDurationSec: 2.8,
            resetAfterMs: 5000,
          })
        } else {
          playCorrectSound(nextCombo)
          gooseReact({
            pose: 'happy',
            bubble: banterText,
            speak: true,
            speakDurationSec: 2.4,
            resetAfterMs: 3400,
          })
        }
      } else {
        playWrongSound()
        gooseReact({
          pose: outcome.verdict === 'similar' ? 'curious' : 'annoyed',
          bubble: banterText,
          speak: true,
          speakDurationSec: 2.6,
          resetAfterMs: 4200,
        })
      }

      const feedbackShownAt = Date.now()

      if (koTtsEnabled) {
        setMicStatus('speaking_banter')
        if (hintInitials) {
          if (isKoToEn) {
            const spokenHint = getEnglishSpokenHint(wordObj.word)
            await speakSegments([
              { text: '아니아니 그게 아니지. 첫 글자는', lang: 'ko-KR', rate: 1.02, pauseAfterMs: 180 },
              { text: spokenHint, lang: 'en-US', rate: 0.72, pauseAfterMs: 180 },
              { text: '야. 다시 해봐!', lang: 'ko-KR', rate: 1.0 },
            ])
          } else {
            const spokenInitials = expandInitialsForSpeech(hintInitials)
            await speakSegments([
              { text: '아니아니 그게 아니지. 초성은', lang: 'ko-KR', rate: 1.02, pauseAfterMs: 180 },
              { text: spokenInitials || hintInitials, lang: 'ko-KR', rate: 0.72, pauseAfterMs: 180 },
              { text: '야. 다시 해봐!', lang: 'ko-KR', rate: 1.0 },
            ])
          }
        } else if (willRequeue && isKoToEn) {
          await speakSegments([
            { text: '아쉽다, 정답은', lang: 'ko-KR', rate: 1.02, pauseAfterMs: 120 },
            { text: wordObj.word, lang: 'en-US', rate: 0.88, pauseAfterMs: 120 },
            { text: '이야. 이따 다시 물어본다?', lang: 'ko-KR', rate: 1.02 },
          ])
        } else {
          await speakText(banterText, 'ko-KR', 1.04)
        }
        if (runTokenRef.current !== token) return
      } else if (willRequeue && isKoToEn) {
        setMicStatus('speaking_banter')
        await speakText(wordObj.word, 'en-US', 0.88)
        if (runTokenRef.current !== token) return
      }

      setMicStatus('result')

      if (fromRadio) {
        const shownMs = Date.now() - feedbackShownAt
        const waitMs = Math.max(450, 1500 - shownMs)
        timerRef.current = window.setTimeout(() => {
          if (runTokenRef.current !== token) return
          advanceSessionQueue(result.verdict, result.wordId, result.willRequeue)
          setLastResult(null)
          setLiveTranscript('')
          setTextInput('')
          setMicError(null)
          setCardKey((k) => k + 1)
        }, waitMs)
      }
    },
    [advanceSessionQueue, clearTimers, gooseReact, koTtsEnabled, quizDirection, recordSessionAttempt, stopRecognition],
  )

  const startListening = useCallback(
    (wordObj: VocabWord, fromRadio: boolean, token: number) => {
      if (isLocalSttReady()) {
        stopRecognition()
        gradedRef.current = false
        transcriptRef.current = ''
        setLiveTranscript('')
        setLastResult(null)
        setMicError(null)
        attemptStartRef.current = Date.now()
        setMicStatus('listening')
        gooseReact({ pose: 'curious', bubble: 'Whisper로 듣는 중...', speak: false })
        playMicStartBeep()

        const lang: 'en' | 'ko' = quizDirection === 'ko-to-en' ? 'en' : 'ko'
        void (async () => {
          try {
            const recorder = await recordAudioForWhisper(3500)
            await new Promise((r) => window.setTimeout(r, 3500))
            if (runTokenRef.current !== token) {
              recorder.cancel()
              return
            }
            const audio = await recorder.stop()
            if (runTokenRef.current !== token) return
            setLiveTranscript('음성 분석 중...')
            const text = await transcribeWithLocalStt(audio, lang)
            if (runTokenRef.current !== token) return
            const cleaned = text.trim()
            transcriptRef.current = cleaned
            setLiveTranscript(cleaned)
            if (cleaned) {
              void finalizeGrade(cleaned, wordObj, fromRadio, token)
            } else if (fromRadio) {
              void finalizeGrade('', wordObj, true, token)
            } else {
              setMicError('음성이 감지되지 않았습니다. 다시 눌러 말해 주세요.')
              setMicStatus('idle')
            }
          } catch {
            if (runTokenRef.current !== token) return
            setMicError('로컬 Whisper 음성 인식 중 오류가 발생했습니다.')
            setMicStatus('idle')
            if (fromRadio) setRadioActive(false)
          }
        })()
        return
      }

      if (!srSupported) {
        setMicError('이 브라우저는 음성 인식을 지원하지 않습니다. 아래 입력창을 사용해 주세요.')
        setMicStatus('idle')
        if (fromRadio) setRadioActive(false)
        return
      }

      const Ctor = getSpeechRecognitionCtor()
      if (!Ctor) return

      stopRecognition()
      gradedRef.current = false
      transcriptRef.current = ''
      setLiveTranscript('')
      setLastResult(null)
      setMicError(null)
      attemptStartRef.current = Date.now()
      setMicStatus('listening')
      gooseReact({ pose: 'curious', bubble: '듣고 있어...', speak: false })
      playMicStartBeep()

      const recognition = new Ctor()
      recognition.lang = quizDirection === 'ko-to-en' ? 'en-US' : 'ko-KR'
      recognition.continuous = false
      recognition.interimResults = true
      recognition.maxAlternatives = 3

      recognition.onresult = (event) => {
        if (runTokenRef.current !== token) return
        let interim = ''
        let finalText = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalText += chunk
          } else {
            interim += chunk
          }
        }
        const combined = (finalText || interim).trim()
        transcriptRef.current = combined
        setLiveTranscript(combined)

        if (finalText.trim()) {
          void finalizeGrade(finalText.trim(), wordObj, fromRadio, token)
        }
      }

      recognition.onerror = (event) => {
        if (runTokenRef.current !== token) return
        if (event.error === 'aborted') return
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicError('마이크 권한이 차단되었습니다. 브라우저 설정에서 허용해 주세요.')
          setMicStatus('idle')
          setRadioActive(false)
          return
        }
        if (event.error === 'no-speech') {
          if (fromRadio) {
            void finalizeGrade('', wordObj, true, token)
          } else {
            setMicError('음성이 감지되지 않았습니다. 다시 눌러 말해 주세요.')
            setMicStatus('idle')
          }
          return
        }
        setMicError('음성 인식 중 오류가 발생했습니다. 다시 시도해 주세요.')
        setMicStatus('idle')
        if (fromRadio) setRadioActive(false)
      }

      recognition.onend = () => {
        if (runTokenRef.current !== token) return
        recognitionRef.current = null
        if (!gradedRef.current) {
          if (transcriptRef.current.trim()) {
            void finalizeGrade(transcriptRef.current, wordObj, fromRadio, token)
          } else if (fromRadio) {
            void finalizeGrade('', wordObj, true, token)
          } else {
            setMicStatus('idle')
          }
        }
      }

      recognitionRef.current = recognition
      try {
        recognition.start()
      } catch {
        setMicError('마이크를 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.')
        setMicStatus('idle')
        if (fromRadio) setRadioActive(false)
      }
    },
    [finalizeGrade, gooseReact, quizDirection, srSupported, stopRecognition],
  )

  const playWordTts = useCallback(async () => {
    if (!currentWord) return
    const token = ++runTokenRef.current
    clearTimers()
    stopRecognition()
    setMicStatus('speaking_tts')
    gooseReact({ pose: 'talk', speak: true, speakDurationSec: 1.5 })
    if (quizDirection === 'ko-to-en') {
      if (koTtsEnabled) {
        await speakText(currentWord.meanings.join(', '), 'ko-KR', 0.98)
      }
    } else {
      await speakText(currentWord.word, 'en-US', 0.92)
    }
    if (runTokenRef.current === token) {
      setMicStatus((prev) => (prev === 'speaking_tts' ? 'idle' : prev))
      gooseSetPose('neutral')
    }
  }, [clearTimers, currentWord, gooseReact, gooseSetPose, koTtsEnabled, quizDirection, stopRecognition])

  const startRadioCycle = useCallback(
    async (wordObj: VocabWord) => {
      cancelAllAsync()
      const token = runTokenRef.current
      setMicError(null)
      setLastResult(null)
      setLiveTranscript('')
      setTextInput('')
      gradedRef.current = false
      setMicStatus('speaking_tts')

      if (quizDirection === 'ko-to-en') {
        if (koTtsEnabled) {
          await speakText(wordObj.meanings.join(', '), 'ko-KR', 0.98)
        }
      } else {
        await speakText(wordObj.word, 'en-US', 0.92)
      }
      if (runTokenRef.current !== token) return

      setMicStatus('countdown')
      setCountdown(3)
      gooseReact({ pose: 'alert', bubble: '3초 뒤에 말해봐!', speak: false })
      playCountdownBeep(false)

      let left = 3
      countdownIntervalRef.current = window.setInterval(() => {
        if (runTokenRef.current !== token) {
          clearTimers()
          return
        }
        left -= 1
        if (left > 0) {
          setCountdown(left)
          playCountdownBeep(false)
        } else {
          clearTimers()
          setCountdown(0)
          playCountdownBeep(true)
          timerRef.current = window.setTimeout(() => {
            if (runTokenRef.current !== token) return
            startListening(wordObj, true, token)
          }, 120)
        }
      }, 1000)
    },
    [cancelAllAsync, clearTimers, gooseReact, koTtsEnabled, quizDirection, startListening],
  )

  // Trigger auto-TTS or Radio cycle when active word changes
  useEffect(() => {
    if (!isActive || !currentWord || !activeSession || activeSession.finishedAt) return
    attemptStartRef.current = Date.now()

    if (radioMode && radioActive) {
      void startRadioCycle(currentWord)
      return
    }

    if (autoPlayTts && (quizDirection === 'en-to-ko' || koTtsEnabled)) {
      const token = ++runTokenRef.current
      setMicStatus('speaking_tts')
      const promptTask =
        quizDirection === 'ko-to-en'
          ? speakText(currentWord.meanings.join(', '), 'ko-KR', 0.98)
          : speakText(currentWord.word, 'en-US', 0.92)
      promptTask.then(() => {
        if (runTokenRef.current === token) {
          setMicStatus((prev) => (prev === 'speaking_tts' ? 'idle' : prev))
        }
      })
    }
  }, [currentWord?.id, cardKey, isActive, radioMode, radioActive, autoPlayTts, koTtsEnabled, quizDirection]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleToggleMic = useCallback(() => {
    if (!currentWord) return
    if (micStatus === 'listening') {
      stopRecognition()
      if (transcriptRef.current.trim()) {
        void finalizeGrade(
          transcriptRef.current,
          currentWord,
          radioMode && radioActive,
          runTokenRef.current,
        )
      } else {
        setMicStatus('idle')
      }
      return
    }

    if (radioMode && radioActive) {
      setRadioActive(false)
    }

    cancelAllAsync()
    const token = runTokenRef.current
    startListening(currentWord, false, token)
  }, [
    cancelAllAsync,
    currentWord,
    finalizeGrade,
    micStatus,
    radioActive,
    radioMode,
    startListening,
    stopRecognition,
  ])

  const handleProceed = useCallback(() => {
    if (!lastResult) return
    cancelAllAsync()
    advanceSessionQueue(lastResult.verdict, lastResult.wordId, lastResult.willRequeue)
    setLastResult(null)
    setLiveTranscript('')
    setTextInput('')
    setMicError(null)
    setMicStatus('idle')
    gooseSetPose('neutral')
    setCardKey((k) => k + 1)
  }, [advanceSessionQueue, cancelAllAsync, gooseSetPose, lastResult])

  const handleDontKnow = useCallback(() => {
    if (!currentWord) return
    if (micStatus === 'speaking_banter') return
    if (lastResult && (lastResult.verdict === 'exact' || lastResult.willRequeue)) return

    cancelAllAsync()
    gradedRef.current = false
    setLiveTranscript('모르겠어')
    void finalizeGrade('모르겠어', currentWord, radioMode && radioActive, runTokenRef.current)
  }, [cancelAllAsync, currentWord, finalizeGrade, lastResult, micStatus, radioActive, radioMode])

  const handleSubmitText = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      if (!currentWord) return
      const trimmed = textInput.trim()
      if (!trimmed) {
        if (lastResult) handleProceed()
        return
      }
      cancelAllAsync()
      gradedRef.current = false
      setLiveTranscript(trimmed)
      void finalizeGrade(trimmed, currentWord, false, runTokenRef.current)
      setTextInput('')
    },
    [cancelAllAsync, currentWord, finalizeGrade, handleProceed, lastResult, textInput],
  )

  const handleStartSession = useCallback(
    (mode: SessionMode) => {
      cancelAllAsync()
      setLastResult(null)
      setLiveTranscript('')
      setTextInput('')
      setMicError(null)
      setMicStatus('idle')
      const started = startSession(mode)
      if (started) {
        setCardKey((k) => k + 1)
        if (radioMode) setRadioActive(true)
      }
    },
    [cancelAllAsync, radioMode, startSession],
  )

  const handleAbandonSession = useCallback(() => {
    cancelAllAsync()
    setLastResult(null)
    setLiveTranscript('')
    setTextInput('')
    setMicError(null)
    setMicStatus('idle')
    setRadioActive(false)
    abandonSession()
  }, [abandonSession, cancelAllAsync])

  const handleToggleRadioMode = useCallback(() => {
    if (radioMode) {
      cancelAllAsync()
      setRadioMode(false)
      setRadioActive(false)
      setMicStatus(lastResult ? 'result' : 'idle')
    } else {
      setRadioMode(true)
      setRadioActive(true)
    }
  }, [cancelAllAsync, lastResult, radioMode, setRadioMode])

  const handleRestartRadio = useCallback(() => {
    if (radioActive) {
      cancelAllAsync()
      setRadioActive(false)
      setMicStatus(lastResult ? 'result' : 'idle')
    } else {
      setRadioActive(true)
    }
  }, [cancelAllAsync, lastResult, radioActive])

  // Keyboard shortcuts
  useEffect(() => {
    if (!isActive || !currentWord) return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      if (isTyping) return

      if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        void playWordTts()
      } else if (
        (e.code === 'KeyH' || e.key === '?') &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        e.preventDefault()
        handleDontKnow()
      } else if (e.code === 'Space') {
        e.preventDefault()
        if (micStatus === 'result') {
          if (lastResult?.verdict === 'exact' || lastResult?.willRequeue) {
            handleProceed()
          } else {
            handleToggleMic()
          }
        } else {
          handleToggleMic()
        }
      } else if (e.code === 'Enter' && micStatus === 'result') {
        e.preventDefault()
        handleProceed()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [currentWord, handleDontKnow, handleProceed, handleToggleMic, isActive, lastResult, micStatus, playWordTts])

  // Session completion summary
  if (activeSession?.finishedAt) {
    const accuracy =
      activeSession.totalAttempts > 0
        ? Math.round((activeSession.correctAttempts / activeSession.totalAttempts) * 100)
        : 100
    return (
      <section className="motion-view-enter mx-auto flex w-full max-w-lg flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-6 py-10 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--positive-border)] bg-[var(--positive-soft)] text-[var(--positive)]">
          <Check className="h-6 w-6" strokeWidth={1.75} />
        </div>
        <h2 className="text-xl font-semibold text-[var(--text-primary)]">
          세션 완료
        </h2>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          {MODE_LABEL[activeSession.mode]} 단어를 모두 맞혔습니다.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-deep)] p-4">
          <div>
            <span className="text-[11px] text-[var(--text-muted)]">완료 단어</span>
            <p className="font-mono-num mt-1 text-lg font-medium text-[var(--text-primary)]">
              {activeSession.totalWords}
            </p>
          </div>
          <div>
            <span className="text-[11px] text-[var(--text-muted)]">정답률</span>
            <p className="font-mono-num mt-1 text-lg font-medium text-[var(--positive)]">
              {accuracy}%
            </p>
          </div>
          <div>
            <span className="text-[11px] text-[var(--text-muted)]">최고 콤보</span>
            <p className="font-mono-num mt-1 text-lg font-medium text-[var(--accent)]">
              {activeSession.bestComboInSession}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => handleStartSession(activeSession.mode)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[var(--text-primary)] px-5 text-sm font-medium text-[#111112] hover:opacity-90 active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            같은 모드 다시
          </button>
          <button
            type="button"
            onClick={handleAbandonSession}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-raised)] px-5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised-hover)]"
          >
            모드 선택으로
          </button>
        </div>
      </section>
    )
  }

  // Session launcher when no active session exists
  if (!activeSession || !currentWord) {
    const modes: { id: SessionMode; title: string; count: number; desc: string }[] = [
      {
        id: 'today20',
        title: '오늘의 20단어',
        count: Math.min(20, deckWords.length),
        desc: '무작위로 뽑은 최대 20단어를 맞힐 때까지 반복',
      },
      {
        id: 'all',
        title: '전체 단어장',
        count: deckWords.length,
        desc: '저장된 모든 단어를 한 번씩 완벽히 통과',
      },
      {
        id: 'wrong',
        title: '오답만',
        count: wrongCount,
        desc: '이전에 틀렸던 단어만 모아서 집중 복습',
      },
    ]

    return (
      <section className="motion-view-enter mx-auto flex w-full max-w-2xl flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3 px-1">
          <div>
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">
              학습 세션 시작
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              틀린 단어는 세션 뒤쪽에 다시 들어가며, 모든 단어를 맞힐 때까지 반복됩니다.
            </p>
          </div>
          {decks.length > 1 && (
            <select
              value={activeDeckId}
              onChange={(e) => selectDeck(e.target.value)}
              aria-label="테스트할 단어장 선택"
              className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            >
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {modes.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => handleStartSession(m.id)}
              disabled={m.count === 0}
              style={{ animationDelay: `${idx * 45}ms` }}
              className="motion-stagger btn-tactile flex flex-col items-start justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 text-left hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--bg-raised)]/40 disabled:opacity-45 disabled:hover:translate-y-0 disabled:hover:border-[var(--border-hairline)] disabled:hover:bg-[var(--bg-card)]"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {m.title}
                </span>
                <span className="font-mono-num text-xs text-[var(--accent)]">
                  {m.count}
                </span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-muted)]">
                {m.desc}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <Play className="h-3 w-3" strokeWidth={1.75} />
                시작하기
              </span>
            </button>
          ))}
        </div>

        {deckWords.length === 0 && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-4 text-center">
            <p className="text-xs text-[var(--text-secondary)]">
              {activeDeck?.name ?? '단어장'}이 비어 있습니다. 단어장 탭에서 단어를 추가해 주세요.
            </p>
            <button
              type="button"
              onClick={onGoToVocab}
              className="mt-3 h-8 rounded-lg bg-[var(--text-primary)] px-4 text-xs font-medium text-[#111112]"
            >
              단어장 열기
            </button>
          </div>
        )}
      </section>
    )
  }

  // Active session metrics
  const masteredCount = activeSession.masteredIds.length
  const progressPct =
    activeSession.totalWords > 0
      ? Math.round((masteredCount / activeSession.totalWords) * 100)
      : 0
  const accuracyPct =
    activeSession.totalAttempts > 0
      ? Math.round((activeSession.correctAttempts / activeSession.totalAttempts) * 100)
      : null

  const isRetryStep =
    lastResult && lastResult.verdict !== 'exact' && !lastResult.willRequeue
  const requeueCount = activeSession.requeueCounts[currentWord.id] ?? 0

  const isKoToEn = quizDirection === 'ko-to-en'

  const micLabel = (() => {
    switch (micStatus) {
      case 'speaking_tts':
        return '발음 재생 중'
      case 'countdown':
        return `${countdown}초 후 인식 시작`
      case 'listening':
        return isKoToEn
          ? '듣고 있어 — 영어 단어를 말해봐'
          : '듣고 있어 — 한국어 뜻을 말해봐'
      case 'speaking_banter':
        return '채점 피드백 말하는 중'
      case 'result':
        return lastResult?.verdict === 'exact'
          ? '통과'
          : lastResult?.willRequeue
            ? '이따 다시 물어볼 단어'
            : '다시 한 번 말해볼래'
      default:
        return srSupported
          ? isKoToEn
            ? '눌러서 영어 단어 말하기'
            : '눌러서 뜻 말하기'
          : isKoToEn
            ? '아래 입력창에 영어 단어 입력'
            : '아래 입력창에 뜻 입력'
    }
  })()

  return (
    <section className="motion-view-enter mx-auto flex w-full max-w-2xl flex-col gap-4">
      {/* Session progress & controls */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-medium text-[var(--text-primary)]">
              {MODE_LABEL[activeSession.mode]}
            </span>
            <span className="font-mono-num text-[var(--text-muted)]">
              {masteredCount} / {activeSession.totalWords}
            </span>
            <span className="font-mono-num text-[var(--text-secondary)]">
              정답률 {accuracyPct === null ? '—' : `${accuracyPct}%`}
            </span>
            <button
              type="button"
              onClick={handleAbandonSession}
              className="text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline"
            >
              중단
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-deep)] p-0.5">
              <button
                type="button"
                onClick={() => {
                  if (quizDirection !== 'ko-to-en') {
                    cancelAllAsync()
                    setLastResult(null)
                    setLiveTranscript('')
                    setMicStatus('idle')
                    setQuizDirection('ko-to-en')
                  }
                }}
                className={`h-7 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 ${
                  isKoToEn
                    ? 'bg-[var(--bg-raised)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                한→영
              </button>
              <button
                type="button"
                onClick={() => {
                  if (quizDirection !== 'en-to-ko') {
                    cancelAllAsync()
                    setLastResult(null)
                    setLiveTranscript('')
                    setMicStatus('idle')
                    setQuizDirection('en-to-ko')
                  }
                }}
                className={`h-7 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 ${
                  !isKoToEn
                    ? 'bg-[var(--bg-raised)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                영→한
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAutoPlayTts(!autoPlayTts)}
              aria-pressed={autoPlayTts}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors duration-150 ${
                autoPlayTts
                  ? 'border-[var(--border-strong)] bg-[var(--bg-raised)] text-[var(--text-primary)]'
                  : 'border-[var(--border-hairline)] bg-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              {autoPlayTts ? (
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              ) : (
                <VolumeX className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              자동 발음
            </button>

            <button
              type="button"
              onClick={() => setKoTtsEnabled(!koTtsEnabled)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors duration-150 ${
                koTtsEnabled
                  ? 'border-[var(--border-strong)] bg-[var(--bg-raised)] text-[var(--text-primary)]'
                  : 'border-[var(--border-hairline)] bg-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
              aria-pressed={koTtsEnabled}
              title="한국어 문제 읽기 및 추임새 음성 켜기/끄기"
            >
              {koTtsEnabled ? (
                <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              ) : (
                <VolumeX className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              한글 음성
            </button>

            <button
              type="button"
              onClick={handleToggleRadioMode}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-150 ${
                radioMode
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]'
              }`}
              aria-pressed={radioMode}
            >
              <Radio className="h-3.5 w-3.5" strokeWidth={1.5} />
              라디오 모드
            </button>
          </div>
        </div>

        {/* Thin session progress bar */}
        <div
          className="h-1 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="세션 진행률"
        >
          <div
            className="h-full w-full origin-left bg-[var(--accent)] transition-transform duration-500"
            style={{
              transform: `scaleX(${Math.max(0, Math.min(1, progressPct / 100))})`,
              transitionTimingFunction: 'var(--ease-spring)',
            }}
          />
        </div>
      </div>

      {/* Main minimalist stage card */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-6 py-6 sm:px-10 sm:py-7">
        {/* Top row: combo + requeue status */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2">
            <span className="text-xs text-[var(--text-muted)]">콤보</span>
            <span
              key={combo}
              className={`font-mono-num text-xl font-medium ${
                combo > 0 ? 'motion-combo text-[var(--accent)]' : 'text-[var(--text-primary)]'
              }`}
            >
              {combo}
            </span>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              최고 {bestCombo}
            </span>
            {combo >= 3 && (
              <span
                key={`streak-${combo}`}
                className="motion-text-swap font-mono-num rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] text-[var(--accent)]"
              >
                {combo}연속
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {requeueCount > 0 && (
              <span className="font-mono-num text-[11px] text-[var(--accent)]">
                재도전 {requeueCount}회
              </span>
            )}
            {radioMode && (
              <button
                type="button"
                onClick={handleRestartRadio}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-raised)] px-2.5 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-raised-hover)]"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    radioActive ? 'bg-[var(--accent)]' : 'bg-[var(--text-muted)]'
                  }`}
                />
                {radioActive ? '일시 정지' : '라디오 재개'}
              </button>
            )}
          </div>
        </div>

        {/* Prompt display: fixed height & buttons stay stationary; only the text swaps smoothly */}
        <div className="mt-4 flex flex-col items-center text-center">
          <div className="flex min-h-[72px] w-full items-center justify-center sm:min-h-[84px]">
            <h1
              key={`${currentWord.id}-${quizDirection}`}
              className={`motion-card-swap font-medium text-[var(--text-primary)] ${
                isKoToEn
                  ? 'text-3xl leading-snug sm:text-4xl'
                  : 'text-4xl tracking-[-0.02em] sm:text-5xl'
              }`}
            >
              {isKoToEn ? currentWord.meanings.join(', ') : currentWord.word}
            </h1>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void playWordTts()}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] active:scale-[0.98]"
            >
              <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              발음 듣기
              <span className="keycap">R</span>
            </button>

            <button
              type="button"
              onClick={handleDontKnow}
              disabled={
                micStatus === 'speaking_banter' ||
                Boolean(
                  lastResult &&
                    (lastResult.verdict === 'exact' || lastResult.willRequeue),
                )
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-transparent px-3 text-xs text-[var(--text-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] active:scale-[0.98] disabled:opacity-40"
            >
              <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
              모르겠어
              <span className="keycap">H</span>
            </button>
          </div>
        </div>

        {/* Large studio mic status button (smoothly morphs into live waveform when listening) */}
        <div className="mt-6 flex flex-col items-center">
          <button
            type="button"
            onClick={
              micStatus === 'result' &&
              (lastResult?.verdict === 'exact' || lastResult?.willRequeue)
                ? handleProceed
                : handleToggleMic
            }
            aria-label={
              micStatus === 'listening'
                ? '음성 인식 중지'
                : isKoToEn
                  ? '영어 단어 말하기'
                  : '한국어 뜻 말하기'
            }
            className={`mic-button-shell relative flex h-24 items-center justify-center rounded-full border active:scale-[0.97] sm:h-[100px] ${
              micStatus === 'listening'
                ? 'w-44 border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] sm:w-48'
                : micStatus === 'countdown' || micStatus === 'speaking_banter'
                  ? 'w-24 border-[var(--accent-border)] bg-[var(--bg-raised)] text-[var(--accent)] sm:w-[100px]'
                  : micStatus === 'result'
                    ? lastResult?.verdict === 'exact'
                      ? 'w-24 border-[var(--positive-border)] bg-[var(--positive-soft)] text-[var(--positive)] sm:w-[100px]'
                      : 'w-24 border-[var(--negative-border)] bg-[var(--negative-soft)] text-[var(--negative)] sm:w-[100px]'
                    : 'w-24 border-[var(--border-strong)] bg-[var(--bg-raised)] text-[var(--text-primary)] hover:bg-[var(--bg-raised-hover)] sm:w-[100px]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`mic-outer-ring pointer-events-none absolute -inset-2 rounded-full border ${
                micStatus === 'listening'
                  ? 'scale-100 border-[var(--accent-border)] opacity-100'
                  : micStatus === 'result'
                    ? lastResult?.verdict === 'exact'
                      ? 'scale-[1.03] border-[var(--positive-border)] opacity-90'
                      : 'scale-[1.03] border-[var(--negative-border)] opacity-90'
                    : micStatus === 'countdown' ||
                        micStatus === 'speaking_tts' ||
                        micStatus === 'speaking_banter'
                      ? 'scale-[1.02] border-[var(--accent-border)] opacity-70'
                      : 'scale-100 border-[var(--border-hairline)] opacity-100'
              }`}
            />

            {/* Layer 1: Idle mic icon */}
            <span
              className={`mic-morph-layer ${
                micStatus === 'idle' ? 'mic-morph-visible' : 'mic-morph-hidden'
              }`}
            >
              {!srSupported ? (
                <MicOff className="h-7 w-7 text-[var(--text-muted)]" strokeWidth={1.5} />
              ) : (
                <Mic className="h-7 w-7" strokeWidth={1.5} />
              )}
            </span>

            {/* Layer 2: Speaking TTS / banter equalizer */}
            <span
              className={`mic-morph-layer ${
                micStatus === 'speaking_tts' || micStatus === 'speaking_banter'
                  ? 'mic-morph-visible'
                  : 'mic-morph-hidden'
              }`}
            >
              <span className="flex items-center gap-1" aria-hidden="true">
                <span className="eq-bar" />
                <span className="eq-bar" />
                <span className="eq-bar" />
                <span className="eq-bar" />
              </span>
            </span>

            {/* Layer 3: Countdown digits */}
            <span
              className={`mic-morph-layer ${
                micStatus === 'countdown' ? 'mic-morph-visible' : 'mic-morph-hidden'
              }`}
            >
              <span
                key={countdown}
                className="motion-combo font-mono-num text-3xl font-medium"
              >
                {countdown > 0 ? countdown : '•'}
              </span>
            </span>

            {/* Layer 4: Live microphone waveform */}
            <span
              className={`mic-morph-layer ${
                micStatus === 'listening' ? 'mic-morph-visible' : 'mic-morph-hidden'
              }`}
            >
              <MicWaveform
                active={micStatus === 'listening'}
                width={120}
                height={38}
                bars={18}
              />
            </span>

            {/* Layer 5: Result check (exact) */}
            <span
              className={`mic-morph-layer ${
                micStatus === 'result' && (lastResult ?? cachedResult)?.verdict === 'exact'
                  ? 'mic-morph-visible'
                  : 'mic-morph-hidden'
              }`}
            >
              <Check className={`h-8 w-8 ${micStatus === 'result' && (lastResult ?? cachedResult)?.verdict === 'exact' ? 'motion-check' : ''}`} strokeWidth={1.75} />
            </span>

            {/* Layer 6: Result X (wrong / similar) */}
            <span
              className={`mic-morph-layer ${
                micStatus === 'result' && (lastResult ?? cachedResult)?.verdict !== 'exact'
                  ? 'mic-morph-visible'
                  : 'mic-morph-hidden'
              }`}
            >
              <X className={`h-8 w-8 ${micStatus === 'result' && (lastResult ?? cachedResult)?.verdict !== 'exact' ? 'motion-shake' : ''}`} strokeWidth={1.75} />
            </span>
          </button>

          {/* Always reserve countdown bar space so nothing jumps vertically */}
          <div
            className={`mt-3 flex h-1 w-36 items-center gap-1.5 transition-opacity duration-200 ${
              micStatus === 'countdown' ? 'opacity-100' : 'opacity-0'
            }`}
            aria-hidden="true"
          >
            {[3, 2, 1].map((step) => (
              <div
                key={step}
                className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
                  micStatus === 'countdown' && countdown >= step
                    ? 'bg-[var(--accent)]'
                    : 'bg-[var(--bg-raised)]'
                }`}
              />
            ))}
          </div>

          <p
            key={micLabel}
            className="motion-text-swap mt-2.5 text-sm text-[var(--text-secondary)]"
          >
            {micLabel}
          </p>

          {/* Live recognized transcript (fixed min-height + smooth text swap) */}
          <div className="mt-1.5 flex min-h-[24px] max-w-md items-center justify-center text-center">
            {liveTranscript ? (
              <p
                key={liveTranscript}
                className="motion-text-swap text-sm font-medium text-[var(--text-primary)]"
              >
                “{liveTranscript}”
              </p>
            ) : (
              <p className="text-xs text-[var(--text-muted)] transition-opacity duration-200">
                {micStatus === 'listening'
                  ? isKoToEn
                    ? '말씀하신 영어 단어가 여기에 표시됩니다'
                    : '말씀하신 한국어 뜻이 여기에 표시됩니다'
                  : '인식 대기 중'}
              </p>
            )}
          </div>

          {micError && (
            <p className="mt-2.5 rounded-lg border border-[var(--negative-border)] bg-[var(--negative-soft)] px-3 py-2 text-xs text-[var(--negative)]">
              {micError}
            </p>
          )}
        </div>

        {/* AI banter speech bubble (keeps cached content mounted while fading out smoothly!) */}
        <div
          className={`banter-slot mt-4 min-h-[76px] ${
            lastResult
              ? 'translate-y-0 scale-100 opacity-100 blur-0'
              : 'pointer-events-none translate-y-2 scale-[0.97] opacity-0 blur-[2px]'
          }`}
          aria-hidden={!lastResult}
        >
          {(lastResult ?? cachedResult) && (() => {
            const shown = (lastResult ?? cachedResult)!
            return (
              <div
                className={`rounded-xl border px-4 py-3.5 transition-colors duration-300 sm:px-5 ${
                  shown.verdict === 'exact'
                    ? 'border-[var(--positive-border)] bg-[var(--positive-soft)]'
                    : shown.verdict === 'similar'
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                      : 'border-[var(--negative-border)] bg-[var(--negative-soft)]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <MessageSquare
                    className={`mt-0.5 h-4 w-4 shrink-0 transition-colors duration-300 ${
                      shown.verdict === 'exact'
                        ? 'text-[var(--positive)]'
                        : shown.verdict === 'similar'
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--negative)]'
                    }`}
                    strokeWidth={1.6}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {shown.banterText}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span className="font-mono-num">
                        {formatSeconds(shown.elapsedMs)}
                      </span>
                      <span className="font-mono-num">
                        유사도 {Math.round(shown.similarity * 100)}%
                      </span>
                      {shown.hintInitials && (
                        <span className="text-[var(--text-primary)]">
                          {isKoToEn ? '첫 글자 힌트: ' : '초성 힌트: '}
                          <strong className={isKoToEn ? 'font-mono-num' : ''}>
                            {shown.hintInitials}
                          </strong>
                        </span>
                      )}
                      {(shown.verdict === 'exact' || shown.willRequeue) && (
                        <span>
                          정답:{' '}
                          {isKoToEn
                            ? shown.word
                            : shown.expectedMeanings.join(', ')}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={isRetryStep ? handleToggleMic : handleProceed}
                    className="btn-tactile inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[var(--text-primary)] px-3 text-xs font-medium text-[#111112] hover:opacity-90"
                  >
                    {isRetryStep ? '다시 말하기' : '다음'}
                    {!isRetryStep && <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  </button>
                </div>
              </div>
            )
          })()}
        </div>

        {/* Text input fallback */}
        <form onSubmit={handleSubmitText} className="mt-5 flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={
              isKoToEn
                ? '마이크 대신 영어 단어 직접 입력'
                : '마이크 대신 한국어 뜻 직접 입력'
            }
            aria-label={isKoToEn ? '영어 단어 직접 입력' : '한국어 뜻 직접 입력'}
            className="h-10 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-deep)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!textInput.trim()}
            className="btn-tactile h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-raised)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised-hover)] disabled:opacity-40"
          >
            채점
          </button>
        </form>
      </div>

      {/* Keyboard shortcut legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="keycap">Space</span>
          말하기 / 다음
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="keycap">R</span>
          발음 재생
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="keycap">H</span>
          모르겠어
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="keycap">Enter</span>
          입력 채점
        </span>
      </div>
    </section>
  )
}
