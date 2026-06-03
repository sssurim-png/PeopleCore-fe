/**
 * I-12 종합 보고서 — section_5_priorities 패널.
 *
 * level 1 = 즉시 시정 (red)
 * level 2 = 면담·분산 (amber)
 * level 3 = 검토 (blue)
 */

interface Priority {
  level: number
  category: string
  summary: string
  details?: unknown[]
}

const LEVEL_META: Record<number, { label: string; tone: string; bullet: string }> = {
  1: {
    label: '즉시 시정',
    tone: 'border-red-100 bg-red-50/70',
    bullet: 'bg-red-400',
  },
  2: {
    label: '면담·분산',
    tone: 'border-amber-100 bg-amber-50/70',
    bullet: 'bg-amber-400',
  },
  3: {
    label: '검토',
    tone: 'border-blue-100 bg-blue-50/70',
    bullet: 'bg-blue-400',
  },
}


export default function PrioritiesPanel({ priorities }: { priorities: Priority[] | undefined }) {
  if (!priorities || priorities.length === 0) return null

  return (
    <div className="px-10 py-6 border-b border-[#eef0ef]">
      <div className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold mb-3">
        HR 검토 우선순위
      </div>
      <div className="space-y-2.5">
        {priorities.map((p, i) => {
          const meta = LEVEL_META[p.level] ?? LEVEL_META[3]
          return (
            <div
              key={i}
              className={`rounded-xl border ${meta.tone} px-5 py-3.5 flex items-start gap-3`}
            >
              <div className={`flex-shrink-0 mt-0.5 w-7 h-7 ${meta.bullet} text-white text-[12px] font-bold rounded-full flex items-center justify-center`}>
                {p.level}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold tracking-wider uppercase text-gray-500">
                    {meta.label}
                  </span>
                  <span className="text-[14px] font-bold text-gray-800">
                    {p.category}
                  </span>
                  {p.details && p.details.length > 0 && (
                    <span className="text-[11px] text-gray-500">
                      · 관련 항목 {p.details.length}건
                    </span>
                  )}
                </div>
                <div className="text-[12px] text-gray-700 leading-relaxed">
                  {p.summary}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
