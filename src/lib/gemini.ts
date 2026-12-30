export interface ExtractedWord {
  word: string
  meanings: string[]
}

const EXTRACT_PROMPT = `다음 자료에서 암기할 영어 단어와 한국어 뜻을 추출해줘.
반드시 JSON 배열 형식으로만 응답해.
각 항목은 {"word": "영어단어", "meanings": ["한국어뜻1", "한국어뜻2"]} 형식이어야 해.
- 핵심 영어 단어/숙어만 중복 없이 깔끔하게 추출해줘.
- 뜻은 한국어 1~3개로 간결하게 정리해줘.
- 마크다운 설명 없이 JSON 배열만 반환해.`

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result ?? '')
      const commaIdx = result.indexOf(',')
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result
      resolve({
        base64,
        mimeType: file.type || 'image/jpeg',
      })
    }
    reader.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'))
    reader.readAsDataURL(file)
  })
}

function parseJsonResponse(rawText: string): ExtractedWord[] {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  const parsed = JSON.parse(cleaned) as unknown
  if (!Array.isArray(parsed)) {
    throw new Error('Gemini 응답이 JSON 배열 형식이 아닙니다.')
  }

  const results: ExtractedWord[] = []
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const word = typeof rec.word === 'string' ? rec.word.trim() : ''
    let meanings: string[] = []

    if (Array.isArray(rec.meanings)) {
      meanings = rec.meanings
        .filter((m): m is string => typeof m === 'string')
        .map((m) => m.trim())
        .filter(Boolean)
    } else if (typeof rec.meaning === 'string') {
      meanings = rec.meaning
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean)
    } else if (typeof rec.meanings === 'string') {
      meanings = rec.meanings
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean)
    }

    if (word && meanings.length > 0) {
      results.push({ word, meanings })
    }
  }

  return results
}

export async function extractWordsWithGemini(params: {
  apiKey: string
  model?: string
  text?: string
  imageFile?: File | null
}): Promise<ExtractedWord[]> {
  const apiKey = params.apiKey.trim()
  if (!apiKey) {
    throw new Error('설정 탭에서 Gemini API 키를 먼저 입력해 주세요.')
  }

  const model = (params.model || 'gemini-3.5-flash-lite').trim()
  const parts: Array<Record<string, unknown>> = [{ text: EXTRACT_PROMPT }]

  if (params.text?.trim()) {
    parts.push({ text: `\n\n[입력 텍스트]\n${params.text.trim()}` })
  }

  if (params.imageFile) {
    const { base64, mimeType } = await fileToBase64(params.imageFile)
    parts.push({
      inlineData: {
        mimeType,
        data: base64,
      },
    })
  }

  if (parts.length === 1) {
    throw new Error('추출할 텍스트나 이미지를 입력해 주세요.')
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent?key=${encodeURIComponent(apiKey)}`

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  })

  if (!response.ok) {
    let message = `Gemini API 요청 실패 (${response.status})`
    try {
      const errJson = (await response.json()) as {
        error?: { message?: string }
      }
      if (errJson?.error?.message) {
        message = errJson.error.message
      }
    } catch {
      // keep default message
    }
    throw new Error(message)
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> }
    }>
  }

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  if (!rawText) {
    throw new Error('Gemini API로부터 빈 응답을 받았습니다.')
  }

  const extracted = parseJsonResponse(rawText)
  if (extracted.length === 0) {
    throw new Error('추출된 단어가 없습니다. 입력 내용을 확인해 주세요.')
  }

  return extracted
}
