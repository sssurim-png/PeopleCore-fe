/**
 * 인사발령 타임라인 — 보고서 섹션.
 */
interface HrOrder {
  orderId?: number | null
  orderType?: string
  effectiveDate?: string
  status?: string
  detailChange?: unknown[]
  createAt?: string
}

interface HrHistoryTimelineProps {
  data: HrOrder[]
  sectionNumber?: number
}

const ORDER_TYPE_LABEL: Record<string, string> = {
  HIRE: '채용',
  TRANSFER: '부서이동',
  PROMOTION: '승진',
  DEMOTION: '강등',
  RESIGN: '퇴직',
}

const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  APPLIED: { label: '반영됨', color: 'text-[#1D9E75]' },
  SCHEDULED: { label: '예정', color: 'text-amber-600' },
  CANCELED: { label: '취소', color: 'text-gray-500' },
}

export default function HrHistoryTimeline({ data, sectionNumber = 3 }: HrHistoryTimelineProps) {
  const items = Array.isArray(data) ? data : []

  return (
    <section>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 bg-[#1D9E75] rounded-full" />
        <div className="text-[11px] text-[#1D9E75] uppercase tracking-[0.18em] font-semibold">
          Section {sectionNumber} · HR Timeline
        </div>
      </div>

      {items.length === 0 ? (
        <div className="text-[13px] text-gray-400 py-2">인사발령 이력이 없습니다.</div>
      ) : (
        <div className="relative pl-7">
          <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-[#eef0ef]" />
          <ul className="space-y-5">
            {items.map((order, i) => {
              const orderLabel = ORDER_TYPE_LABEL[order.orderType ?? ''] ?? order.orderType ?? '?'
              const statusInfo = STATUS_LABEL[order.status ?? ''] ?? null
              return (
                <li
                  key={i}
                  className="relative animate-[fadeIn_0.4s_ease-out]"
                  style={{ animationDelay: `${i * 100}ms`, animationFillMode: 'both' }}
                >
                  <div className="absolute -left-[22px] top-1 w-3.5 h-3.5 rounded-full bg-[#1D9E75] border-2 border-white shadow" />
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-[15px] font-semibold text-[#374151]">{orderLabel}</span>
                    {statusInfo && (
                      <span className={`text-[11px] font-medium ${statusInfo.color}`}>
                        ({statusInfo.label})
                      </span>
                    )}
                  </div>
                  <div className="text-[12px] text-gray-500">{order.effectiveDate ?? '-'}</div>
                  {Array.isArray(order.detailChange) && order.detailChange.length > 0 && (
                    <div className="mt-1.5 text-[11.5px] text-gray-600 bg-gray-50 px-2.5 py-1.5 rounded">
                      {order.detailChange.map((c, j) => (
                        <div key={j}>{JSON.stringify(c)}</div>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
