import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { AnalyzeResponse } from '../api/report'

/**
 * AI 리포트 화면 상태를 라우트 이동에 걸쳐 보존.
 *
 * - 멀티턴 대화: turns 배열에 (질문, 응답) 묶음을 누적. 후속 질문 시 직전 결과들이 화면 위에 그대로 남음.
 * - 라우트 전환(드라이브·메신저 등) 후 돌아와도 직전 turns·threadId·HITL 상태 그대로.
 * - 풀 새로고침 시 Provider 재마운트로 자연스럽게 초기화됨 (sessionStorage X).
 * - "새 리포트" 버튼은 reset() 호출로 즉시 초기 상태로.
 */
export interface AiTurn {
  id: string                              // 고유 키
  query: string                           // 사용자 발화
  result: AnalyzeResponse | null          // 응답 (없으면 로딩 중)
}

interface AiReportState {
  input: string
  loading: boolean
  error: string | null
  turns: AiTurn[]                         // 시간순 누적 (최신이 끝)
  /** 멀티턴 대화 세션 — 같은 thread_id 안에서 BE 가 이력 누적 */
  threadId: string | null
}

interface AiReportContextValue extends AiReportState {
  setInput: (v: string) => void
  setLoading: (v: boolean) => void
  setError: (v: string | null) => void
  setThreadId: (v: string | null) => void
  /** 새 발화 시작 — 응답 placeholder 포함한 턴 추가 */
  pushTurn: (query: string) => string     // 반환: 새 턴 id
  /** 마지막 턴(혹은 id 지정 턴)의 결과를 갱신 — HITL 재개도 같은 턴을 갱신 */
  updateTurnResult: (result: AnalyzeResponse, id?: string) => void
  reset: () => void
  /** 편의: 가장 최근 턴 (HITL 게이트는 마지막 턴 기준) */
  latestTurn: AiTurn | null
}

const initialState: AiReportState = {
  input: '',
  loading: false,
  error: null,
  turns: [],
  threadId: null,
}

const AiReportContext = createContext<AiReportContextValue | null>(null)

export function AiReportProvider({ children }: { children: ReactNode }) {
  const [input, setInput] = useState(initialState.input)
  const [loading, setLoading] = useState(initialState.loading)
  const [error, setError] = useState<string | null>(initialState.error)
  const [turns, setTurns] = useState<AiTurn[]>(initialState.turns)
  const [threadId, setThreadId] = useState<string | null>(initialState.threadId)

  const reset = useCallback(() => {
    setInput(initialState.input)
    setLoading(initialState.loading)
    setError(initialState.error)
    setTurns(initialState.turns)
    setThreadId(initialState.threadId)
  }, [])

  const pushTurn = useCallback((query: string): string => {
    const id = `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
    setTurns(prev => [...prev, { id, query, result: null }])
    return id
  }, [])

  const updateTurnResult = useCallback((result: AnalyzeResponse, id?: string) => {
    setTurns(prev => {
      if (prev.length === 0) return prev
      const targetIdx = id
        ? prev.findIndex(t => t.id === id)
        : prev.length - 1
      if (targetIdx < 0) return prev
      const next = prev.slice()
      next[targetIdx] = { ...next[targetIdx], result }
      return next
    })
  }, [])

  const latestTurn = turns.length > 0 ? turns[turns.length - 1] : null

  const value = useMemo<AiReportContextValue>(() => ({
    input, loading, error, turns, threadId,
    setInput, setLoading, setError, setThreadId,
    pushTurn, updateTurnResult, reset, latestTurn,
  }), [input, loading, error, turns, threadId, pushTurn, updateTurnResult, reset, latestTurn])

  return <AiReportContext.Provider value={value}>{children}</AiReportContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAiReport(): AiReportContextValue {
  const ctx = useContext(AiReportContext)
  if (!ctx) throw new Error('useAiReport must be used within AiReportProvider')
  return ctx
}
