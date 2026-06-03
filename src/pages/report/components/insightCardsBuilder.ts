/**
 * raw_result + indicator_id → 핵심 지표 카드.
 * 컴포넌트(InsightCards.tsx)와 분리해 react-refresh 룰을 만족시킨다.
 */

export type Tone = 'red' | 'amber' | 'blue' | 'emerald' | 'gray'

export interface InsightCard {
  label: string
  value: number | string
  unit?: string
  hint?: string
  tone: Tone
}


export function buildInsightCards(
  indicatorId: string | undefined,
  raw: Record<string, unknown>,
): InsightCard[] {
  if (!raw) return []
  const cards: InsightCard[] = []

  // ─── I-12 종합 ───
  if (indicatorId === 'I-12') {
    const overview = (raw.summary_overview as Record<string, unknown>) ?? {}
    const candidates = (raw.section_3_emp_candidates as Record<string, unknown>[]) ?? []
    const matrix = (raw.section_2_dept_matrix as Record<string, unknown>[]) ?? []

    const strong = candidates.filter(c => c.strength === '강함').length
    const medium = candidates.filter(c => c.strength === '중간').length
    const single = candidates.filter(c => c.strength === '단일').length
    const safety = (overview.safety as Record<string, unknown>) ?? {}
    const ev = (overview.evaluator_pattern as Record<string, unknown>) ?? {}

    cards.push(
      {
        label: '강함',
        value: strong,
        unit: '명',
        hint: '여러 분석에서 동시 적발 — 즉시 면담 권장',
        tone: strong > 0 ? 'red' : 'gray',
      },
      {
        label: '중간',
        value: medium,
        unit: '명',
        hint: '2개 분석에서 적발 — 검토 안건',
        tone: medium > 0 ? 'amber' : 'gray',
      },
      {
        label: '단일',
        value: single,
        unit: '명',
        hint: '1개 분석에서만 적발 — 관찰 대상',
        tone: 'blue',
      },
      {
        label: '법규 위반 사원',
        value: (safety.total_violation_emps as number) ?? 0,
        unit: '명',
        hint: '52h 또는 연속근무 위반 (#9)',
        tone: ((safety.total_violation_emps as number) ?? 0) > 0 ? 'red' : 'emerald',
      },
      {
        label: '평가자 이상치',
        value: (ev.n_candidates as number) ?? 0,
        unit: '명',
        hint: `전체 평가자 ${(ev.n_evaluators as number) ?? 0}명 중`,
        tone: ((ev.n_candidates as number) ?? 0) > 0 ? 'amber' : 'emerald',
      },
      {
        label: '진단 부서',
        value: matrix.length,
        unit: '개',
        hint: '부서별 매트릭스에 포함된 부서',
        tone: 'gray',
      },
    )
    return cards
  }

  // ─── I-02 우수인재 보상 누락 / I-01 보상-성과 정합성 ───
  if (indicatorId === 'I-02' || indicatorId === 'I-01') {
    const cands = (raw.candidates as Record<string, unknown>[]) ?? []
    const detail3 = (raw.detail3_unfair_candidates as Record<string, unknown>[]) ?? []
    const list = cands.length > 0 ? cands : detail3
    cards.push({
      label: indicatorId === 'I-02' ? '보상 누락 후보' : '부당 보상 후보',
      value: list.length,
      unit: '명',
      hint: '연봉·재직·등급 기준 동시 미충족',
      tone: list.length > 0 ? 'amber' : 'emerald',
    })
    return cards
  }

  // ─── I-04 부서별 등급 분포 ───
  if (indicatorId === 'I-04') {
    const depts = (raw.depts as Record<string, unknown>[]) ?? []
    const company = (raw.company as Record<string, unknown>) ?? {}
    const overlabeled = depts.filter(d => /후한|편중/.test(String(d.label ?? ''))).length
    const underlabeled = depts.filter(d => /박한/.test(String(d.label ?? ''))).length
    cards.push(
      {
        label: '진단 부서',
        value: depts.length,
        unit: '개',
        tone: 'gray',
      },
      {
        label: '후한 분포 부서',
        value: overlabeled,
        unit: '개',
        tone: overlabeled > 0 ? 'amber' : 'emerald',
      },
      {
        label: '박한 분포 부서',
        value: underlabeled,
        unit: '개',
        tone: underlabeled > 0 ? 'amber' : 'emerald',
      },
      {
        label: '전사 S+A 비율',
        value: (() => {
          const v = (company.sa_ratio as number) ?? 0
          return Math.abs(v) <= 1.0001 ? `${(v * 100).toFixed(1)}` : `${v.toFixed(1)}`
        })(),
        unit: '%',
        tone: 'blue',
      },
    )
    return cards
  }

  // ─── I-06 등급 변동 ───
  if (indicatorId === 'I-06') {
    const summary = (raw.summary as Record<string, unknown>) ?? {}
    const counts = (summary.pattern_counts as Record<string, number>) ?? {}
    cards.push(
      { label: '상승', value: counts['상승'] ?? 0, unit: '명', tone: 'emerald' },
      { label: '하락', value: counts['하락'] ?? 0, unit: '명', tone: 'red' },
      { label: '정체', value: counts['정체'] ?? 0, unit: '명', tone: 'gray' },
      { label: 'V자/역V자', value: (counts['V자'] ?? 0) + (counts['역V자'] ?? 0), unit: '명', tone: 'amber' },
    )
    return cards
  }

  // ─── I-07 워라밸 ───
  if (indicatorId === 'I-07') {
    const depts = (raw.depts as Record<string, unknown>[]) ?? []
    const risky = depts.filter(d => {
      const labels = (d.labels as string[]) ?? []
      return labels.some(l => /위험|법규|편중/.test(l))
    }).length
    cards.push(
      { label: '진단 부서', value: depts.length, unit: '개', tone: 'gray' },
      {
        label: '위험·법규 부서',
        value: risky,
        unit: '개',
        hint: '위험 라벨이 포함된 부서',
        tone: risky > 0 ? 'red' : 'emerald',
      },
    )
    return cards
  }

  // ─── I-09 산업안전 ───
  if (indicatorId === 'I-09') {
    const depts = (raw.depts as Record<string, unknown>[]) ?? []
    const viol = (raw.violation_employees as Record<string, unknown>[]) ?? []
    const violDepts = depts.filter(d => Number(d.violation_emp_count ?? 0) > 0).length
    cards.push(
      { label: '법규 위반 사원', value: viol.length, unit: '명', hint: '52h 또는 연속근무 위반', tone: viol.length > 0 ? 'red' : 'emerald' },
      { label: '위반 발생 부서', value: violDepts, unit: '개', tone: violDepts > 0 ? 'red' : 'emerald' },
      { label: '진단 부서', value: depts.length, unit: '개', tone: 'gray' },
    )
    return cards
  }

  // ─── I-05 평가자 ───
  if (indicatorId === 'I-05') {
    const summary = (raw.summary as Record<string, unknown>) ?? {}
    cards.push(
      { label: '평가자 수', value: (summary.n_evaluators as number) ?? 0, unit: '명', tone: 'gray' },
      {
        label: '이상치 후보',
        value: (summary.n_candidates as number) ?? 0,
        unit: '명',
        tone: ((summary.n_candidates as number) ?? 0) > 0 ? 'amber' : 'emerald',
      },
    )
    return cards
  }

  return cards
}
