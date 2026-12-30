import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Mic,
  Play,
  Radio,
  RotateCcw,
  Shuffle,
  Volume2,
} from 'lucide-react'
import { speakText } from '../lib/speech'
import { useGooseStore } from '../store/useGooseStore'
import { useVocaStore } from '../store/useVocaStore'
import type { SessionMode } from '../types'

interface HomeViewProps {
  onStartMode: (mode: SessionMode, day?: string) => void
  onResumeTest: () => void
  onGoToVocab: () => void
}

export function HomeView({
  onStartMode,
  onResumeTest,
  onGoToVocab,
}: HomeViewProps) {
  const decks = useVocaStore((s) => s.decks)
  const activeDeckId = useVocaStore((s) => s.activeDeckId)
  const selectDeck = useVocaStore((s) => s.selectDeck)
  const words = useVocaStore((s) => s.words)
  const wrongRecords = useVocaStore((s) => s.wrongRecords)
  const activeSession = useVocaStore((s) => s.activeSession)
  const sessionHistory = useVocaStore((s) => s.sessionHistory)
  const bestCombo = useVocaStore((s) => s.bestCombo)
  const gooseReact = useGooseStore((s) => s.react)

  const [sampleIdx, setSampleIdx] = useState(0)
  const [selectedDay, setSelectedDay] = useState<string>('ALL')

  const activeDeck = useMemo(
    () => decks.find((d) => d.id === activeDeckId) ?? decks[0],
    [decks, activeDeckId],
  )

  const rawDeckWords = useMemo(
    () => words.filter((w) => (w.deckId || 'default-deck') === activeDeckId),
    [words, activeDeckId],
  )

  const availableDays = useMemo(() => {
    const daySet = new Set<string>()
    for (const w of rawDeckWords) {
      if (w.day) daySet.add(w.day)
    }
    return Array.from(daySet).sort()
  }, [rawDeckWords])

  const activeDayFilter =
    availableDays.length > 0 && selectedDay !== 'ALL' && availableDays.includes(selectedDay)
      ? selectedDay
      : 'ALL'

  const deckWords = useMemo(
    () =>
      activeDayFilter === 'ALL'
        ? rawDeckWords
        : rawDeckWords.filter((w) => w.day === activeDayFilter),
    [rawDeckWords, activeDayFilter],
  )

  const dayParam = activeDayFilter === 'ALL' ? undefined : activeDayFilter

  const wrongInDeck = useMemo(
    () => deckWords.filter((w) => Boolean(wrongRecords[w.id])).length,
    [deckWords, wrongRecords],
  )

  const sampleWord =
    deckWords.length > 0 ? deckWords[sampleIdx % deckWords.length] : null
  const hasActiveSession = Boolean(activeSession && !activeSession.finishedAt)

  const handlePrimaryAction = () => {
    if (hasActiveSession) {
      onResumeTest()
      return
    }
    if (deckWords.length > 0) {
      onStartMode(dayParam ? 'all' : 'today20', dayParam)
    } else {
      onGoToVocab()
    }
  }

  return (
    <section className="flex flex-col gap-10 py-2 sm:py-6">
      {/* Asymmetric split hero */}
      <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
        <div
          style={{ animationDelay: '0ms' }}
          className="motion-stagger flex flex-col items-start"
        >
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            {decks.length > 1 ? (
              <select
                value={activeDeckId}
                onChange={(e) => {
                  selectDeck(e.target.value)
                  setSelectedDay('ALL')
                  setSampleIdx(0)
                }}
                aria-label="단어장 전환"
                className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 py-1 text-xs text-[var(--text-secondary)] focus:border-[var(--border-strong)] focus:outline-none"
              >
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            ) : (
              <span>{activeDeck?.name ?? '기본 단어장'}</span>
            )}
            {availableDays.length > 0 && (
              <select
                value={activeDayFilter}
                onChange={(e) => {
                  setSelectedDay(e.target.value)
                  setSampleIdx(0)
                }}
                aria-label="DAY 선택"
                className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent)] focus:outline-none"
              >
                <option value="ALL">전체 DAY ({rawDeckWords.length})</option>
                {availableDays.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            )}
          </div>

          <h1
            className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-[42px] sm:leading-[1.16]"
            style={{ textWrap: 'balance' }}
          >
            입으로 말하면서 외우는
            <br />
            구두 영어 단어장
          </h1>

          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--text-secondary)]">
            뜻을 보고 영어로 말하면 브라우저가 바로 채점하고, 틀린 단어는 맞힐 때까지 세션 뒤쪽에 다시 꺼내 물어봅니다.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="btn-tactile inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--text-primary)] px-5 text-sm font-medium text-[#111112] hover:opacity-90"
            >
              {hasActiveSession ? (
                <>
                  <Play className="h-4 w-4" strokeWidth={1.75} />
                  하던 세션 이어하기
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" strokeWidth={1.75} />
                  바로 테스트 시작
                </>
              )}
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={onGoToVocab}
              className="btn-tactile inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-raised)] px-5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised-hover)]"
            >
              <BookOpen className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
              단어장 관리
            </button>
          </div>
        </div>

        {/* Product moment: interactive studio vocal console preview */}
        <div
          style={{ animationDelay: '90ms' }}
          className="motion-stagger rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>
              {hasActiveSession ? (
                <>
                  진행 중{' '}
                  <span className="font-mono-num text-[var(--text-secondary)]">
                    {activeSession?.masteredIds.length}/{activeSession?.totalWords}
                  </span>
                </>
              ) : (
                <>
                  대기 단어{' '}
                  <span className="font-mono-num text-[var(--text-secondary)]">
                    {deckWords.length}
                  </span>
                </>
              )}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
              <Radio className="h-3.5 w-3.5" strokeWidth={1.5} />
              라디오 모드 지원
            </span>
          </div>

          <div className="mt-5 flex flex-col items-center py-3 text-center">
            <div className="flex min-h-[60px] flex-col items-center justify-center">
              <div key={sampleWord?.id ?? 'empty'} className="motion-card-swap">
                <p className="text-2xl font-medium text-[var(--text-primary)]">
                  {sampleWord ? sampleWord.meanings.join(', ') : '단어를 추가해 주세요'}
                </p>
                <p className="font-mono-num mt-1 text-xs text-[var(--text-muted)]">
                  {sampleWord ? sampleWord.word : 'AirVoca'}
                </p>
              </div>
            </div>

            {sampleWord && (
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    gooseReact({
                      pose: 'talk',
                      bubble: `${sampleWord.word}`,
                      speak: true,
                      speakDurationSec: 1.4,
                      resetAfterMs: 2000,
                    })
                    void speakText(sampleWord.word, 'en-US', 0.92)
                  }}
                  className="btn-tactile inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-2.5 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  발음 듣기
                </button>
                {deckWords.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSampleIdx((i) => (i + 1) % deckWords.length)
                      gooseReact({
                        pose: 'curious',
                        bubble: '이 단어 기억나?',
                        speak: false,
                        resetAfterMs: 2200,
                      })
                    }}
                    className="btn-tactile inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-transparent px-2.5 text-xs text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
                  >
                    <Shuffle className="h-3 w-3" strokeWidth={1.5} />
                    다른 단어
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handlePrimaryAction}
              aria-label="테스트 시작"
              className="btn-tactile relative mt-5 flex h-20 w-20 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] hover:border-[var(--accent)]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 rounded-full border border-[var(--border-hairline)]"
              />
              <Mic className="h-6 w-6" strokeWidth={1.5} />
            </button>

            <div className="mt-5 flex items-center gap-4 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="keycap">Space</span>
                말하기
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="keycap">R</span>
                발음
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Real-data stats + quick session launch */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div
          style={{ animationDelay: '150ms' }}
          className="motion-stagger rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5"
        >
          <span className="text-xs text-[var(--text-muted)]">현재 단어장</span>
          <p className="font-mono-num mt-2 text-2xl font-medium text-[var(--text-primary)]">
            {deckWords.length}
          </p>
          <button
            type="button"
            onClick={() => onStartMode('all', dayParam)}
            disabled={deckWords.length === 0}
            className="btn-tactile mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            {dayParam ? `${dayParam} 전체 테스트` : '전체 단어 테스트'}
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>

        <div
          style={{ animationDelay: '210ms' }}
          className="motion-stagger rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5"
        >
          <span className="text-xs text-[var(--text-muted)]">복습할 오답</span>
          <p className="font-mono-num mt-2 text-2xl font-medium text-[var(--text-primary)]">
            {wrongInDeck}
          </p>
          <button
            type="button"
            onClick={() => onStartMode('wrong', dayParam)}
            disabled={wrongInDeck === 0}
            className="btn-tactile mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
            {dayParam ? `${dayParam} 오답 복습` : '오답만 집중 복습'}
          </button>
        </div>

        <div
          style={{ animationDelay: '270ms' }}
          className="motion-stagger rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5"
        >
          <span className="text-xs text-[var(--text-muted)]">최고 콤보 / 완료 세션</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-medium text-[var(--accent)]">
              {bestCombo}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              / <span className="font-mono-num">{sessionHistory.length}</span>회 완료
            </span>
          </div>
          <button
            type="button"
            onClick={() => onStartMode('today20', dayParam)}
            disabled={deckWords.length === 0}
            className="btn-tactile mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            {dayParam ? `${dayParam} 20단어 시작` : '오늘의 20단어 시작'}
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </section>
  )
}
