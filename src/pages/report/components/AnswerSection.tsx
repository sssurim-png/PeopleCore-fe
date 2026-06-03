/**
 * AI 분석 요약 — 보고서의 마지막 섹션.
 */
import { motion } from 'motion/react'

interface AnswerSectionProps {
  text: string
  sectionNumber?: number
}

export default function AnswerSection({ text, sectionNumber = 5 }: AnswerSectionProps) {
  const lines = text.split('\n')

  return (
    <section>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 bg-[#1D9E75] rounded-full" />
        <div className="text-[11px] text-[#1D9E75] uppercase tracking-[0.18em] font-semibold">
          Section {sectionNumber} · AI Summary
        </div>
      </div>
      <div className="text-[14px] text-[#374151] leading-relaxed space-y-1.5">
        {lines.map((line, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 + i * 0.04, ease: 'easeOut' }}
            className={line.trim() === '' ? 'h-2' : ''}
          >
            {line || ' '}
          </motion.div>
        ))}
      </div>
    </section>
  )
}
