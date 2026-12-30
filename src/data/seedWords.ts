import type { VocabWord } from '../types'

const now = Date.now()

export const SEED_WORDS: VocabWord[] = [
  { id: 'seed-1', word: 'serendipity', meanings: ['우연한 행운', '뜻밖의 행운'], createdAt: now - 10000 },
  { id: 'seed-2', word: 'resilient', meanings: ['회복력 있는', '탄력 있는', '강인한'], createdAt: now - 9000 },
  { id: 'seed-3', word: 'eloquent', meanings: ['유창한', '설득력 있는', '웅변의'], createdAt: now - 8000 },
  { id: 'seed-4', word: 'pragmatic', meanings: ['실용적인', '현실적인'], createdAt: now - 7000 },
  { id: 'seed-5', word: 'ubiquitous', meanings: ['어디에나 있는', '편재하는'], createdAt: now - 6000 },
  { id: 'seed-6', word: 'ambiguous', meanings: ['모호한', '애매한'], createdAt: now - 5000 },
  { id: 'seed-7', word: 'meticulous', meanings: ['꼼꼼한', '세심한', '치밀한'], createdAt: now - 4000 },
  { id: 'seed-8', word: 'candid', meanings: ['솔직한', '숨김없는'], createdAt: now - 3000 },
  { id: 'seed-9', word: 'ephemeral', meanings: ['일시적인', '덧없는', '짧은'], createdAt: now - 2000 },
  { id: 'seed-10', word: 'coherent', meanings: ['일관성 있는', '논리적인', '명확한'], createdAt: now - 1000 },
]
