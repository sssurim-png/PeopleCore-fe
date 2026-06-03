/**
 * narrative 텍스트 안의 ```mermaid``` 블록을 찾아 MermaidBlock 으로 렌더하고,
 * 나머지 텍스트는 그대로 표시.
 */
import type { ReactNode } from 'react'
import MermaidBlock from './MermaidBlock'


export default function NarrativeRenderer({
  text,
  className = 'text-[14px] text-gray-700 whitespace-pre-wrap leading-relaxed',
}: {
  text: string
  className?: string
}) {
  if (!text) return null

  // 매 호출 fresh regex — module-scope 공유 시 lastIndex 누적 위험 방지
  const re = /```mermaid\s*\n([\s\S]*?)```/g
  const parts: ReactNode[] = []
  let lastIdx = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIdx) {
      const chunk = text.slice(lastIdx, match.index)
      if (chunk.trim()) {
        parts.push(
          <div key={`t-${key++}`} className={className}>
            {chunk}
          </div>
        )
      }
    }
    parts.push(<MermaidBlock key={`m-${key++}`} code={match[1]} />)
    lastIdx = match.index + match[0].length
  }
  // 마지막 mermaid 블록 뒤 텍스트
  if (lastIdx < text.length) {
    const tail = text.slice(lastIdx)
    if (tail.trim()) {
      parts.push(
        <div key={`t-${key++}`} className={className}>
          {tail}
        </div>
      )
    }
  }

  // mermaid 가 없었으면 전체를 단일 div 로
  if (parts.length === 0) {
    return <div className={className}>{text}</div>
  }

  return <>{parts}</>
}
