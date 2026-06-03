/**
 * 보고서 섹션 진입 애니메이션 — 슬라이드인 + 페이드인.
 * 카드별로 delay 다르게 줘서 stagger 효과.
 */
import { motion } from 'motion/react'
import type { ReactNode } from 'react'

interface AnimatedSectionProps {
  children: ReactNode
  delay?: number
  className?: string
}

export default function AnimatedSection({
  children,
  delay = 0,
  className = '',
}: AnimatedSectionProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.55,
        delay,
        ease: [0.22, 1, 0.36, 1], // easeOut quart
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
