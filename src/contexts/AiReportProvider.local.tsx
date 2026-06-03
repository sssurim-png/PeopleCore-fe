// 로컬 전용 — AI 리포트 작업 중 격리 영역. .gitignore (AiReport*) 처리.
// App.tsx 의 import.meta.glob 가 이 파일을 발견하면 AiReportProvider 활성화.
export { AiReportProvider as default } from './AiReportContext'
