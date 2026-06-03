/**
 * raw_result → 행 리스트.
 *
 * 표·카드 모두 너무 좁아 글이 잘림 → 가로 전체를 쓰는 "행 리스트" 로 표출.
 * 한 행 = 가로 한 줄(또는 두 줄), flex-wrap 으로 좁은 화면에서도 깨지지 않음.
 *
 * 행 종류는 내용을 자동 감지:
 *   - 사원 행: emp_name 보유
 *   - 부서 매트릭스 행: label_grade_dist/workload/safety 보유 (I-12)
 *   - 부서 행: dept_name + 지표 (I-04, I-07, I-09)
 *   - 평가자 행: evaluator_name (I-05)
 *   - 직급별 행: grade_name + corr_grade_bonus (I-01 detail1)
 *   - 일반 행: 기타
 */
import type { ReactNode } from 'react'

// ─── 한국어 라벨 ───
const COL_LABEL: Record<string, string> = {
  emp_id: '사번',
  emp_name: '사원명',
  dept_name: '부서',
  team_name: '팀',
  grade_name: '직급',
  position_name: '직책',
  evaluator_name: '평가자',
  strength: '결합 강도',
  pattern: '변동 패턴',
  case: '케이스',
  signals: '동시 적발 신호',
  n_signals: '신호 수',
  violation_types: '위반 유형',
  flag_reasons: '사유',
  label: '진단 라벨',
  labels: '진단 라벨',
  label_grade_dist: '등급 분포',
  label_workload: '워라밸',
  label_safety: '산업안전',
  label_short_term: '단기 변별력',
  grades_seq: '등급 이력',
  n_seasons: '평가 횟수',
  n: '인원',
  dept_n: '부서 인원',
  tenure_years: '재직년수',
  years_since_last_promotion: '진급정체년수',
  season_pay: '시즌 보상',
  salary_pctile: '연봉 백분위',
  s_ratio: 'S 비율',
  a_ratio: 'A 비율',
  sa_ratio: 'S+A 비율',
  delta_sa: '전사대비 차이',
  mode: '판정 모드',
  corr_grade_bonus: '등급-성과급 상관',
  mean_score: '평균 점수',
  mean_z: '평균 Z점수',
  stdev_score: '점수 표준편차',
  n_evaluators: '평가자 수',
  n_evaluatees: '피평가자 수',
  n_candidates: '후보 수',
  mean_overtime_per_emp: '1인당 야근 (분/월)',
  mean_night_per_emp: '1인당 야간 (분/월)',
  holiday_work_ratio: '휴일근무 비율',
  unrecognized_ot_ratio: '미인정 초과 비율',
  violation_emp_count: '52h 위반자',
  consec_violation_emp_count: '연속근무 위반자',
  max_consecutive_days: '최대 연속일',
  max_weekly_hours: '최대 주간시간',
  total_violation_emps: '법규 위반 사원',
}


// ─── 섹션별 설명 ───
const SECTION_DESC: Record<string, string> = {
  candidates: '아래 기준에 부합하는 사원입니다. HR 검토 시 우선순위 판단에 활용하세요.',
  section_3_emp_candidates:
    "7개 분석에서 동시 적발된 사원입니다. 결합 강도 '강함' 부터 우선 면담 권장.",
  depts: '부서 단위 진단 결과입니다. 라벨 기준은 마크다운 보고서 기준 정의를 따릅니다.',
  section_2_dept_matrix:
    '부서별 등급분포·워라밸·산업안전 라벨을 한눈에. 위험·주의가 누적된 부서에 우선순위를 둡니다.',
  employees: '시즌 별 등급 이력을 기준으로 추적된 사원 명단입니다.',
  violation_employees: '52h 또는 연속근무 일수 위반이 의심되는 사원 명단입니다.',
}


// ─── Severity ───
type Severity = 'good' | 'warn' | 'bad' | 'none'

function classifyLabelSeverity(text: string): Severity {
  if (!text || text === '데이터 없음' || text === '-' || text === 'None') return 'none'
  if (/(위반|법규|심각|위험|박한|편중)/.test(text)) return 'bad'
  if (/(통상|균형|정상|양호)/.test(text)) return 'good'
  return 'warn'
}

const SEV_PILL: Record<Severity, string> = {
  good: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  warn: 'bg-amber-50 text-amber-700 border-amber-100',
  bad: 'bg-red-50 text-red-700 border-red-100',
  none: 'bg-gray-50 text-gray-500 border-gray-100',
}

const SEV_STRIP: Record<Severity, string> = {
  good: 'bg-emerald-400',
  warn: 'bg-amber-400',
  bad: 'bg-red-500',
  none: '',
}

const STRENGTH_TONE: Record<string, Severity> = {
  강함: 'bad',
  중간: 'warn',
  단일: 'none',
}

const PATTERN_TONE: Record<string, Severity> = {
  상승: 'good',
  하락: 'bad',
  정체: 'none',
  V자: 'warn',
  역V자: 'warn',
}


// ─── 값 포매터 ───
function fmtNumber(v: number, key: string): string {
  if (key.endsWith('_ratio') || key === 'salary_pctile' || key === 'corr_grade_bonus') {
    if (Math.abs(v) <= 1.0001) return `${(v * 100).toFixed(1)}%`
    return `${v.toFixed(1)}%`
  }
  if (key === 'delta_sa') {
    const pct = Math.abs(v) <= 1.0001 ? v * 100 : v
    const sign = pct >= 0 ? '+' : ''
    return `${sign}${pct.toFixed(1)}%p`
  }
  if (key === 'season_pay') return v.toLocaleString('ko-KR') + '원'
  if (key === 'mean_z' || key.startsWith('mean_') || key === 'stdev_score') return v.toFixed(2)
  if (Number.isInteger(v)) return v.toLocaleString('ko-KR')
  return v.toFixed(1)
}

function fmtValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'number') return fmtNumber(value, key)
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}


// ─── 작은 조각 ───
function Chip({ text, tone = 'neutral' }: { text: string; tone?: 'neutral' | 'green' | 'red' | 'amber' }) {
  const cls =
    tone === 'green'
      ? 'bg-[#f0f7f3] text-[#1D9E75] border-[#e6f1eb]'
      : tone === 'red'
        ? 'bg-red-50 text-red-700 border-red-100'
        : tone === 'amber'
          ? 'bg-amber-50 text-amber-700 border-amber-100'
          : 'bg-gray-50 text-gray-700 border-gray-100'
  return (
    <span className={`inline-block px-2 py-0.5 text-[11px] font-medium border rounded ${cls}`}>
      {text}
    </span>
  )
}


function SeverityPill({ text }: { text: string }) {
  if (!text) return <span className="text-gray-300 text-[11px]">—</span>
  const sev = classifyLabelSeverity(text)
  return (
    <span className={`inline-block px-2 py-0.5 text-[11px] font-semibold border rounded ${SEV_PILL[sev]}`}>
      {text}
    </span>
  )
}

function StrengthPill({ value }: { value: string }) {
  const sev = STRENGTH_TONE[value] ?? 'none'
  return (
    <span className={`inline-block px-2.5 py-0.5 text-[11px] font-bold border rounded-full ${SEV_PILL[sev]}`}>
      {value}
    </span>
  )
}

function PatternPill({ value }: { value: string }) {
  const sev = PATTERN_TONE[value] ?? 'none'
  return (
    <span className={`inline-block px-2 py-0.5 text-[11px] font-semibold border rounded ${SEV_PILL[sev]}`}>
      {value}
    </span>
  )
}

// label: value 한 쌍 (가로 흐름)
function InlineFact({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <span className="text-[12px] whitespace-nowrap">
      <span className="text-gray-400">{label} </span>
      <span className={`tabular-nums ${highlight ? 'text-gray-900 font-semibold' : 'text-gray-700 font-medium'}`}>
        {value}
      </span>
    </span>
  )
}


// ─── 행 컨테이너 (좌측 severity 막대 + hover) — 박스 X, 행 사이 옅은 구분만 ───
function RowItem({ severity, children }: { severity?: Severity; children: ReactNode }) {
  const showStrip = severity && severity !== 'none'
  return (
    <div className="relative px-2 py-3.5 hover:bg-[#fafdfb] transition-colors">
      {showStrip && (
        <div className={`absolute left-0 top-3 bottom-3 w-[3px] rounded ${SEV_STRIP[severity!]}`} />
      )}
      <div className={showStrip ? 'pl-3' : ''}>{children}</div>
    </div>
  )
}


// ─── 사원 행 ───
function EmpRow({ row }: { row: Record<string, unknown> }) {
  const name = (row.emp_name as string) ?? '—'
  const empId = row.emp_id
  const dept = row.dept_name as string | undefined
  const grade = row.grade_name as string | undefined
  const position = row.position_name as string | undefined
  const strength = row.strength as string | undefined
  const pattern = row.pattern as string | undefined
  const signals = row.signals as string[] | undefined
  const violationTypes = row.violation_types as string[] | undefined
  const gradesSeq = row.grades_seq as string[] | undefined
  const caseLabel = row.case as string | undefined
  const flagReasons = row.flag_reasons as string[] | string | undefined

  const sev: Severity = strength
    ? STRENGTH_TONE[strength] ?? 'none'
    : pattern
      ? PATTERN_TONE[pattern] ?? 'none'
      : violationTypes && violationTypes.length > 0
        ? 'bad'
        : 'none'

  const metaParts = [dept, grade, position].filter(Boolean) as string[]

  // 인라인 facts
  const factKeys = [
    'tenure_years', 'years_since_last_promotion', 'season_pay', 'salary_pctile',
    'n_signals', 'n_seasons', 'mean_score', 'mean_z',
    'mean_overtime_per_emp', 'max_weekly_hours', 'max_consecutive_days',
  ]
  const facts = factKeys
    .filter(k => row[k] !== null && row[k] !== undefined && row[k] !== '')
    .map(k => ({ key: k, value: row[k] }))

  return (
    <RowItem severity={sev}>
      {/* 1행: 이름 · 메타 ··· 우측 강도 뱃지 */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h4 className="text-[15px] font-bold text-gray-900">{name}</h4>
          {empId !== undefined && (
            <span className="text-[11px] text-gray-400">사번 {String(empId)}</span>
          )}
          {metaParts.length > 0 && (
            <span className="text-[12px] text-gray-500">· {metaParts.join(' · ')}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {strength && <StrengthPill value={strength} />}
          {pattern && !strength && <PatternPill value={pattern} />}
          {caseLabel && <Chip text={caseLabel} tone="amber" />}
        </div>
      </div>

      {/* 2행: 등급 이력 + 신호 — 가로 흐름 */}
      {(gradesSeq && gradesSeq.length > 0) || (signals && signals.length > 0) || (violationTypes && violationTypes.length > 0) ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5">
          {gradesSeq && gradesSeq.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-gray-400">등급</span>
              <span className="font-mono text-[12px] font-medium text-gray-700">
                {gradesSeq.join(' → ')}
              </span>
            </div>
          )}
          {signals && signals.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] text-gray-400">신호</span>
              {signals.map((s, i) => <Chip key={i} text={s} tone="green" />)}
            </div>
          )}
          {violationTypes && violationTypes.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] text-gray-400">위반</span>
              {violationTypes.map((s, i) => <Chip key={i} text={s} tone="red" />)}
            </div>
          )}
        </div>
      ) : null}

      {/* 3행: 수치 facts */}
      {facts.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          {facts.map(f => (
            <InlineFact key={f.key} label={COL_LABEL[f.key] ?? f.key} value={fmtValue(f.key, f.value)} />
          ))}
        </div>
      )}

      {/* 4행: 사유 */}
      {flagReasons && (
        <div className="mt-2 text-[12px] text-amber-800 bg-amber-50 px-3 py-1.5 rounded border border-amber-50">
          <span className="font-semibold mr-1">사유</span>
          {Array.isArray(flagReasons) ? flagReasons.join(' · ') : String(flagReasons)}
        </div>
      )}
    </RowItem>
  )
}


// ─── 부서 매트릭스 행 (I-12) ───
function DeptMatrixRow({ row }: { row: Record<string, unknown> }) {
  const name = (row.dept_name as string) ?? (row.부서 as string) ?? '—'
  const grade = (row.label_grade_dist as string) ?? (row['등급 분포'] as string) ?? ''
  const workload = (row.label_workload as string) ?? (row['워라밸'] as string) ?? ''
  const safety = (row.label_safety as string) ?? (row['산업안전'] as string) ?? ''

  const severities = [grade, workload, safety].map(classifyLabelSeverity)
  const worst: Severity = severities.includes('bad')
    ? 'bad'
    : severities.includes('warn')
      ? 'warn'
      : severities.includes('good')
        ? 'good'
        : 'none'

  return (
    <RowItem severity={worst}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h4 className="text-[15px] font-bold text-gray-900 min-w-[120px]">{name}</h4>
        <div className="flex items-center gap-x-5 gap-y-1.5 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-gray-400">등급 분포</span>
            <SeverityPill text={grade || '데이터 없음'} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-gray-400">워라밸</span>
            <SeverityPill text={workload || '데이터 없음'} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-gray-400">산업안전</span>
            <SeverityPill text={safety || '데이터 없음'} />
          </div>
        </div>
      </div>
    </RowItem>
  )
}


// ─── 부서 행 (I-04, I-07, I-09) ───
function DeptRow({ row }: { row: Record<string, unknown> }) {
  const name = (row.dept_name as string) ?? '—'
  const headcount = (row.dept_n as number) ?? (row.n as number)
  const labelText = (row.label as string) ?? ''
  const labels = row.labels as string[] | undefined

  const sev: Severity = labels && labels.length > 0
    ? labels.some(l => classifyLabelSeverity(l) === 'bad') ? 'bad'
      : labels.some(l => classifyLabelSeverity(l) === 'warn') ? 'warn'
      : 'good'
    : labelText ? classifyLabelSeverity(labelText) : 'none'

  const skipKeys = new Set([
    'dept_id', 'dept_name', 'label', 'labels', 'dept_n', 'n',
    'label_grade_dist', 'label_workload', 'label_safety',
  ])
  const factKeys = Object.keys(row).filter(k => {
    if (skipKeys.has(k)) return false
    const v = row[k]
    if (v === null || v === undefined || v === '') return false
    return typeof v === 'number' || typeof v === 'string'
  })

  return (
    <RowItem severity={sev}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-baseline gap-2">
          <h4 className="text-[15px] font-bold text-gray-900">{name}</h4>
          {headcount !== undefined && (
            <span className="text-[12px] text-gray-500">· 인원 {headcount}명</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {labelText && <SeverityPill text={labelText} />}
          {labels && labels.map((l, i) => <SeverityPill key={i} text={l} />)}
        </div>
      </div>
      {factKeys.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          {factKeys.map(k => (
            <InlineFact
              key={k}
              label={COL_LABEL[k] ?? k}
              value={fmtValue(k, row[k])}
              highlight={k === 'sa_ratio' || k === 'delta_sa' || k === 'violation_emp_count'}
            />
          ))}
        </div>
      )}
    </RowItem>
  )
}


// ─── 평가자 행 (I-05) ───
function EvaluatorRow({ row }: { row: Record<string, unknown> }) {
  const name = (row.evaluator_name as string) ?? '—'
  const dept = row.dept_name as string | undefined
  const flagReasons = row.flag_reasons as string[] | string | undefined

  const factKeys = ['n_evaluatees', 'mean_score', 'sa_ratio', 'mean_z', 'stdev_score']
    .filter(k => k in row && row[k] !== null && row[k] !== undefined)

  const meanZ = row.mean_z as number | undefined
  const sev: Severity = meanZ !== undefined && Math.abs(meanZ) >= 1
    ? 'bad'
    : flagReasons
      ? 'warn'
      : 'none'

  return (
    <RowItem severity={sev}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-baseline gap-2">
          <h4 className="text-[15px] font-bold text-gray-900">{name}</h4>
          {dept && <span className="text-[12px] text-gray-500">· {dept}</span>}
        </div>
      </div>
      {factKeys.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          {factKeys.map(k => (
            <InlineFact
              key={k}
              label={COL_LABEL[k] ?? k}
              value={fmtValue(k, row[k])}
              highlight={k === 'mean_z'}
            />
          ))}
        </div>
      )}
      {flagReasons && (
        <div className="mt-2 text-[12px] text-amber-800 bg-amber-50 px-3 py-1.5 rounded border border-amber-50">
          <span className="font-semibold mr-1">사유</span>
          {Array.isArray(flagReasons) ? flagReasons.join(' · ') : String(flagReasons)}
        </div>
      )}
    </RowItem>
  )
}


// ─── 직급별 행 (I-01 detail1) ───
function GradeBandRow({ row }: { row: Record<string, unknown> }) {
  const grade = (row.grade_name as string) ?? '—'
  const labelText = (row.label_short_term as string) ?? ''
  const sev = labelText ? classifyLabelSeverity(labelText) : 'none'

  const factKeys = ['n', 'mode', 'corr_grade_bonus']
    .filter(k => k in row && row[k] !== null && row[k] !== undefined)

  return (
    <RowItem severity={sev}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h4 className="text-[15px] font-bold text-gray-900">{grade}</h4>
        {labelText && <SeverityPill text={labelText} />}
      </div>
      {factKeys.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          {factKeys.map(k => (
            <InlineFact
              key={k}
              label={COL_LABEL[k] ?? k}
              value={fmtValue(k, row[k])}
            />
          ))}
        </div>
      )}
    </RowItem>
  )
}


// ─── 일반 행 (fallback) ───
function GenericRow({ row }: { row: Record<string, unknown> }) {
  const entries = Object.entries(row).filter(([, v]) =>
    v !== null && v !== undefined && (typeof v !== 'object' || Array.isArray(v))
  )
  if (entries.length === 0) return null
  return (
    <RowItem>
      <div className="flex flex-wrap gap-x-5 gap-y-1">
        {entries.map(([k, v]) => (
          <InlineFact key={k} label={COL_LABEL[k] ?? k} value={fmtValue(k, v)} />
        ))}
      </div>
    </RowItem>
  )
}


// ─── 행 자동 선택 ───
function pickRow(row: Record<string, unknown>): ReactNode {
  if ('emp_name' in row) return <EmpRow row={row} />
  if ('label_grade_dist' in row || 'label_workload' in row || 'label_safety' in row) {
    return <DeptMatrixRow row={row} />
  }
  if ('dept_name' in row && !('grade_name' in row)) return <DeptRow row={row} />
  if ('evaluator_name' in row) return <EvaluatorRow row={row} />
  if ('grade_name' in row && 'corr_grade_bonus' in row) return <GradeBandRow row={row} />
  return <GenericRow row={row} />
}


// ─── 행 리스트 (가로 전체 사용) — 외곽 박스 X, 자연스러운 흐름 ───
function RowList({ rows }: { rows: Record<string, unknown>[] }) {
  if (!rows || rows.length === 0) return null
  const visible = rows.slice(0, 50)
  return (
    <div className="space-y-1">
      {visible.map((row, i) => (
        <div key={i}>{pickRow(row)}</div>
      ))}
      {rows.length > 50 && (
        <div className="px-2 py-3 text-[12px] text-gray-500 text-center">
          상위 50건 표시 · 전체 <strong className="text-gray-700">{rows.length.toLocaleString('ko-KR')}</strong>건 (전체 명단은 마크다운 다운로드 참고)
        </div>
      )}
    </div>
  )
}


// ─── DataSection ───
type DataSectionDef = {
  key: string
  title: string
  desc?: string
  rows: Record<string, unknown>[]
}

export function DataSection({ raw }: { raw: Record<string, unknown> }) {
  const sections: DataSectionDef[] = []

  const candidates = raw.candidates as Record<string, unknown>[] | undefined
  const depts = raw.depts as Record<string, unknown>[] | undefined
  const employees = raw.employees as Record<string, unknown>[] | undefined
  const violationEmps = raw.violation_employees as Record<string, unknown>[] | undefined
  const sec3 = raw.section_3_emp_candidates as Record<string, unknown>[] | undefined
  const sec2Matrix = raw.section_2_dept_matrix as Record<string, unknown>[] | undefined
  // I-12 §4 평가자 진단 (#5 결과 요약)
  const sec4Eval = raw.section_4_evaluator as { candidates?: Record<string, unknown>[] } | undefined
  const detail1 = raw.detail1_short_term_discrimination as Record<string, unknown>[] | undefined
  const detail3 = raw.detail3_unfair_candidates as Record<string, unknown>[] | undefined
  // I-12 source_analyses — 7개 sub-분석의 상세 데이터
  const sourceAnalyses = raw.source_analyses as Record<string, Record<string, unknown>> | undefined
  const i12Detail1 = sourceAnalyses?.['I-01']?.detail1_short_term_discrimination as Record<string, unknown>[] | undefined
  const i12Detail3 = sourceAnalyses?.['I-01']?.detail3_unfair_candidates as Record<string, unknown>[] | undefined
  const i12Underpaid = sourceAnalyses?.['I-02']?.candidates as Record<string, unknown>[] | undefined
  const i12GradeDistDepts = sourceAnalyses?.['I-04']?.depts as Record<string, unknown>[] | undefined
  const i12Volatility = sourceAnalyses?.['I-06']?.employees as Record<string, unknown>[] | undefined
  const i12Workload = sourceAnalyses?.['I-07']?.depts as Record<string, unknown>[] | undefined
  const i12SafetyDepts = sourceAnalyses?.['I-09']?.depts as Record<string, unknown>[] | undefined
  const i12SafetyViolEmps = sourceAnalyses?.['I-09']?.violation_employees as Record<string, unknown>[] | undefined

  if (sec3 && sec3.length > 0) {
    sections.push({
      key: 'section_3_emp_candidates',
      title: `사원 후보 통합 (${sec3.length}명)`,
      desc: SECTION_DESC.section_3_emp_candidates,
      rows: sec3,
    })
  }
  if (sec2Matrix && sec2Matrix.length > 0) {
    sections.push({
      key: 'section_2_dept_matrix',
      title: `부서 진단 매트릭스 (${sec2Matrix.length}개 부서)`,
      desc: SECTION_DESC.section_2_dept_matrix,
      rows: sec2Matrix,
    })
  }
  if (sec4Eval?.candidates && sec4Eval.candidates.length > 0) {
    sections.push({
      key: 'section_4_evaluator',
      title: `평가자 진단 — 이상치 평가자 (${sec4Eval.candidates.length}명)`,
      desc: '평가 점수 분포의 표준편차·Z점수가 전사 평균에서 크게 벗어난 평가자입니다 (#5).',
      rows: sec4Eval.candidates,
    })
  }
  if (i12Detail1 && i12Detail1.length > 0) {
    sections.push({
      key: 'i12_detail1_short_term_discrimination',
      title: `직급별 단기 변별력 (${i12Detail1.length}건)`,
      desc: '직급별 등급-성과급 상관과 단기 변별력 라벨입니다 (#1).',
      rows: i12Detail1,
    })
  }
  if (i12Detail3 && i12Detail3.length > 0) {
    sections.push({
      key: 'i12_detail3_unfair_candidates',
      title: `부당 보상 후보 (${i12Detail3.length}명)`,
      desc: '재직년수·진급정체·등급 이력·연봉 백분위가 동시에 어긋난 사원입니다 (#1).',
      rows: i12Detail3,
    })
  }
  if (i12Underpaid && i12Underpaid.length > 0) {
    sections.push({
      key: 'i12_underpaid',
      title: `보상 누락 후보 (${i12Underpaid.length}명)`,
      desc: '연봉·재직·등급 기준 동시 미충족 우수인재입니다 (#2).',
      rows: i12Underpaid,
    })
  }
  if (i12GradeDistDepts && i12GradeDistDepts.length > 0) {
    sections.push({
      key: 'i12_grade_dist_depts',
      title: `부서별 등급 분포 (${i12GradeDistDepts.length}개 부서)`,
      desc: '부서별 S+A 비율 — 전사 평균 대비 편중 부서 식별 (#4).',
      rows: i12GradeDistDepts,
    })
  }
  if (i12Volatility && i12Volatility.length > 0) {
    sections.push({
      key: 'i12_volatility_emps',
      title: `등급 변동 사원 (${i12Volatility.length}명)`,
      desc: '연속 시즌의 등급 변동 패턴 (상승/하락/V자/정체) 추적 결과 (#6).',
      rows: i12Volatility,
    })
  }
  if (i12Workload && i12Workload.length > 0) {
    sections.push({
      key: 'i12_workload_depts',
      title: `부서별 워라밸 (${i12Workload.length}개 부서)`,
      desc: '부서별 야근·야간·휴일근무·미인정 초과 (#7).',
      rows: i12Workload,
    })
  }
  if (i12SafetyDepts && i12SafetyDepts.length > 0) {
    sections.push({
      key: 'i12_safety_depts',
      title: `부서별 산업안전 (${i12SafetyDepts.length}개 부서)`,
      desc: '52h 위반자·연속근무 위반자·최대 연속일 (#9).',
      rows: i12SafetyDepts,
    })
  }
  if (i12SafetyViolEmps && i12SafetyViolEmps.length > 0) {
    sections.push({
      key: 'i12_safety_violation_emps',
      title: `법규 위반 사원 (${i12SafetyViolEmps.length}명)`,
      desc: '52h 또는 연속근무 일수 위반이 의심되는 사원 명단입니다 (#9).',
      rows: i12SafetyViolEmps,
    })
  }
  if (candidates && candidates.length > 0) {
    sections.push({
      key: 'candidates',
      title: `후보 사원 (${candidates.length}명)`,
      desc: SECTION_DESC.candidates,
      rows: candidates,
    })
  }
  if (depts && depts.length > 0) {
    sections.push({
      key: 'depts',
      title: `부서별 결과 (${depts.length}개 부서)`,
      desc: SECTION_DESC.depts,
      rows: depts,
    })
  }
  if (detail1 && detail1.length > 0) {
    sections.push({
      key: 'detail1_short_term_discrimination',
      title: `세부 1 — 직급별 단기 변별력 (${detail1.length}건)`,
      desc: '직급별 등급-성과급 상관과 단기 변별력 라벨입니다.',
      rows: detail1,
    })
  }
  if (detail3 && detail3.length > 0) {
    sections.push({
      key: 'detail3_unfair_candidates',
      title: `세부 3 — 부당 보상 후보 (${detail3.length}명)`,
      desc: '재직년수·진급정체·등급 이력·연봉 백분위가 동시에 어긋난 사원입니다.',
      rows: detail3,
    })
  }
  if (employees && employees.length > 0) {
    sections.push({
      key: 'employees',
      title: `사원 (${employees.length}명)`,
      desc: SECTION_DESC.employees,
      rows: employees,
    })
  }
  if (violationEmps && violationEmps.length > 0) {
    sections.push({
      key: 'violation_employees',
      title: `법규 위반 사원 (${violationEmps.length}명)`,
      desc: SECTION_DESC.violation_employees,
      rows: violationEmps,
    })
  }

  if (sections.length === 0) return null

  return (
    <div className="px-10 py-8 border-b border-[#f3f5f4] space-y-10">
      {sections.map((sec, i) => (
        <section key={i}>
          <header className="mb-4 border-l-[2px] border-[#1D9E75]/40 pl-3">
            <h3 className="text-[15px] font-bold text-gray-900">{sec.title}</h3>
            {sec.desc && (
              <p className="text-[12px] text-gray-500 leading-relaxed mt-1">{sec.desc}</p>
            )}
          </header>
          <RowList rows={sec.rows} />
        </section>
      ))}
    </div>
  )
}
