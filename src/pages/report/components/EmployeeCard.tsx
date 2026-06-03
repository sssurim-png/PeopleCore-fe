/**
 * 사원 정보 — 보고서 섹션 형태 (외곽 박스 X, 종이 안 한 섹션).
 */
interface EmployeeCardProps {
  data: {
    empName?: string
    empNum?: string
    deptName?: string
    gradeName?: string
    titleName?: string
    empHireDate?: string
    empEmail?: string
    empPhone?: string
    empStatus?: string
    empRole?: string
    empType?: string
  }
}

const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: '재직', color: 'bg-[#1D9E75]' },
  LEAVE: { label: '휴직', color: 'bg-amber-500' },
  RESIGNED: { label: '퇴직', color: 'bg-gray-500' },
}

export default function EmployeeCard({ data }: EmployeeCardProps) {
  const status = data.empStatus ? STATUS_LABEL[data.empStatus] : null

  const rows: { label: string; value?: string }[] = [
    { label: '사번', value: data.empNum },
    { label: '부서', value: data.deptName },
    { label: '직급', value: data.gradeName },
    { label: '직위', value: data.titleName },
    { label: '입사일', value: data.empHireDate },
    { label: '이메일', value: data.empEmail },
    { label: '전화번호', value: data.empPhone },
    { label: '권한', value: data.empRole },
  ]

  return (
    <section>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 bg-[#1D9E75] rounded-full" />
        <div className="text-[11px] text-[#1D9E75] uppercase tracking-[0.18em] font-semibold">
          Section 1 · Profile
        </div>
      </div>

      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-[#eaf6f0] flex items-center justify-center text-[#1D9E75] font-bold text-[22px]">
            {(data.empName ?? '?').slice(0, 1)}
          </div>
          <div>
            <h3 className="text-[24px] font-bold text-[#374151] leading-tight">
              {data.empName ?? '(이름 없음)'}
            </h3>
            <div className="text-[12px] text-gray-500 mt-0.5">
              {data.empNum ?? '-'} · {data.deptName ?? '-'} · {data.gradeName ?? '-'}
            </div>
          </div>
        </div>
        {status && (
          <span
            className={`text-[11px] font-semibold text-white px-3 py-1 rounded-full ${status.color}`}
          >
            {status.label}
          </span>
        )}
      </div>

      <dl className="grid grid-cols-4 gap-x-4 gap-y-3 text-[12.5px]">
        {rows.map((r) => (
          <div key={r.label} className="flex flex-col">
            <dt className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5">
              {r.label}
            </dt>
            <dd className="text-[#374151] font-medium truncate">{r.value || '-'}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
