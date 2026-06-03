/**
 * 이직 위험도 — 보고서 섹션 (게이지 + 큰 숫자 + 분석 요인).
 */
import { RadialBar, RadialBarChart, ResponsiveContainer, PolarAngleAxis } from 'recharts'
import CountUp from './CountUp'

interface RiskGaugeProps {
  data: {
    emp_id: number
    emp_name?: string
    risk_score: number
    risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | string
    factors: string[]
  }
  sectionNumber?: number
}

const LEVEL_COLOR: Record<string, string> = {
  LOW: '#1D9E75',
  MEDIUM: '#f59e0b',
  HIGH: '#dc2626',
}

const LEVEL_LABEL: Record<string, string> = {
  LOW: '낮음',
  MEDIUM: '주의',
  HIGH: '위험',
}

export default function RiskGauge({ data, sectionNumber = 2 }: RiskGaugeProps) {
  const percentage = Math.round((data.risk_score ?? 0) * 100)
  const color = LEVEL_COLOR[data.risk_level] ?? '#999'
  const levelLabel = LEVEL_LABEL[data.risk_level] ?? data.risk_level

  const chartData = [{ name: 'risk', value: percentage, fill: color }]

  return (
    <section>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 rounded-full" style={{ background: color }} />
        <div className="text-[11px] uppercase tracking-[0.18em] font-semibold" style={{ color }}>
          Section {sectionNumber} · Turnover Risk
        </div>
      </div>

      <div className="flex items-start gap-8">
        <div className="relative w-[220px] h-[220px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              innerRadius="68%"
              outerRadius="100%"
              data={chartData}
              startAngle={90}
              endAngle={-270}
            >
              <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
              <RadialBar
                background={{ fill: '#f3f4f6' }}
                dataKey="value"
                cornerRadius={20}
                animationDuration={1400}
                animationEasing="ease-out"
              />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <div className="text-[48px] font-bold leading-none" style={{ color }}>
              <CountUp to={percentage} duration={1400} />
              <span className="text-[24px] font-semibold ml-1">%</span>
            </div>
            <div className="text-[11px] text-gray-400 mt-1.5 tracking-wider">
              RISK SCORE
            </div>
          </div>
        </div>

        <div className="flex-1 pt-4">
          <div className="flex items-baseline gap-2 mb-3">
            <div className="text-[36px] font-bold" style={{ color }}>
              {levelLabel}
            </div>
            <div className="text-[13px] text-gray-500">위험 등급</div>
          </div>
          <div className="text-[10.5px] text-gray-400 uppercase tracking-wider mb-2 font-semibold">
            분석 요인
          </div>
          <ul className="space-y-1.5">
            {(data.factors ?? []).map((f, i) => (
              <li key={i} className="text-[13px] text-gray-700 flex gap-2">
                <span className="mt-1" style={{ color }}>▸</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
