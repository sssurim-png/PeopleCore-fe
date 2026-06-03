/**
 * 평가 등급 분포 — 보고서 섹션.
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

interface EvalChartProps {
  distribution?: Record<string, number> | null
  totalPeers?: number
  message?: string
  sectionNumber?: number
}

const GRADE_ORDER = ['S', 'A', 'B', 'C', 'D']
const GRADE_COLOR: Record<string, string> = {
  S: '#1D9E75',
  A: '#22c55e',
  B: '#3b82f6',
  C: '#f59e0b',
  D: '#dc2626',
}

export default function EvalChart({
  distribution,
  totalPeers,
  message,
  sectionNumber = 4,
}: EvalChartProps) {
  const chartData = distribution
    ? GRADE_ORDER.filter((g) => distribution[g] !== undefined).map((g) => ({
        grade: g,
        count: distribution[g],
        fill: GRADE_COLOR[g],
      }))
    : []

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 bg-[#1D9E75] rounded-full" />
          <div className="text-[11px] text-[#1D9E75] uppercase tracking-[0.18em] font-semibold">
            Section {sectionNumber} · Performance Distribution
          </div>
        </div>
        {totalPeers !== undefined && totalPeers > 0 && (
          <div className="text-[11px] text-gray-500">총 {totalPeers}명</div>
        )}
      </div>

      {chartData.length === 0 ? (
        <div className="text-[13px] text-gray-400 py-3">
          📊 {message ?? '평가 데이터가 없습니다.'}
        </div>
      ) : (
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0ef" />
              <XAxis dataKey="grade" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8 }}
                formatter={(v: number) => [`${v}명`, '인원']}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} animationDuration={900} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}
