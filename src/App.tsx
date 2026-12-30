import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GooseCompanion } from './components/GooseCompanion'
import { HomeView } from './components/HomeView'
import { ManageView } from './components/ManageView'
import { OralTestView } from './components/OralTestView'
import { SettingsView } from './components/SettingsView'
import { useVocaStore } from './store/useVocaStore'
import type { AppTab, SessionMode } from './types'

function BrandMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="2" y="6" width="2.2" height="6" rx="1.1" fill="#85858b" />
      <rect x="6" y="3" width="2.2" height="12" rx="1.1" fill="#e08a3c" />
      <rect x="10" y="5" width="2.2" height="8" rx="1.1" fill="#ededed" />
      <rect x="14" y="7" width="2.2" height="4" rx="1.1" fill="#85858b" />
    </svg>
  )
}

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home')
  const wordsCount = useVocaStore((s) => s.words.length)
  const hasApiKey = useVocaStore((s) => Boolean(s.geminiApiKey))
  const startSession = useVocaStore((s) => s.startSession)

  const tabs: { id: AppTab; label: string; meta?: string }[] = [
    { id: 'home', label: '홈' },
    { id: 'test', label: '테스트' },
    { id: 'vocab', label: '단어장', meta: String(wordsCount) },
    { id: 'settings', label: '설정', meta: hasApiKey ? 'ON' : undefined },
  ]

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [sliderStyle, setSliderStyle] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  })

  const measureSlider = useCallback(() => {
    const el = tabRefs.current[activeTab]
    if (!el) return
    setSliderStyle({ left: el.offsetLeft, width: el.offsetWidth })
  }, [activeTab])

  useLayoutEffect(() => {
    measureSlider()
  }, [measureSlider, wordsCount, hasApiKey])

  useEffect(() => {
    window.addEventListener('resize', measureSlider)
    return () => window.removeEventListener('resize', measureSlider)
  }, [measureSlider])

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab)
    window.scrollTo({ top: 0 })
  }

  const handleStartFromHome = (mode: SessionMode, day?: string) => {
    const ok = startSession(mode, day)
    if (ok) {
      handleSelectTab('test')
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Top header */}
      <header className="sticky top-0 z-10 border-b border-[var(--border-hairline)] bg-[var(--bg-page)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="btn-tactile flex items-center gap-2.5 text-left"
          >
            <BrandMark />
            <span className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
              AirVoca
            </span>
          </button>

          <nav
            role="tablist"
            aria-label="주요 메뉴"
            className="relative flex h-full items-stretch gap-1 sm:gap-2"
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  ref={(node) => {
                    tabRefs.current[tab.id] = node
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={selected}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`btn-tactile relative flex shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium whitespace-nowrap focus-visible:outline-offset-[-4px] sm:px-3 ${
                    selected
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.meta && (
                    <span
                      className={`font-mono-num text-[11px] transition-colors duration-200 ${
                        tab.id === 'settings'
                          ? 'text-[var(--positive)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {tab.meta}
                    </span>
                  )}
                </button>
              )
            })}

            {/* Gliding spring active tab underline */}
            <span
              aria-hidden="true"
              className="tab-slider"
              style={{
                width: sliderStyle.width,
                transform: `translateX(${sliderStyle.left}px)`,
                opacity: sliderStyle.width > 0 ? 1 : 0,
              }}
            />
          </nav>
        </div>
      </header>

      {/* Main content area */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-5 sm:px-6 sm:py-7">
        <div
          role="tabpanel"
          aria-labelledby="tab-home"
          hidden={activeTab !== 'home'}
        >
          {activeTab === 'home' && (
            <div className="motion-view-enter">
              <HomeView
                onStartMode={handleStartFromHome}
                onResumeTest={() => handleSelectTab('test')}
                onGoToVocab={() => handleSelectTab('vocab')}
              />
            </div>
          )}
        </div>

        <div
          role="tabpanel"
          aria-labelledby="tab-test"
          hidden={activeTab !== 'test'}
          className={activeTab === 'test' ? 'motion-view-enter' : ''}
        >
          <OralTestView
            onGoToVocab={() => handleSelectTab('vocab')}
            isActive={activeTab === 'test'}
          />
        </div>

        <div
          role="tabpanel"
          aria-labelledby="tab-vocab"
          hidden={activeTab !== 'vocab'}
        >
          {activeTab === 'vocab' && (
            <div className="motion-view-enter">
              <ManageView
                onOpenSettings={() => handleSelectTab('settings')}
                onStartTest={handleStartFromHome}
              />
            </div>
          )}
        </div>

        <div
          role="tabpanel"
          aria-labelledby="tab-settings"
          hidden={activeTab !== 'settings'}
        >
          {activeTab === 'settings' && (
            <div className="motion-view-enter">
              <SettingsView />
            </div>
          )}
        </div>
      </main>

      <GooseCompanion />
    </div>
  )
}

export default App
