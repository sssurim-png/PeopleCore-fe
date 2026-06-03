/**
 * 저장 게이트 — 하단 sticky 바 형태.
 * 보고서 영역과 분리. 채팅 입력창 위에 떠있음.
 */
import { motion } from 'motion/react'
import type { RiskyCall } from '../../../api/aiReport'

interface SaveReportPanelProps {
  riskyCalls: RiskyCall[]
  loading: boolean
  onApprove: () => void
  onReject: () => void
}

export default function SaveReportPanel({
  riskyCalls,
  loading,
  onApprove,
  onReject,
}: SaveReportPanelProps) {
  const tc = riskyCalls[0]
  const args = tc?.args ?? {}
  const title = (args.title as string) ?? '제목 없음'
  const subjectEmpId = (args.subject_emp_id as number) ?? '?'

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="border-t border-amber-300 bg-gradient-to-r from-amber-50 to-amber-100/50 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]"
    >
      <div className="max-w-[1200px] mx-auto px-8 py-3.5 flex items-center gap-4">
        <div className="text-[24px] shrink-0">⚠️</div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-bold text-amber-900 mb-0.5">
            이 보고서를 PeopleCore 문서함에 저장하시겠습니까?
          </div>
          <div className="text-[11.5px] text-amber-800 truncate">
            <span className="font-medium">제목:</span> {title}
            <span className="mx-2 text-amber-400">·</span>
            <span className="font-medium">대상 사원:</span> {subjectEmpId}번
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={onReject}
            disabled={loading}
            className="px-4 py-2 text-[12.5px] font-medium rounded-lg border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
          >
            취소
          </button>
          <button
            onClick={onApprove}
            disabled={loading}
            className="px-4 py-2 text-[12.5px] font-semibold rounded-lg bg-[#1D9E75] text-white hover:bg-[#178a65] disabled:opacity-50 shadow-sm"
          >
            📁 저장
          </button>
        </div>
      </div>
    </motion.div>
  )
}
