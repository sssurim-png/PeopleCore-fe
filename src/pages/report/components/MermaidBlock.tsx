/**
 * narrative 안의 ```mermaid``` 블록을 SVG 다이어그램으로 렌더.
 *
 * BE 가 explain 응답에서 RAG 청크의 mermaid 코드를 보존해 내려줌 →
 * 이 컴포넌트가 mermaid.render() 로 SVG 그려 표시.
 */
import { useEffect, useRef, useState } from 'react'
import mermaid from 'mermaid'

mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Pretendard", "Apple SD Gothic Neo", sans-serif',
  flowchart: {
    htmlLabels: true,
    curve: 'basis',
    padding: 16,
  },
})


export default function MermaidBlock({ code }: { code: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)
  // 안정적 id (마운트 1회)
  const [id] = useState(() => `mer-${Math.random().toString(36).slice(2, 10)}`)

  useEffect(() => {
    if (!ref.current) return
    let cancelled = false
    // 새 code 들어오면 직전 에러 초기화 (비동기 시도 시작)
    if (error !== null) setError(null)
    mermaid
      .render(id, code.trim())
      .then(({ svg }) => {
        if (!cancelled && ref.current) {
          ref.current.innerHTML = svg
        }
      })
      .catch((e) => {
        if (!cancelled) {
          console.error('mermaid render error:', e)
          setError(String(e?.message || e))
        }
      })
    return () => {
      cancelled = true
    }
    // error 는 의도적으로 deps 제외 — code/id 변경 시에만 새 렌더 시도
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, id])

  if (error) {
    return (
      <div className="my-4 bg-amber-50 border border-amber-100 rounded-lg p-4 text-[12px] text-amber-800">
        <div className="font-semibold mb-1">⚠ 다이어그램 렌더 실패</div>
        <div className="text-[11px] opacity-80 mb-2">{error}</div>
        <pre className="text-[11px] font-mono bg-white p-2 rounded border border-amber-100 overflow-x-auto">{code}</pre>
      </div>
    )
  }

  return (
    <div className="my-5 bg-white rounded-xl border border-[#f0f3f1] p-5 overflow-x-auto">
      <div ref={ref} className="flex justify-center" />
    </div>
  )
}
