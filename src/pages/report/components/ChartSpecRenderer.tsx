/**
 * 분석 서비스의 chart_specs 를 Recharts 로 렌더.
 *
 * 지원 타입: bar, line, pie, doughnut
 * 옵션: stacked (스택 막대), horizontal (가로 막대),
 *       per-dataset color, per-point color, subtitle
 */
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import type { ChartSpec, ChartDataset } from '../../../api/report'


const PALETTE = [
  '#1D9E75', '#178a65', '#7DBFA0', '#9BD4B5',
  '#B8E0C9', '#D9EFE3', '#EF4444', '#F59E0B',
  '#3B82F6', '#8B5CF6',
]

// 의미 색상 — 라벨이 정확히 매칭되면 우선 적용
const SEMANTIC_COLOR: Record<string, string> = {
  정상: '#10B981',
  주의: '#F59E0B',
  위험: '#EF4444',
  '데이터 없음': '#9CA3AF',
  강함: '#DC2626',
  중간: '#F59E0B',
  단일: '#3B82F6',
}


export default function ChartSpecRenderer({ spec }: { spec: ChartSpec }) {
  if (!spec || !spec.datasets || spec.datasets.length === 0) return null

  const isPie = spec.type === 'pie' || spec.type === 'doughnut'

  // 의미 없는 차트는 아예 렌더하지 않음.
  if (isPie) {
    const points = (spec.datasets[0]?.data ?? []) as { label: string; value: number }[]
    if (!points || points.length < 2) return null
    if (points.every(p => !p.value)) return null
  } else {
    // bar / line — 모든 dataset 의 모든 포인트 합산이 0 또는 비어있으면 스킵
    let total = 0
    let count = 0
    spec.datasets.forEach(ds => {
      (ds.data as { x: string; y: number }[]).forEach(d => {
        const y = Number(d.y) || 0
        total += Math.abs(y)
        count += 1
      })
    })
    if (count === 0 || total === 0) return null
  }

  return (
    <div className="bg-white rounded-xl border border-[#f3f4f3] p-5">
      <header className="mb-3">
        <h3 className="text-[14px] font-semibold text-gray-800">{spec.title}</h3>
        {spec.subtitle && (
          <p className="text-[11px] text-gray-500 mt-1 leading-snug">{spec.subtitle}</p>
        )}
      </header>
      <ResponsiveContainer width="100%" height={300}>
        {isPie ? renderPie(spec) : renderBarOrLine(spec)}
      </ResponsiveContainer>
      {spec.y_label && (
        <div className="text-[10px] text-gray-400 mt-2 text-right">단위: {spec.y_label}</div>
      )}
    </div>
  )
}


function colorFor(label: string, idx: number, fallback?: string): string {
  if (SEMANTIC_COLOR[label]) return SEMANTIC_COLOR[label]
  if (fallback) return fallback
  return PALETTE[idx % PALETTE.length]
}


function renderPie(spec: ChartSpec) {
  const data = spec.datasets[0]?.data ?? []
  const isDoughnut = spec.type === 'doughnut'
  const pieData = (data as { label: string; value: number; color?: string }[]).map((d, i) => ({
    name: d.label,
    value: d.value,
    fill: d.color ?? colorFor(d.label, i),
  }))

  return (
    <PieChart>
      <Pie
        data={pieData}
        dataKey="value"
        nameKey="name"
        cx="50%"
        cy="50%"
        innerRadius={isDoughnut ? 55 : 0}
        outerRadius={100}
        paddingAngle={isDoughnut ? 2 : 0}
        label={(entry: unknown) => {
          const e = entry as { name: string; value: number }
          return `${e.name} (${e.value})`
        }}
      >
        {pieData.map((entry, idx) => (
          <Cell key={`cell-${idx}`} fill={entry.fill} />
        ))}
      </Pie>
      <Tooltip
        contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #eef0ef' }}
      />
      <Legend wrapperStyle={{ fontSize: 11 }} />
    </PieChart>
  )
}


function renderBarOrLine(spec: ChartSpec) {
  // 모든 dataset 합쳐 wide-format 변환
  const xValues: string[] = []
  const seen = new Set<string>()
  spec.datasets.forEach(ds => {
    ;(ds.data as { x: string; y: number }[]).forEach(d => {
      if (!seen.has(d.x)) {
        xValues.push(d.x)
        seen.add(d.x)
      }
    })
  })

  // 포인트별 색상이 있으면 컬러 맵을 따로 보관 (단일 dataset 가정)
  const pointColors: Record<string, string> = {}
  if (spec.datasets.length === 1) {
    ;(spec.datasets[0].data as { x: string; y: number; color?: string }[]).forEach(p => {
      if (p.color) pointColors[p.x] = p.color
    })
  }

  const merged = xValues.map(x => {
    const row: Record<string, string | number> = { x }
    spec.datasets.forEach(ds => {
      const point = (ds.data as { x: string; y: number }[]).find(d => d.x === x)
      row[ds.label] = point?.y ?? 0
    })
    return row
  })

  const isBar = spec.type === 'bar'
  const isHorizontal = !!spec.horizontal && isBar
  const ChartCmp = isBar ? BarChart : LineChart

  // 가로 막대용 마진/축 변경
  const chartProps = isHorizontal
    ? { data: merged, layout: 'vertical' as const, margin: { left: 80, right: 20, top: 5, bottom: 5 } }
    : { data: merged, margin: { left: 5, right: 5, top: 5, bottom: 25 } }

  const xAxisProps = isHorizontal
    ? { type: 'number' as const, tick: { fontSize: 11, fill: '#6b7280' } }
    : {
        dataKey: 'x',
        type: 'category' as const,
        tick: { fontSize: 11, fill: '#6b7280' },
        interval: 0,
        angle: merged.length > 6 ? -25 : 0,
        textAnchor: merged.length > 6 ? ('end' as const) : ('middle' as const),
        height: merged.length > 6 ? 60 : 30,
      }
  const yAxisProps = isHorizontal
    ? { dataKey: 'x', type: 'category' as const, tick: { fontSize: 11, fill: '#6b7280' }, width: 130 }
    : { type: 'number' as const, tick: { fontSize: 11, fill: '#6b7280' } }

  return (
    <ChartCmp {...chartProps}>
      <CartesianGrid strokeDasharray="3 3" stroke="#eef0ef" />
      <XAxis {...xAxisProps} />
      <YAxis {...yAxisProps} />
      <Tooltip
        contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #eef0ef' }}
        cursor={{ fill: 'rgba(29,158,117,0.08)' }}
      />
      <Legend wrapperStyle={{ fontSize: 11 }} />
      {spec.datasets.map((ds: ChartDataset, i) => {
        const color = ds.color ?? colorFor(ds.label, i)
        if (ds.type === 'line' || (!isBar && !ds.type)) {
          return (
            <Line
              key={ds.label}
              type="monotone"
              dataKey={ds.label}
              stroke={color}
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          )
        }
        // 단일 dataset 에서 point.color 가 있으면 점별 색상
        if (
          spec.datasets.length === 1 &&
          Object.keys(pointColors).length > 0
        ) {
          return (
            <Bar
              key={ds.label}
              dataKey={ds.label}
              radius={isHorizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
              stackId={spec.stacked ? 'a' : undefined}
            >
              {merged.map((row, idx) => (
                <Cell key={`c-${idx}`} fill={pointColors[row.x as string] ?? color} />
              ))}
            </Bar>
          )
        }
        return (
          <Bar
            key={ds.label}
            dataKey={ds.label}
            fill={color}
            radius={isHorizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
            stackId={spec.stacked ? 'a' : undefined}
          />
        )
      })}
    </ChartCmp>
  )
}
