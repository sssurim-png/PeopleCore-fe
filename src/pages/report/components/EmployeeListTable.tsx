/**
 * 사원 목록 표 — 보고서 섹션.
 */
interface EmployeeListItem {
  empId: number
  empNum?: string
  empName?: string
  deptName?: string
  gradeName?: string
  titleName?: string
  empType?: string
  empHireDate?: string
  empStatus?: string
}

interface EmployeeListTableProps {
  data: {
    content?: EmployeeListItem[]
    totalElements?: number
    size?: number
  }
  sectionNumber?: number
}

const STATUS_BADGE: Record<string, { label: string; bg: string; text: string }> = {
  ACTIVE: { label: '재직', bg: 'bg-[#eaf6f0]', text: 'text-[#1D9E75]' },
  LEAVE: { label: '휴직', bg: 'bg-amber-50', text: 'text-amber-700' },
  RESIGNED: { label: '퇴직', bg: 'bg-gray-100', text: 'text-gray-600' },
}

export default function EmployeeListTable({ data, sectionNumber = 1 }: EmployeeListTableProps) {
  const items = data.content ?? []
  const total = data.totalElements ?? items.length

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-1 h-5 bg-[#1D9E75] rounded-full" />
          <div className="text-[11px] text-[#1D9E75] uppercase tracking-[0.18em] font-semibold">
            Section {sectionNumber} · Employee List
          </div>
        </div>
        <div className="text-[12px] text-gray-500">
          전체 <span className="font-semibold text-[#1D9E75]">{total}</span>명 ·
          이 페이지 <span className="font-semibold">{items.length}</span>명
        </div>
      </div>

      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-[12.5px]">
          <thead className="text-gray-500 text-[11px] border-b border-[#eef0ef]">
            <tr>
              <th className="text-left px-3 py-2.5 font-semibold">ID</th>
              <th className="text-left px-3 py-2.5 font-semibold">사번</th>
              <th className="text-left px-3 py-2.5 font-semibold">이름</th>
              <th className="text-left px-3 py-2.5 font-semibold">부서</th>
              <th className="text-left px-3 py-2.5 font-semibold">직급</th>
              <th className="text-left px-3 py-2.5 font-semibold">직위</th>
              <th className="text-left px-3 py-2.5 font-semibold">입사일</th>
              <th className="text-left px-3 py-2.5 font-semibold">상태</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-8 text-gray-400">
                  사원이 없습니다.
                </td>
              </tr>
            ) : (
              items.map((emp, i) => {
                const status = emp.empStatus ? STATUS_BADGE[emp.empStatus] : null
                return (
                  <tr
                    key={emp.empId}
                    className="border-b border-[#f3f4f3] hover:bg-[#fafafa] transition-colors animate-[fadeIn_0.3s_ease-out]"
                    style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}
                  >
                    <td className="px-3 py-2.5 text-gray-500">{emp.empId}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">{emp.empNum ?? '-'}</td>
                    <td className="px-3 py-2.5 font-medium text-[#374151]">{emp.empName ?? '-'}</td>
                    <td className="px-3 py-2.5">{emp.deptName ?? '-'}</td>
                    <td className="px-3 py-2.5">{emp.gradeName ?? '-'}</td>
                    <td className="px-3 py-2.5">{emp.titleName ?? '-'}</td>
                    <td className="px-3 py-2.5 text-gray-500">{emp.empHireDate ?? '-'}</td>
                    <td className="px-3 py-2.5">
                      {status ? (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-medium ${status.bg} ${status.text}`}
                        >
                          {status.label}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
