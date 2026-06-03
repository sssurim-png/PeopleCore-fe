/**
 * 분석 결과 헤드라인 카드.
 *
 * 보고서 첫 화면 — 표보다 먼저 핵심 지표를 강조해 사용자가
 * "이 결과로 무얼 봐야 하나?" 를 즉시 잡도록.
 */
import type { InsightCard, Tone } from './insightCardsBuilder'


const TONE_STYLE: Record<Tone, { card: string; value: string; label: string; pill: string }> = {
  red: {
    card: 'border-red-100 bg-red-50/70',
    value: 'text-red-700',
    label: 'text-red-900',
    pill: 'bg-red-100 text-red-700',
  },
  amber: {
    card: 'border-amber-100 bg-amber-50/70',
    value: 'text-amber-700',
    label: 'text-amber-900',
    pill: 'bg-amber-100 text-amber-700',
  },
  blue: {
    card: 'border-blue-100 bg-blue-50/70',
    value: 'text-blue-700',
    label: 'text-blue-900',
    pill: 'bg-blue-100 text-blue-700',
  },
  emerald: {
    card: 'border-emerald-100 bg-emerald-50/70',
    value: 'text-emerald-700',
    label: 'text-emerald-900',
    pill: 'bg-emerald-100 text-emerald-700',
  },
  gray: {
    card: 'border-gray-100 bg-gray-50/70',
    value: 'text-gray-700',
    label: 'text-gray-900',
    pill: 'bg-gray-200 text-gray-700',
  },
}


export default function InsightCards({ cards }: { cards: InsightCard[] }) {
  if (!cards || cards.length === 0) return null

  return (
    <div className="px-10 py-6 border-b border-[#eef0ef] bg-[#fafdfb]">
      <div className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold mb-3">
        핵심 지표
      </div>
      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns: `repeat(auto-fit, minmax(150px, 1fr))`,
        }}
      >
        {cards.map((c, i) => {
          const t = TONE_STYLE[c.tone]
          return (
            <div
              key={i}
              className={`rounded-xl border ${t.card} px-4 py-3 transition-shadow hover:shadow-sm`}
            >
              <div className={`text-[11px] font-medium ${t.label} mb-1.5`}>
                {c.label}
              </div>
              <div className="flex items-baseline gap-1">
                <span className={`text-[28px] font-bold tabular-nums ${t.value}`}>
                  {typeof c.value === 'number' ? c.value.toLocaleString('ko-KR') : c.value}
                </span>
                {c.unit && (
                  <span className={`text-[12px] ${t.value} opacity-70`}>{c.unit}</span>
                )}
              </div>
              {c.hint && (
                <div className="text-[11px] text-gray-500 mt-1.5 leading-snug">{c.hint}</div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
