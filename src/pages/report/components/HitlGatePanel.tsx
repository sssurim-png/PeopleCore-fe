/**
 * HITL 게이트 패널 — 분석 서비스의 next_action 받아 yes/no 버튼 노출.
 *
 * 세 단계 (stage):
 *   ask_generate — "보고서 문서를 생성할까요?"  (analyze 분기)
 *   ask_save     — "내 파일함의 'AI 보고서' 폴더에 저장할까요?"  (analyze 분기)
 *   ask_detail   — "더 자세히 설명해드릴까요?"  (explain 분기)
 */
import { motion } from 'motion/react'
import type { HitlNextAction, HitlStage } from '../../../api/report'


const STAGE_LABEL: Record<HitlStage, string> = {
  ask_generate: '문서 생성',
  ask_save: '파일함 저장',
  ask_detail: '자세히 보기',
  ask_navigate: '페이지 이동',
}


export default function HitlGatePanel({
  action,
  loading,
  onYes,
  onNo,
}: {
  action: HitlNextAction
  loading: boolean
  onYes: () => void
  onNo: () => void
}) {
  const stageLabel = STAGE_LABEL[action.stage] ?? '확인'

  return (
    <motion.div
      initial={{ y: 60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 60, opacity: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="border-t border-[#f3f5f4] bg-[#f8faf9] px-8 py-4 shrink-0"
    >
      <div className="max-w-[1100px] mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#1D9E75] text-white flex items-center justify-center text-[13px] font-bold">
            ?
          </div>
          <div>
            <div className="text-[12px] text-gray-500 uppercase tracking-wider">
              {stageLabel}
            </div>
            <div className="text-[14px] font-medium text-[#374151]">
              {action.question}
            </div>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={onNo}
            disabled={loading}
            className="px-4 py-2 text-[13px] rounded-lg border border-[#f3f5f4] text-gray-600 hover:bg-white disabled:opacity-50"
          >
            아니오
          </button>
          <button
            onClick={onYes}
            disabled={loading}
            className="px-5 py-2 text-[13px] font-medium rounded-lg bg-[#1D9E75] text-white hover:bg-[#178a65] disabled:opacity-50"
          >
            {loading ? '진행 중...' : '예'}
          </button>
        </div>
      </div>
    </motion.div>
  )
}
