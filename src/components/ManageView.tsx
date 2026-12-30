import { useMemo, useRef, useState } from 'react'
import {
  Check,
  FileText,
  FolderPlus,
  ImagePlus,
  Loader2,
  Mic,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Trash2,
  Volume2,
  X,
} from 'lucide-react'
import { BOOSTER_VOCA_DECK_ID } from '../data/boosterVocaSuneung'
import { extractWordsWithGemini } from '../lib/gemini'
import { splitMeanings } from '../lib/parseBulk'
import { speakText } from '../lib/speech'
import { useGooseStore } from '../store/useGooseStore'
import { useVocaStore } from '../store/useVocaStore'

import type { SessionMode } from '../types'

interface ManageViewProps {
  onOpenSettings: () => void
  onStartTest: (mode: SessionMode, day?: string) => void
}

export function ManageView({ onOpenSettings, onStartTest }: ManageViewProps) {
  const decks = useVocaStore((s) => s.decks)
  const activeDeckId = useVocaStore((s) => s.activeDeckId)
  const words = useVocaStore((s) => s.words)
  const wrongRecords = useVocaStore((s) => s.wrongRecords)
  const geminiApiKey = useVocaStore((s) => s.geminiApiKey)
  const geminiModel = useVocaStore((s) => s.geminiModel)
  const createDeck = useVocaStore((s) => s.createDeck)
  const selectDeck = useVocaStore((s) => s.selectDeck)
  const deleteDeck = useVocaStore((s) => s.deleteDeck)
  const addWord = useVocaStore((s) => s.addWord)
  const updateWord = useVocaStore((s) => s.updateWord)
  const addWordsBulk = useVocaStore((s) => s.addWordsBulk)
  const deleteWord = useVocaStore((s) => s.deleteWord)
  const resetToSeed = useVocaStore((s) => s.resetToSeed)
  const gooseReact = useGooseStore((s) => s.react)

  const [creatingDeck, setCreatingDeck] = useState(false)
  const [newDeckName, setNewDeckName] = useState('')
  const [confirmDeleteDeck, setConfirmDeleteDeck] = useState(false)

  const [wordInput, setWordInput] = useState('')
  const [meaningInput, setMeaningInput] = useState('')
  const [singleNotice, setSingleNotice] = useState<string | null>(null)

  // Gemini extraction state
  const [extractText, setExtractText] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null)
  const [extracting, setExtracting] = useState(false)
  const [extractNotice, setExtractNotice] = useState<{
    type: 'ok' | 'err'
    text: string
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [query, setQuery] = useState('')
  const [selectedDay, setSelectedDay] = useState<string>('ALL')
  const [confirmReset, setConfirmReset] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editWord, setEditWord] = useState('')
  const [editMeanings, setEditMeanings] = useState('')

  const activeDeck = useMemo(
    () => decks.find((d) => d.id === activeDeckId) ?? decks[0],
    [decks, activeDeckId],
  )

  const deckCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const w of words) {
      const id = w.deckId || 'default-deck'
      counts[id] = (counts[id] ?? 0) + 1
    }
    return counts
  }, [words])

  const deckWords = useMemo(
    () => words.filter((w) => (w.deckId || 'default-deck') === activeDeckId),
    [words, activeDeckId],
  )

  const availableDays = useMemo(() => {
    const daySet = new Set<string>()
    for (const w of deckWords) {
      if (w.day) daySet.add(w.day)
    }
    return Array.from(daySet).sort()
  }, [deckWords])

  const activeDayFilter =
    availableDays.length > 0 && selectedDay !== 'ALL' && availableDays.includes(selectedDay)
      ? selectedDay
      : 'ALL'

  const filteredWords = useMemo(() => {
    const base =
      activeDayFilter === 'ALL'
        ? deckWords
        : deckWords.filter((item) => item.day === activeDayFilter)
    const q = query.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (item) =>
        item.word.toLowerCase().includes(q) ||
        item.meanings.some((m) => m.toLowerCase().includes(q)),
    )
  }, [query, deckWords, activeDayFilter])

  const handleCreateDeck = (e: React.FormEvent) => {
    e.preventDefault()
    const created = createDeck(newDeckName)
    if (!created) return
    setNewDeckName('')
    setCreatingDeck(false)
    setConfirmDeleteDeck(false)
    gooseReact({
      pose: 'alert',
      bubble: '새 단어장 만들었네! 단어 채워보자',
      speak: true,
      resetAfterMs: 3200,
    })
  }

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault()
    const meanings = splitMeanings(meaningInput)
    if (!wordInput.trim() || meanings.length === 0) {
      setSingleNotice('단어와 뜻을 모두 입력해 주세요.')
      return
    }
    const ok = addWord(wordInput, meanings)
    if (!ok) {
      setSingleNotice('이미 등록된 단어입니다.')
      return
    }
    setWordInput('')
    setMeaningInput('')
    setSingleNotice('단어를 추가했습니다.')
    gooseReact({
      pose: 'alert',
      bubble: '좋아, 새 단어 추가됐어!',
      speak: true,
      resetAfterMs: 2600,
    })
    window.setTimeout(() => setSingleNotice(null), 2200)
  }

  const handleSelectImage = (file: File | null) => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl)
    }
    if (!file) {
      setImageFile(null)
      setImagePreviewUrl(null)
      return
    }
    setImageFile(file)
    setImagePreviewUrl(URL.createObjectURL(file))
  }

  const handleGeminiExtract = async () => {
    if (!geminiApiKey) {
      setExtractNotice({
        type: 'err',
        text: '설정 탭에서 Gemini API 키를 먼저 입력해 주세요.',
      })
      return
    }
    if (!extractText.trim() && !imageFile) {
      setExtractNotice({
        type: 'err',
        text: '추출할 문장이나 단어장 사진을 넣어 주세요.',
      })
      return
    }

    setExtracting(true)
    setExtractNotice(null)
    try {
      const extracted = await extractWordsWithGemini({
        apiKey: geminiApiKey,
        model: geminiModel,
        text: extractText,
        imageFile,
      })
      const added = addWordsBulk(extracted)
      setExtractNotice({
        type: 'ok',
        text: `${extracted.length}개 추출, ${added}개 단어장에 추가됨 (중복 제외)`,
      })
      if (added > 0) {
        setExtractText('')
        handleSelectImage(null)
        gooseReact({
          pose: 'alert',
          bubble: `${added}개 뽑아왔어! 바로 테스트해 볼래?`,
          speak: true,
          resetAfterMs: 3600,
        })
      }
    } catch (err) {
      setExtractNotice({
        type: 'err',
        text: err instanceof Error ? err.message : '단어 추출 중 오류가 발생했습니다.',
      })
    } finally {
      setExtracting(false)
    }
  }

  return (
    <section className="flex flex-col gap-5">
      {/* Deck switcher & create new deck bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          {decks.map((deck) => {
            const active = deck.id === activeDeckId
            return (
              <button
                key={deck.id}
                type="button"
                onClick={() => {
                  selectDeck(deck.id)
                  setSelectedDay('ALL')
                  setConfirmDeleteDeck(false)
                }}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{deck.name}</span>
                <span className="font-mono-num text-[11px] opacity-80">
                  {deckCounts[deck.id] ?? 0}
                </span>
              </button>
            )
          })}

          {creatingDeck ? (
            <form onSubmit={handleCreateDeck} className="motion-pop flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={newDeckName}
                onChange={(e) => setNewDeckName(e.target.value)}
                placeholder="새 단어장 이름"
                className="h-8 w-36 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-deep)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none sm:w-44"
              />
              <button
                type="submit"
                disabled={!newDeckName.trim()}
                className="h-8 rounded-lg bg-[var(--text-primary)] px-3 text-xs font-medium text-[#111112] disabled:opacity-40"
              >
                만들기
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreatingDeck(false)
                  setNewDeckName('')
                }}
                className="h-8 rounded-lg border border-[var(--border-hairline)] px-2 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                취소
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setCreatingDeck(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-dashed border-[var(--border-strong)] px-3 text-xs text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
            >
              <FolderPlus className="h-3.5 w-3.5" strokeWidth={1.5} />
              새 단어장
            </button>
          )}
        </div>

        {decks.length > 1 && activeDeckId !== BOOSTER_VOCA_DECK_ID && (
          <div className="flex items-center gap-1.5">
            {confirmDeleteDeck ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    deleteDeck(activeDeckId)
                    setConfirmDeleteDeck(false)
                  }}
                  className="h-8 rounded-lg border border-[var(--negative-border)] bg-[var(--negative-soft)] px-2.5 text-xs font-medium text-[var(--negative)]"
                >
                  삭제 확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteDeck(false)}
                  className="h-8 rounded-lg border border-[var(--border-hairline)] px-2 text-xs text-[var(--text-secondary)]"
                >
                  취소
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteDeck(true)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--negative-soft)] hover:text-[var(--negative)]"
                title={`${activeDeck?.name ?? '현재 단어장'} 삭제`}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                삭제
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      {/* Left column: Gemini extraction + manual add */}
      <div className="flex flex-col gap-5">
        {/* Gemini API extraction card */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Gemini 단어 추출
            </h2>
            {!geminiApiKey ? (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 text-xs text-[var(--accent)] hover:opacity-90"
              >
                <Settings className="h-3 w-3" strokeWidth={1.5} />
                키 설정
              </button>
            ) : (
              <span className="font-mono-num text-[11px] text-[var(--positive)]">
                연결 준비됨
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            단어장 사진이나 영어 문장을 넣으면 JSON으로 단어를 추출해 자동 추가합니다.
          </p>

          {/* Image picker */}
          <div className="mt-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleSelectImage(e.target.files?.[0] ?? null)}
              className="hidden"
            />
            {imagePreviewUrl ? (
              <div className="motion-pop relative overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-deep)]">
                <img
                  src={imagePreviewUrl}
                  alt="업로드한 단어장 이미지"
                  className="max-h-36 w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => handleSelectImage(null)}
                  aria-label="이미지 제거"
                  className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-md bg-[var(--bg-deep)]/90 text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-16 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-deep)] px-3 text-xs text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
              >
                <ImagePlus className="h-4 w-4" strokeWidth={1.5} />
                단어장 사진 / 이미지 선택
              </button>
            )}
          </div>

          {/* Text input */}
          <textarea
            rows={3}
            value={extractText}
            onChange={(e) => setExtractText(e.target.value)}
            placeholder="또는 영어 문장·지문·메모를 붙여넣으세요"
            className="mt-3 w-full resize-y rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-deep)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
          />

          <button
            type="button"
            onClick={() => void handleGeminiExtract()}
            disabled={extracting || (!extractText.trim() && !imageFile)}
            className="btn-tactile mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--text-primary)] px-4 text-sm font-medium text-[#111112] hover:opacity-90 disabled:opacity-40"
          >
            {extracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                추출 중...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" strokeWidth={1.75} />
                추출해서 자동 추가
              </>
            )}
          </button>

          {extractNotice && (
            <p
              className={`mt-2.5 text-xs ${
                extractNotice.type === 'ok'
                  ? 'text-[var(--positive)]'
                  : 'text-[var(--negative)]'
              }`}
            >
              {extractNotice.text}
            </p>
          )}
        </div>

        {/* Manual single add card */}
        <form
          onSubmit={handleAddSingle}
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5"
        >
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            직접 단어 추가
          </h2>
          <div className="mt-3.5 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-[var(--text-muted)]">영어 단어</span>
              <input
                type="text"
                value={wordInput}
                onChange={(e) => setWordInput(e.target.value)}
                placeholder="eloquent"
                className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-deep)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-[var(--text-muted)]">
                한국어 뜻 (쉼표로 복수 구분)
              </span>
              <input
                type="text"
                value={meaningInput}
                onChange={(e) => setMeaningInput(e.target.value)}
                placeholder="유창한, 설득력 있는"
                className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-deep)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
              />
            </label>
            <button
              type="submit"
              className="mt-1 inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-raised)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-raised-hover)] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              추가
            </button>
            {singleNotice && (
              <p className="text-xs text-[var(--text-secondary)]">{singleNotice}</p>
            )}
          </div>
        </form>
      </div>

      {/* Right column: vocab list */}
      <div className="flex flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {activeDeck?.name ?? '단어 목록'}
            </h2>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              {filteredWords.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {activeDayFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => onStartTest('all', activeDayFilter)}
                className="btn-tactile inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent)] hover:opacity-90"
              >
                <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
                {activeDayFilter} 테스트
              </button>
            )}
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                strokeWidth={1.5}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="검색"
                aria-label="단어 검색"
                className="h-8 w-40 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-deep)] pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none sm:w-48"
              />
            </div>

            {confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    resetToSeed()
                    setConfirmReset(false)
                  }}
                  className="h-8 rounded-lg border border-[var(--negative-border)] bg-[var(--negative-soft)] px-2.5 text-xs font-medium text-[var(--negative)]"
                >
                  초기화 확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-8 rounded-lg border border-[var(--border-hairline)] px-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
                title="현재 단어장을 기본 영어 단어 10개로 복원"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                시드 복원
              </button>
            )}
          </div>
        </div>

        {availableDays.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--border-hairline)] px-5 py-2.5">
            <button
              type="button"
              onClick={() => setSelectedDay('ALL')}
              className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                activeDayFilter === 'ALL'
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              전체
            </button>
            {availableDays.map((day) => {
              const active = activeDayFilter === day
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {day}
                </button>
              )
            })}
          </div>
        )}

        <ul className="divide-y divide-[var(--border-hairline)]">
          {filteredWords.length === 0 ? (
            <li className="px-5 py-12 text-center text-sm text-[var(--text-muted)]">
              {deckWords.length === 0
                ? '아직 등록된 단어가 없습니다. 왼쪽에서 직접 추가하거나 Gemini로 추출해 보세요.'
                : '검색 조건에 맞는 단어가 없습니다.'}
            </li>
          ) : (
            filteredWords.map((item, idx) => {
              const wrong = wrongRecords[item.id]
              const isEditing = editingId === item.id

              if (isEditing) {
                return (
                  <li key={item.id} className="bg-[var(--bg-raised)]/30 px-5 py-3">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        const ok = updateWord(
                          item.id,
                          editWord,
                          splitMeanings(editMeanings),
                        )
                        if (ok) setEditingId(null)
                      }}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={editWord}
                        onChange={(e) => setEditWord(e.target.value)}
                        aria-label="단어 수정"
                        className="h-8 w-36 rounded-md border border-[var(--border-strong)] bg-[var(--bg-deep)] px-2.5 text-sm text-[var(--text-primary)] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={editMeanings}
                        onChange={(e) => setEditMeanings(e.target.value)}
                        aria-label="뜻 수정"
                        className="h-8 min-w-[160px] flex-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-deep)] px-2.5 text-sm text-[var(--text-primary)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="저장"
                        className="btn-tactile flex h-8 w-8 items-center justify-center rounded-md bg-[var(--text-primary)] text-[#111112]"
                      >
                        <Check className="h-4 w-4" strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="취소"
                        className="btn-tactile flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <X className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </form>
                  </li>
                )
              }

              return (
                <li
                  key={item.id}
                  style={idx < 8 ? { animationDelay: `${idx * 28}ms` } : undefined}
                  className={`flex items-center justify-between gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-[var(--bg-raised)]/40 ${idx < 8 ? 'motion-stagger' : ''}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      {item.day && activeDayFilter === 'ALL' && (
                        <span className="font-mono-num rounded bg-[var(--bg-deep)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                          {item.day}
                        </span>
                      )}
                      <span className="text-[15px] font-medium text-[var(--text-primary)]">
                        {item.word}
                      </span>
                      <span className="text-sm text-[var(--text-secondary)]">
                        {item.meanings.join(', ')}
                      </span>
                      {wrong && (
                        <span className="font-mono-num text-[11px] text-[var(--negative)]">
                          오답 {wrong.wrongCount}회
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void speakText(item.word, 'en-US', 0.92)}
                      aria-label={`${item.word} 발음 듣기`}
                      className="btn-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
                    >
                      <Volume2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item.id)
                        setEditWord(item.word)
                        setEditMeanings(item.meanings.join(', '))
                      }}
                      aria-label={`${item.word} 수정`}
                      className="btn-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteWord(item.id)
                        gooseReact({
                          pose: 'curious',
                          bubble: '그건 이미 완벽히 외웠나 보네?',
                          speak: false,
                          resetAfterMs: 2600,
                        })
                      }}
                      aria-label={`${item.word} 삭제`}
                      className="btn-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--negative-soft)] hover:text-[var(--negative)]"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </li>
              )
            })
          )}
        </ul>
      </div>
      </div>
    </section>
  )
}
