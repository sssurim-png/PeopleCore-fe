/**
 * 숫자 카운트업 — ease-out 곡선으로 0 → to 까지 증가.
 * RiskGauge 의 위험도 % 표시에 사용.
 */
import { useEffect, useState } from 'react'

interface CountUpProps {
  to: number
  duration?: number
  decimals?: number
}

export default function CountUp({ to, duration = 1200, decimals = 0 }: CountUpProps) {
  const [n, setN] = useState(0)

  useEffect(() => {
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setN(to * eased)
      if (progress < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, duration])

  return <>{decimals === 0 ? Math.round(n) : n.toFixed(decimals)}</>
}
