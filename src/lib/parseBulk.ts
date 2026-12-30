export interface ParsedEntry {
  word: string
  meanings: string[]
}

export function splitMeanings(raw: string): string[] {
  return raw
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean)
}

/**
 * Parse bulk vocabulary lines.
 * Supports:
 *   word - 뜻1, 뜻2
 *   word<TAB>뜻1, 뜻2
 *   word, 뜻1, 뜻2
 *   word : 뜻1, 뜻2
 */
export function parseBulkInput(text: string): {
  entries: ParsedEntry[]
  skippedCount: number
} {
  const lines = text.split(/\r?\n/)
  const entries: ParsedEntry[] = []
  let skippedCount = 0

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) continue

    let word = ''
    let meaningPart = ''

    if (line.includes('\t')) {
      const idx = line.indexOf('\t')
      word = line.slice(0, idx).trim()
      meaningPart = line.slice(idx + 1).trim()
    } else if (/\s[-–—:]\s/.test(line)) {
      const match = line.match(/\s[-–—:]\s/)
      if (match && match.index !== undefined) {
        word = line.slice(0, match.index).trim()
        meaningPart = line.slice(match.index + match[0].length).trim()
      }
    } else if (line.includes(',')) {
      const idx = line.indexOf(',')
      word = line.slice(0, idx).trim()
      meaningPart = line.slice(idx + 1).trim()
    } else {
      skippedCount++
      continue
    }

    const meanings = splitMeanings(meaningPart)
    if (!word || meanings.length === 0) {
      skippedCount++
      continue
    }

    entries.push({ word, meanings })
  }

  return { entries, skippedCount }
}
