/**
 * AI Report 페이지 — 조직(부서·전사) 분석 전용.
 *
 * 흐름:
 *   1. 사용자가 자연어 입력 → /analyze 호출 → 새 turn 추가
 *   2. 응답 form 분기:
 *      - short:  narrative 텍스트만 표시
 *      - report: chart_specs + raw_result 시각화 + HITL 시작
 *   3. HITL #1 (보고서 생성?) → /analyze/resume → 마지막 turn 의 result 갱신
 *   4. HITL #2 (내 파일함 'AI 보고서' 저장?) → /analyze/resume → 마지막 turn 갱신
 *
 * 멀티턴: turns 배열로 직전 결과들이 위에 그대로 쌓여서 대화처럼 흐름이 보임.
 */
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  analyzeStream,
  resume,
  type AnalyzeResponse,
  type ChartSpec,
  type ResumeStage,
} from '../../api/report'
import { useAiReport, type AiTurn } from '../../contexts/AiReportContext'
import { useAuth } from '../../contexts/AuthContext'
import ChartSpecRenderer from './components/ChartSpecRenderer'
import HitlGatePanel from './components/HitlGatePanel'
import InsightCards from './components/InsightCards'
import { buildInsightCards } from './components/insightCardsBuilder'
import PrioritiesPanel from './components/PrioritiesPanel'
import { DataSection } from './components/DataDisplay'
import NarrativeRenderer from './components/NarrativeRenderer'
import './styles.css'


const QUICK_PROMPTS = [
  '전사 종합 진단 보고서',
  '부서별 등급 분포',
  '우수인재 보상 누락 보여줘',
  '부서별 워라밸 진단',
  '산업안전 위험 부서',
  '평가자 점수 분포 차이',
  '우수인재 보상 누락 기준이 뭐야',
]


function inferTitle(r: AnalyzeResponse): string {
  if (r.title) return r.title
  if (r.intent === 'explain') return '분석 기준 설명'
  return 'AI 분석 결과'
}


const INDICATOR_DESC: Record<string, string> = {
  'I-01': '직급별 등급-성과급 정합성과 부당 보상 후보를 함께 진단합니다.',
  'I-02': '재직·진급·등급·연봉 백분위가 동시에 어긋난 우수인재를 찾습니다.',
  'I-04': '부서별 S/A 등급 비율을 전사 평균과 대조해 편중 부서를 표시합니다.',
  'I-05': '평가자별 점수 표준편차·Z점수를 기준으로 평가 편향을 점검합니다.',
  'I-06': '연속 시즌의 등급 변동 패턴(상승/하락/V자/정체)을 추출합니다.',
  'I-07': '부서별 야근·야간·휴일근무·미인정 초과 등 워라밸 지표를 진단합니다.',
  'I-09': '주 52시간·연속근무 등 법규 위반이 의심되는 부서·사원을 식별합니다.',
  'I-12': '7개 분석을 통합한 전사 종합 진단입니다. 동시 적발 사원을 우선 검토하세요.',
}


function splitNarrative(text: string | undefined): { body: string; aiBox: string } {
  if (!text) return { body: '', aiBox: '' }
  const aiPatterns = ['[AI 박스]', '【AI 박스】', '## AI 박스', 'AI 박스:', 'AI 참고:']
  for (const m of aiPatterns) {
    const idx = text.indexOf(m)
    if (idx !== -1) {
      const body = text.slice(0, idx).replace(/\[본문\]/g, '').trim()
      const aiBox = text.slice(idx + m.length).trim()
      return { body, aiBox }
    }
  }
  return { body: text.replace(/\[본문\]/g, '').trim(), aiBox: '' }
}


const SUMMARY_LABEL: Record<string, string> = {
  n_evaluators: '평가자 수',
  n_evaluatees: '피평가자 수',
  n_candidates: '후보 수',
  total_violation_emps: '법규 위반 사원',
  underpaid_count: '보상 누락 후보',
  unfair_count: '부당 보상 후보',
  season_id: '시즌 ID',
}


function buildSummaryEntries(summary: Record<string, unknown> | undefined) {
  if (!summary) return []
  return Object.entries(summary)
    .filter(([k, v]) =>
      v !== null &&
      v !== undefined &&
      typeof v !== 'object' &&
      k !== 'mode' &&
      k !== 'skipped_reason'
    )
    .slice(0, 8)
    .map(([k, v]) => ({ label: SUMMARY_LABEL[k] ?? k, value: String(v) }))
}


// ─── 본문 + 하단 요약 ───
function NarrativeBody({
  body,
  summary,
}: {
  body: string
  summary: Record<string, unknown> | undefined
}) {
  const [expanded, setExpanded] = useState(false)
  const lines = body.split('\n')
  const nonEmptyCount = lines.filter(l => l.trim()).length
  const long = nonEmptyCount > 8 || body.length > 700
  const visibleBody = long && !expanded ? lines.slice(0, 6).join('\n') : body
  const entries = buildSummaryEntries(summary)
  if (!body && entries.length === 0) return null

  return (
    <div className="px-10 py-6">
      {body && (
        <>
          <NarrativeRenderer text={visibleBody} />
          {long && !expanded && <span className="text-gray-400">  …</span>}
          {long && (
            <button
              onClick={() => setExpanded(e => !e)}
              className="mt-3 text-[12px] text-[#1D9E75] hover:underline font-medium"
            >
              {expanded ? '접기 ▴' : `펼쳐보기 (전체 ${nonEmptyCount}줄) ▾`}
            </button>
          )}
        </>
      )}
      {entries.length > 0 && (
        <div className={body ? 'mt-5 pt-4' : ''}>
          <div className="text-[10px] uppercase tracking-wider text-gray-400 font-bold mb-2">요약</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-1.5">
            {entries.map((e, i) => (
              <div key={i} className="flex items-baseline justify-between text-[12px]">
                <span className="text-gray-500">{e.label}</span>
                <span className="text-gray-800 font-medium tabular-nums">{e.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}


function AiBox({ text }: { text: string }) {
  if (!text) return null
  return (
    <div className="px-10 py-5">
      <div className="bg-[#fafbfa] border-l-2 border-[#e5e7e5] rounded-xl p-4 flex items-start gap-3">
        <span className="text-[16px] mt-0.5">💡</span>
        <div className="flex-1">
          <div className="text-[10px] uppercase tracking-wider text-gray-500 font-bold mb-1">AI 참고</div>
          <div className="text-[13px] text-gray-600 whitespace-pre-wrap leading-relaxed">
            {text}
          </div>
        </div>
      </div>
    </div>
  )
}


// ─── 사용자 발화 버블 ───
function QueryBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[70%] bg-[#1D9E75] text-white px-4 py-2.5 rounded-2xl rounded-tr-md text-[13.5px] shadow-sm">
        {text}
      </div>
    </div>
  )
}


// ─── 한 턴의 결과 카드 ───
function TurnResultCard({
  result,
  isLatest,
  onDownload,
  reportSectionRef,
}: {
  result: AnalyzeResponse
  isLatest: boolean
  onDownload: () => void
  reportSectionRef?: RefObject<HTMLDivElement | null>
}) {
  const charts: ChartSpec[] = result.chart_specs ?? []
  const isStage2 = !!result.raw_result || charts.length > 0
  const { body: narrativeBody, aiBox: narrativeAiBox } = splitNarrative(result.narrative)
  const insightCards = result.raw_result
    ? buildInsightCards(result.indicator_id, result.raw_result)
    : []
  const priorities = result.indicator_id === 'I-12'
    ? (result.raw_result?.section_5_priorities as Array<{ level: number; category: string; summary: string; details?: unknown[] }> | undefined)
    : undefined
  const indicatorDesc = result.indicator_id ? INDICATOR_DESC[result.indicator_id] : undefined
  const showVisuals = result.intent === 'analyze' && !result.error

  if (result.intent === 'explain') {
    return (
      <div className="bg-white rounded-2xl shadow-md p-8">
        <div className="text-[12px] uppercase tracking-wider text-[#1D9E75] font-semibold mb-3">
          기준 설명
        </div>
        <NarrativeRenderer text={result.narrative ?? ''} />
      </div>
    )
  }

  if (result.intent === 'navigate') {
    return (
      <div className="bg-white rounded-2xl shadow-md p-8">
        <div className="text-[12px] uppercase tracking-wider text-[#1D9E75] font-semibold mb-3">
          페이지 안내
        </div>
        <div className="text-[14px] text-gray-700 leading-relaxed">
          {result.narrative}
        </div>
      </div>
    )
  }

  if (result.intent === 'unknown') {
    return (
      <div className="bg-white rounded-2xl shadow-md p-8 text-center text-gray-500 text-[13px]">
        {result.narrative}
      </div>
    )
  }

  if (result.error) {
    return (
      <div className="bg-red-50 border border-red-100 rounded-xl px-5 py-4 text-[13px] text-red-600">
        <div className="font-semibold mb-1">⚠ 분석 실패</div>
        <div>{result.error}</div>
      </div>
    )
  }

  if (!showVisuals) {
    return (
      <div className="bg-amber-50 border border-amber-100 rounded-xl p-5 text-[13px] text-amber-900">
        <div className="font-semibold mb-2">⚠ 응답 형식 인식 실패</div>
        <pre className="bg-white p-3 rounded text-[11px] overflow-auto max-h-[400px]">
          {JSON.stringify(result, null, 2)}
        </pre>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-white rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.06)] overflow-hidden"
    >
      <div className="bg-gradient-to-br from-[#1D9E75] to-[#15835f] text-white px-10 py-8">
        <div className="text-[10px] uppercase tracking-[0.2em] opacity-80 mb-2">
          {result.report_id ? `${result.report_id} · ${result.indicator_id ?? ''}` : 'PeopleCore HR Analysis'}
        </div>
        <h2 className="text-[26px] font-bold mb-1.5">{inferTitle(result)}</h2>
        {indicatorDesc && (
          <p className="text-[12px] opacity-90 leading-relaxed max-w-[780px]">{indicatorDesc}</p>
        )}
      </div>

      {(result.summary as { mode?: string })?.mode === 'INSUFFICIENT' && (
        <div className="px-10 py-6 bg-amber-50">
          <div className="flex items-start gap-3">
            <span className="text-[24px]">⚠️</span>
            <div>
              <div className="text-[14px] font-semibold text-amber-900 mb-1">분석 표본 부족</div>
              <div className="text-[13px] text-amber-800">
                {(result.summary as { skipped_reason?: string })?.skipped_reason || '분석 표본이 부족합니다.'}
              </div>
            </div>
          </div>
        </div>
      )}

      <NarrativeBody body={narrativeBody} summary={result.summary} />

      {isStage2 && (
        <div ref={isLatest ? reportSectionRef : undefined}>
          {insightCards.length > 0 && <InsightCards cards={insightCards} />}
          {priorities && <PrioritiesPanel priorities={priorities} />}
          {charts.length > 0 && (
            <div className="px-10 py-6">
              <div className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold mb-3">시각화</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {charts.map((c, i) => (<ChartSpecRenderer key={i} spec={c} />))}
              </div>
            </div>
          )}
          {result.raw_result && <DataSection raw={result.raw_result} />}
          {narrativeAiBox && <AiBox text={narrativeAiBox} />}
          {(result.markdown_report || result.saved_report_id || result.save_error) && (
            <div className="px-10 py-6 bg-[#f8faf9] flex items-center justify-between gap-3 flex-wrap">
              <div className="text-[13px] text-gray-600">
                {result.saved_report_id && (
                  <span className="text-[#1D9E75] font-semibold">
                    ✓ 내 파일함 &gt; {result.saved_folder_name ?? 'AI 보고서'} 폴더에 저장 완료
                    <span className="text-gray-500 font-normal ml-2">(file_id: {result.saved_report_id})</span>
                  </span>
                )}
                {result.save_error && (
                  <span className="text-red-600">✗ 저장 실패: {result.save_error}</span>
                )}
                {!result.saved_report_id && !result.save_error && (
                  <span className="text-gray-500">본 보고서는 진단 결과이며, 인사 결정의 단독 근거가 아닙니다.</span>
                )}
              </div>
              {result.markdown_report && (
                <button
                  onClick={onDownload}
                  className="px-4 py-2 text-[13px] rounded-lg border border-[#1D9E75] text-[#1D9E75] hover:bg-[#1D9E75] hover:text-white transition-colors"
                >
                  📥 markdown 다운로드
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}


function TurnView({
  turn,
  isLatest,
  loading,
  onDownload,
  reportSectionRef,
}: {
  turn: AiTurn
  isLatest: boolean
  loading: boolean
  onDownload: () => void
  reportSectionRef?: RefObject<HTMLDivElement | null>
}) {
  return (
    <section className="space-y-3">
      <QueryBubble text={turn.query} />
      {turn.result ? (
        <TurnResultCard
          result={turn.result}
          isLatest={isLatest}
          onDownload={onDownload}
          reportSectionRef={reportSectionRef}
        />
      ) : (
        <div className="bg-white rounded-2xl shadow-sm px-5 py-4 flex items-center gap-3">
          <div className="w-4 h-4 border-2 border-[#1D9E75] border-t-transparent rounded-full animate-spin shrink-0" />
          <div className="text-[13px] text-gray-700">
            {loading ? '분석 처리 중...' : '대기 중...'}
          </div>
        </div>
      )}
    </section>
  )
}


export default function ReportPage() {
  const {
    input, loading, error, turns, threadId, latestTurn,
    setInput, setLoading, setError, setThreadId,
    pushTurn, updateTurnResult, reset,
  } = useAiReport()
  const { user } = useAuth()
  const navigate = useNavigate()
  const canvasRef = useRef<HTMLDivElement>(null)
  const reportSectionRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const latestResult = latestTurn?.result ?? null

  // 로그인 사용자 인증 헤더 — 보고서 저장 시 X-User-Company, X-User-Id 로 사용
  const authHeaders = user
    ? { companyId: user.companyId, empId: Number(user.empId) }
    : undefined

  // 새 턴 추가 / 마지막 결과 갱신 시 → Stage 2 면 보고서, 아니면 맨 아래로 스크롤
  useEffect(() => {
    if (turns.length === 0) {
      canvasRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const t = window.setTimeout(() => {
      const isStage2 = !!latestResult?.raw_result || (latestResult?.chart_specs?.length ?? 0) > 0
      const target = isStage2 ? reportSectionRef.current : bottomRef.current
      target?.scrollIntoView({ behavior: 'smooth', block: isStage2 ? 'start' : 'end' })
    }, 120)
    return () => window.clearTimeout(t)
  }, [turns.length, latestResult])


  async function handleSend(message?: string) {
    const text = (message ?? input).trim()
    if (!text || loading) return
    setError(null)
    setInput('')
    setLoading(true)
    const turnId = pushTurn(text)

    // 스트리밍 — 토큰 단위 누적해서 narrative 점진 표시
    let streamingNarrative = ''
    let streamingResult: AnalyzeResponse | null = null

    try {
      await analyzeStream(
        text,
        {
          onToken: (chunk) => {
            streamingNarrative += chunk
            // 임시 result 로 화면 갱신 (intent='analyze' + narrative만)
            updateTurnResult(
              {
                intent: 'analyze',
                form: 'short',
                narrative: streamingNarrative,
                thread_id: threadId ?? '',
              } as AnalyzeResponse,
              turnId,
            )
          },
          onResult: (final) => {
            streamingResult = final
          },
          onError: (detail) => {
            setError(detail)
          },
        },
        threadId ?? undefined,
        authHeaders,
      )

      // 최종 응답으로 turn 덮어쓰기 (raw_result, next_action 등 다 포함)
      if (streamingResult) {
        updateTurnResult(streamingResult, turnId)
        const r = streamingResult as AnalyzeResponse
        if (r.thread_id) setThreadId(r.thread_id)
      }
    } catch (e) {
      const err = e as { message?: string }
      setError(err.message ?? '요청 실패')
    } finally {
      setLoading(false)
    }
  }


  async function handleHitlDecision(decision: 'yes' | 'no') {
    const action = latestResult?.next_action
    if (!action || action.type !== 'hitl' || !latestResult.thread_id) return
    const stageMap: Record<typeof action.stage, ResumeStage> = {
      ask_generate: 'generate',
      ask_save: 'save',
      ask_detail: 'detail',
      ask_navigate: 'navigate',
    }
    const stage = stageMap[action.stage]

    setLoading(true)
    setError(null)
    try {
      const res = await resume(latestResult.thread_id, stage, decision)
      updateTurnResult(res)   // HITL 은 같은 턴 내에서 진행 — 마지막 턴 갱신

      // emit_navigation 응답 — yes 결정 후 백엔드가 next_action.type='navigate' 로 url 내려줌
      if (res.next_action?.type === 'navigate' && res.next_action.url) {
        navigate(res.next_action.url)
      }
    } catch (e) {
      const err = e as { message?: string }
      setError(err.message ?? 'HITL 응답 실패')
    } finally {
      setLoading(false)
    }
  }


  function handleReset() {
    reset()
  }


  function handleDownload() {
    if (!latestResult?.markdown_report) return
    const blob = new Blob([latestResult.markdown_report], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `report_${latestResult.indicator_id ?? 'analysis'}_${Date.now()}.md`
    a.click()
    URL.revokeObjectURL(url)
  }


  const hitlAction = latestResult?.next_action?.type === 'hitl' ? latestResult.next_action : null
  const hasNextAction = !!hitlAction
  const isFirstLoad = loading && turns.length === 0

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#eceeec]">
      {/* 헤더 */}
      <div className="px-8 py-4 bg-white flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-[18px] font-semibold text-[#374151]">AI 분석 리포트</h1>
          <div className="text-[11px] text-gray-400 mt-0.5">
            조직 단위 HR 진단 — 자연어로 묻고, 표·차트로 받아 봅니다.
            {turns.length > 0 && (
              <span className="ml-2 text-[#1D9E75]">· 같은 세션에서 {turns.length}턴 진행 중</span>
            )}
          </div>
        </div>
        <button
          onClick={handleReset}
          disabled={loading}
          className="px-3 py-1.5 text-[12px] rounded-lg border border-[#eef0ef] text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          새 리포트
        </button>
      </div>

      {/* === 메인 도화지 === */}
      <div ref={canvasRef} className="flex-1 overflow-y-auto px-8 py-8">
        <div className="max-w-[1100px] mx-auto">

          {/* 빈 상태 */}
          {!loading && !error && turns.length === 0 && (
            <div className="bg-white rounded-2xl shadow-md p-16 text-center">
              <div className="text-[64px] mb-5 opacity-40">📊</div>
              <h2 className="text-[22px] font-bold text-gray-700 mb-2">조직 단위 HR 분석</h2>
              <p className="text-[13px] text-gray-400 mb-8">
                자연어로 분석을 요청하세요. 부서·전사 단위 진단·종합 보고서·기준 설명 모두 가능합니다.
              </p>
              <div className="flex flex-wrap justify-center gap-2 max-w-[820px] mx-auto">
                {QUICK_PROMPTS.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(p)}
                    className="px-4 py-2 text-[12px] rounded-full bg-white border border-[#eef0ef] hover:border-[#1D9E75] hover:text-[#1D9E75] text-gray-600 transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 첫 호출 큰 로딩 */}
          {isFirstLoad && (
            <div className="bg-white rounded-2xl shadow-md p-16 text-center">
              <div className="flex flex-col items-center gap-4">
                <div className="w-10 h-10 border-2 border-[#1D9E75] border-t-transparent rounded-full animate-spin" />
                <div className="text-[15px] text-gray-700 font-medium">데이터 처리 중입니다...</div>
                <div className="text-[12px] text-gray-400">다소 시간이 소요될 수 있습니다.</div>
              </div>
            </div>
          )}

          {/* 에러 */}
          {error && (
            <div className="bg-red-50 border border-red-100 rounded-xl px-5 py-4 text-[13px] text-red-600 mb-4">
              <div className="font-semibold mb-1">⚠ 분석 실패</div>
              <div>{error}</div>
            </div>
          )}

          {/* 턴 리스트 */}
          {turns.length > 0 && (
            <div className="space-y-8">
              {turns.map((t, i) => (
                <TurnView
                  key={t.id}
                  turn={t}
                  isLatest={i === turns.length - 1}
                  loading={loading && i === turns.length - 1}
                  onDownload={handleDownload}
                  reportSectionRef={i === turns.length - 1 ? reportSectionRef : undefined}
                />
              ))}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* HITL 게이트 */}
      <AnimatePresence>
        {hitlAction && (
          <HitlGatePanel
            action={hitlAction}
            loading={loading}
            onYes={() => handleHitlDecision('yes')}
            onNo={() => handleHitlDecision('no')}
          />
        )}
      </AnimatePresence>

      {/* 입력창 */}
      <div className="bg-white px-8 py-3 shrink-0">
        <div className="max-w-[1100px] mx-auto flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            disabled={loading || hasNextAction}
            placeholder={
              hasNextAction
                ? '위 게이트에서 결정하세요'
                : turns.length > 0
                  ? '후속 질문 — 직전 결과는 위에 그대로 남습니다'
                  : '분석 요청을 입력하세요 (예: 전사 종합 진단)'
            }
            className="flex-1 px-4 py-2.5 text-[13px] rounded-lg border border-[#eef0ef] focus:outline-none focus:border-[#1D9E75] disabled:bg-gray-50 disabled:cursor-not-allowed"
          />
          <button
            onClick={() => handleSend()}
            disabled={loading || hasNextAction || !input.trim()}
            className="px-6 py-2.5 text-[13px] font-medium rounded-lg bg-[#1D9E75] text-white hover:bg-[#178a65] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            전송
          </button>
        </div>
      </div>
    </div>
  )
}
