import type { BanterCategory } from '../types'

const FAST_CORRECT = [
  '오 바로 나왔네!',
  '완벽해!',
  '나이스, 다음!',
]

const NORMAL_CORRECT = [
  '좋았어, 다음!',
  '맞았어, 이대로 쭉 가자!',
  '오 잘 아네!',
]

const SLOW_CORRECT = [
  '고민 좀 했네? 그래도 맞았어!',
  '아슬아슬했다!',
]

const SIMILAR = [
  '거의 비슷해! 다시 말해볼래?',
  '거의 다 왔는데 살짝 아쉽다',
]

function pickRandom(lines: string[]): string {
  return lines[Math.floor(Math.random() * lines.length)]
}

export function buildBanter(params: {
  verdict: 'exact' | 'similar' | 'wrong'
  elapsedMs: number
  currentTries: number // 0 = first miss, >=1 = second miss
  initials: string
  answerText: string
  hintLabel?: '초성' | '첫 글자'
}): { category: BanterCategory; text: string } {
  const {
    verdict,
    elapsedMs,
    currentTries,
    initials,
    answerText,
    hintLabel = '초성',
  } = params

  if (verdict === 'exact') {
    if (elapsedMs <= 1500) {
      return { category: 'fast_correct', text: pickRandom(FAST_CORRECT) }
    }
    if (elapsedMs >= 3000) {
      return { category: 'slow_correct', text: pickRandom(SLOW_CORRECT) }
    }
    return { category: 'normal_correct', text: pickRandom(NORMAL_CORRECT) }
  }

  if (verdict === 'similar') {
    return { category: 'similar', text: pickRandom(SIMILAR) }
  }

  // Wrong answer
  if (currentTries === 0) {
    const particle = hintLabel === '초성' ? '은' : '는'
    return {
      category: 'wrong_first',
      text: `아니아니 그게 아니지. ${hintLabel}${particle} ${initials}야. 다시 해봐!`,
    }
  }

  return {
    category: 'wrong_second',
    text: `아쉽다, 정답은 '${answerText}'이야. 이따 다시 물어본다?`,
  }
}
