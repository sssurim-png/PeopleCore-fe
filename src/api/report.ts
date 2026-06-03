/**
 * PeopleCore HR 분석 AI (FastAPI) 클라이언트.
 *
 * 분석 서비스 — 조직(부서·전사) 단위 진단 + HITL 두 단계 (생성 → 저장).
 * 격리 원칙: 본인 PeopleCore http.ts 와 별도 axios 인스턴스 사용.
 */
import axios from 'axios'

const AI_BASE_URL = (import.meta.env.VITE_AI_API_URL as string) || 'http://localhost:8000'

const aiClient = axios.create({
  baseURL: AI_BASE_URL,
  timeout: 300_000,  // 5분 — sLLM CPU 추론 대비
})

// ============================================================
// 타입
// ============================================================

export type Intent = 'analyze' | 'explain' | 'navigate' | 'unknown'
export type ResponseForm = 'short' | 'report'

export interface ChartDataset {
  label: string
  data:
    | { x: string; y: number; color?: string; tooltip?: string }[]
    | { label: string; value: number; color?: string }[]
  type?: 'bar' | 'line' | 'pie'
  color?: string
}

export interface ChartSpec {
  type: 'bar' | 'line' | 'pie' | 'doughnut'
  title: string
  subtitle?: string
  x_label?: string
  y_label?: string
  stacked?: boolean
  horizontal?: boolean
  datasets: ChartDataset[]
}

export type HitlStage = 'ask_generate' | 'ask_save' | 'ask_detail' | 'ask_navigate'

export interface HitlNextAction {
  type: 'hitl'
  stage: HitlStage
  question: string
  options: ('yes' | 'no')[]
}

export interface NavigateNextAction {
  type: 'navigate'
  url: string
  label: string
  hint?: string
}

export type NextAction = HitlNextAction | NavigateNextAction

export interface AnalyzeResponse {
  intent: Intent
  form?: ResponseForm
  indicator_id?: string
  report_id?: string
  title?: string
  narrative?: string
  summary?: Record<string, unknown>
  raw_result?: Record<string, unknown>
  chart_specs?: ChartSpec[]
  next_action?: NextAction
  markdown_report?: string
  saved_report_id?: number       // filevault FileItem id
  saved_folder_id?: number       // 부모 폴더 id (PERSONAL > AI 보고서)
  saved_folder_name?: string     // 부모 폴더 이름 (예: "AI 보고서")
  save_status?: 'success' | 'failed'
  save_error?: string
  sources?: Array<{
    indicator_id: string
    report_id: string
    section: string
    rrf_score: number
  }>
  thread_id: string
  error?: string
}

export interface AnalyzeRequest {
  query: string
  thread_id?: string
}

export type ResumeStage = 'generate' | 'save' | 'detail' | 'navigate'

export interface ResumeRequest {
  thread_id: string
  decision: 'yes' | 'no'
  stage: ResumeStage
}

export interface ToolMeta {
  name: string
  title: string
  report_id: string
}

// ============================================================
// API 함수
// ============================================================

/**
 * 첫 호출 — 분석 또는 설명. report 형식이면 next_action 으로 HITL 시작.
 *
 * @param query  자연어 발화
 * @param threadId  기존 세션 재사용 시 (선택)
 * @param authHeaders  보고서 저장 시 필요한 헤더 (X-User-Company, X-User-Id)
 */
export async function analyze(
  query: string,
  threadId?: string,
  authHeaders?: { companyId?: string; empId?: number }
): Promise<AnalyzeResponse> {
  const body: AnalyzeRequest = { query }
  if (threadId) body.thread_id = threadId

  const headers: Record<string, string> = {}
  if (authHeaders?.companyId) headers['X-User-Company'] = authHeaders.companyId
  if (authHeaders?.empId !== undefined) headers['X-User-Id'] = String(authHeaders.empId)

  const res = await aiClient.post<AnalyzeResponse>('/analyze', body, { headers })
  return res.data
}


// ─── 스트리밍 (SSE) ───
export type StreamEventType = 'status' | 'token' | 'result' | 'error'

export interface StreamCallbacks {
  /** "분석 시작", "도구 실행 중" 같은 진행 상황 */
  onStatus?: (stage: string, message: string) => void
  /** narrative 토큰 (점진 누적해서 화면에 표시) */
  onToken?: (text: string) => void
  /** 최종 전체 AnalyzeResponse (raw_result, next_action 등 포함) */
  onResult?: (result: AnalyzeResponse) => void
  /** 에러 */
  onError?: (detail: string) => void
}

/**
 * Server-Sent Events 로 분석 스트리밍.
 * narrative 가 토큰 단위로 들어와서 점진 렌더링 가능.
 * 최종 result 가 도착하면 raw_result · next_action 등 다 들어있음 → 기존 흐름 호환.
 */
export async function analyzeStream(
  query: string,
  callbacks: StreamCallbacks,
  threadId?: string,
  authHeaders?: { companyId?: string; empId?: number },
  signal?: AbortSignal,
): Promise<void> {
  const body: AnalyzeRequest = { query }
  if (threadId) body.thread_id = threadId

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (authHeaders?.companyId) headers['X-User-Company'] = authHeaders.companyId
  if (authHeaders?.empId !== undefined) headers['X-User-Id'] = String(authHeaders.empId)

  const res = await fetch(`${AI_BASE_URL}/analyze/stream`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal,
  })
  if (!res.ok || !res.body) {
    throw new Error(`stream failed: ${res.status}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    // SSE 는 '\n\n' 로 메시지 구분
    const messages = buffer.split('\n\n')
    buffer = messages.pop() ?? ''

    for (const msg of messages) {
      if (!msg.trim()) continue
      const lines = msg.split('\n')
      let event: StreamEventType = 'status'
      let dataRaw = ''
      for (const line of lines) {
        if (line.startsWith('event:')) event = line.slice(6).trim() as StreamEventType
        else if (line.startsWith('data:')) dataRaw += line.slice(5).trim()
      }
      if (!dataRaw) continue
      try {
        const data = JSON.parse(dataRaw)
        if (event === 'status') callbacks.onStatus?.(data.stage, data.message)
        else if (event === 'token') callbacks.onToken?.(data.text)
        else if (event === 'result') callbacks.onResult?.(data as AnalyzeResponse)
        else if (event === 'error') callbacks.onError?.(data.detail)
      } catch {
        // 무시
      }
    }
  }
}

/**
 * HITL 결정 받아 그래프 재개.
 *
 * stage:
 *   "generate" — "보고서 문서를 생성할까요?" 의 응답
 *   "save"     — "내 파일함의 'AI 보고서' 폴더에 저장할까요?" 의 응답
 */
export async function resume(
  threadId: string,
  stage: ResumeStage,
  decision: 'yes' | 'no'
): Promise<AnalyzeResponse> {
  const body: ResumeRequest = { thread_id: threadId, stage, decision }
  const res = await aiClient.post<AnalyzeResponse>('/analyze/resume', body)
  return res.data
}

/**
 * 등록된 분석 도구 목록.
 */
export async function listTools(): Promise<Record<string, ToolMeta>> {
  const res = await aiClient.get<Record<string, ToolMeta>>('/tools')
  return res.data
}

/**
 * 분석 도구 직접 호출 (디버깅·검증용 — LLM 우회).
 */
export async function callTool(
  indicatorId: string,
  params: Record<string, unknown> = {}
): Promise<Record<string, unknown>> {
  const res = await aiClient.post<Record<string, unknown>>(
    `/tool/${indicatorId}`,
    { params }
  )
  return res.data
}
