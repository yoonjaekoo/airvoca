import { useEffect, useState } from 'react'
import { Check, Download, Eye, EyeOff, KeyRound, Trash2, Volume2 } from 'lucide-react'
import { preloadLocalStt } from '../lib/localStt'
import {
  getVoicesReady,
  isKoreanVoice,
  pickEdgeVoice,
  setPreferredVoiceNames,
  speakText,
} from '../lib/speech'
import { useGooseStore } from '../store/useGooseStore'
import { useVocaStore } from '../store/useVocaStore'
import type { SessionMode } from '../types'

const MODE_LABEL: Record<SessionMode, string> = {
  today20: '오늘의 20단어',
  all: '전체 단어장',
  wrong: '오답만',
}

function formatDateTime(ts: number): string {
  return new Date(ts).toLocaleString('ko-KR', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function SettingsView() {
  const geminiApiKey = useVocaStore((s) => s.geminiApiKey)
  const geminiModel = useVocaStore((s) => s.geminiModel)
  const sessionHistory = useVocaStore((s) => s.sessionHistory)
  const setGeminiApiKey = useVocaStore((s) => s.setGeminiApiKey)
  const setGeminiModel = useVocaStore((s) => s.setGeminiModel)
  const clearSessionHistory = useVocaStore((s) => s.clearSessionHistory)
  const gooseReact = useGooseStore((s) => s.react)

  const [keyDraft, setKeyDraft] = useState(geminiApiKey)
  const [modelDraft, setModelDraft] = useState(geminiModel)
  const [showKey, setShowKey] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)

  const [koVoices, setKoVoices] = useState<SpeechSynthesisVoice[]>([])
  const [selectedKoVoice, setSelectedKoVoice] = useState('')

  const [sttStatus, setSttStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [sttProgress, setSttProgress] = useState(0)
  const [sttFile, setSttFile] = useState('')
  const [sttError, setSttError] = useState<string | null>(null)

  const handleDownloadWhisper = async () => {
    setSttStatus('loading')
    setSttError(null)
    setSttProgress(0)
    try {
      await preloadLocalStt((p) => {
        if (typeof p.progress === 'number') {
          setSttProgress(Math.round(p.progress))
        }
        if (p.file) setSttFile(p.file)
      })
      setSttStatus('ready')
      setSttProgress(100)
      gooseReact({
        pose: 'calm',
        bubble: '로컬 Whisper 모델 설치 완료!',
        speak: false,
        resetAfterMs: 2600,
      })
    } catch (err) {
      setSttStatus('error')
      setSttError(err instanceof Error ? err.message : '모델 다운로드에 실패했습니다.')
    }
  }

  useEffect(() => {
    let active = true
    void getVoicesReady().then((voices) => {
      if (!active) return
      const ko = voices.filter(isKoreanVoice)
      setKoVoices(ko)
      const best = pickEdgeVoice(voices, 'ko-KR')
      if (best) setSelectedKoVoice(best.name)
    })
    return () => {
      active = false
    }
  }, [])

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setGeminiApiKey(keyDraft)
    setGeminiModel(modelDraft)
    setSavedNotice(true)
    gooseReact({
      pose: 'calm',
      bubble: '설정 저장 완료!',
      speak: false,
      resetAfterMs: 2400,
    })
    window.setTimeout(() => setSavedNotice(false), 2000)
  }

  const handleClearKey = () => {
    setKeyDraft('')
    setGeminiApiKey('')
  }

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      {/* Gemini API settings */}
      <form
        onSubmit={handleSave}
        style={{ animationDelay: '0ms' }}
        className="motion-stagger rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-raised)] text-[var(--accent)]">
            <KeyRound className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Gemini API 설정
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              단어장 사진이나 문장에서 단어를 추출할 때만 사용합니다. 입력한 API 키는 외부 서버가 아닌 이 브라우저의 localStorage에만 저장됩니다.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-[var(--text-secondary)]">
              Gemini API 키
            </span>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  placeholder="AIza..."
                  autoComplete="off"
                  spellCheck={false}
                  className="font-mono-num h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-deep)] pr-10 pl-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'API 키 숨기기' : 'API 키 보기'}
                  className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
                >
                  {showKey ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
              {keyDraft && (
                <button
                  type="button"
                  onClick={handleClearKey}
                  aria-label="API 키 삭제"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--negative-soft)] hover:text-[var(--negative)]"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                </button>
              )}
            </div>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-[var(--text-secondary)]">
              모델 이름
            </span>
            <select
              value={modelDraft}
              onChange={(e) => setModelDraft(e.target.value)}
              className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-deep)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            >
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (권장)</option>
              <option value="gemini-2.5-flash">gemini-2.5-flash</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro</option>
            </select>
          </label>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[var(--text-muted)]">
              현재 상태:{' '}
              <span
                className={
                  geminiApiKey ? 'text-[var(--positive)]' : 'text-[var(--text-secondary)]'
                }
              >
                {geminiApiKey ? '키 저장됨' : '미설정'}
              </span>
            </span>

            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--text-primary)] px-4 text-xs font-medium text-[#111112] transition-opacity duration-150 hover:opacity-90 active:scale-[0.98]"
            >
              {savedNotice && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
              {savedNotice ? '저장됨' : '저장'}
            </button>
          </div>
        </div>
      </form>

      {/* Edge TTS Korean Voice info & preview */}
      <div
        style={{ animationDelay: '55ms' }}
        className="motion-stagger rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              한국어 Edge TTS 음성
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Microsoft Edge의 <code className="text-[var(--text-secondary)]">Online (Natural)</code> 한국어 음성(SunHi/InJoon 등)을 최우선으로 선택합니다. 다른 브라우저에서는 사용 가능한 기본 한국어 음성으로 재생됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              gooseReact({
                pose: 'talk',
                bubble: '오 바로 나왔네! 초성은 ㄱ, ㄴ이야.',
                speak: true,
                speakDurationSec: 2.8,
                resetAfterMs: 3400,
              })
              void speakText('오 바로 나왔네! 초성은 기역, 니은이야.', 'ko-KR', 1.0)
            }}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-raised-hover)]"
          >
            <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            미리듣기
          </button>
        </div>

        <div className="mt-4">
          {koVoices.length > 0 ? (
            <select
              value={selectedKoVoice}
              onChange={(e) => {
                setSelectedKoVoice(e.target.value)
                setPreferredVoiceNames(e.target.value, undefined)
              }}
              aria-label="한국어 TTS 음성 선택"
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-deep)] px-3 py-0 text-sm leading-normal text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            >
              {koVoices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              감지된 한국어 음성이 없습니다. Microsoft Edge 브라우저에서 열어 주세요.
            </p>
          )}
        </div>
      </div>

      {/* Local Whisper STT model install */}
      <div
        style={{ animationDelay: '85ms' }}
        className="motion-stagger rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              로컬 음성인식 모델 (Whisper)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              기기 내에서 오프라인으로 영어/한국어 음성을 인식하는 양자화 모델(<code className="text-[var(--text-secondary)]">whisper-tiny · q8</code>, 약 40MB)입니다. 최초 1회 다운로드 후 브라우저 캐시에 저장됩니다.
            </p>
          </div>
          <button
            type="button"
            disabled={sttStatus === 'loading'}
            onClick={() => void handleDownloadWhisper()}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-raised)] px-3 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-raised-hover)] disabled:opacity-60"
          >
            {sttStatus === 'ready' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} />
                설치됨
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                {sttStatus === 'loading' ? `설치 중 ${sttProgress}%` : '모델 설치'}
              </>
            )}
          </button>
        </div>

        {sttStatus === 'loading' && (
          <div className="mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-deep)]">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-200"
                style={{ width: `${Math.max(4, sttProgress)}%` }}
              />
            </div>
            {sttFile && (
              <p className="mt-1.5 truncate font-mono-num text-[11px] text-[var(--text-muted)]">
                {sttFile}
              </p>
            )}
          </div>
        )}

        {sttStatus === 'error' && sttError && (
          <p className="mt-3 text-xs text-rose-400">{sttError}</p>
        )}
      </div>

      {/* Session history */}
      <div
        style={{ animationDelay: '110ms' }}
        className="motion-stagger rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              학습 세션 기록
            </h2>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              {sessionHistory.length}
            </span>
          </div>
          {sessionHistory.length > 0 && (
            <button
              type="button"
              onClick={clearSessionHistory}
              className="h-8 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
            >
              기록 비우기
            </button>
          )}
        </div>

        {sessionHistory.length === 0 ? (
          <p className="px-5 py-10 text-center text-xs text-[var(--text-muted)] sm:px-6">
            아직 완료한 학습 세션이 없습니다.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)]">
            {sessionHistory.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs sm:px-6"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    {MODE_LABEL[item.mode]}
                  </span>
                  <span className="font-mono-num text-[var(--text-muted)]">
                    {formatDateTime(item.finishedAt)}
                  </span>
                </div>
                <div className="font-mono-num flex items-center gap-4 text-[var(--text-secondary)]">
                  <span>{item.totalWords}단어</span>
                  <span>정답률 {item.accuracy}%</span>
                  <span>최고 콤보 {item.bestCombo}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
