import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { HrAdminSessionProvider, useHrAdminSession, formatRemaining } from './contexts/HrAdminSessionContext'
import ProtectedRoute from './components/auth/ProtectedRoute'
import Header from './components/layout/Header'
import Sidebar from './components/layout/Sidebar'
import { DEFAULT_MENU_ORDER, type MenuKey } from './components/layout/sidebarMenu'
import {
  fetchMyMenuSettings,
  updateMyMenuSettings,
  MENU_CODE_TO_KEY,
  MENU_KEY_TO_CODE,
} from './api/menuSetting'
import type { MenuSettingItem } from './api/menuSetting'
import DashboardPage from './pages/dashboard/DashboardPage'
import ApprovalModalHost from './components/approval/ApprovalModalHost'
import OrgChartModal from './components/modals/OrgChartModal'
import MenuSettingsModal from './components/modals/MenuSettingsModal'
import HRAdminPinModal from './components/modals/HRAdminPinModal'
import { hrAdminPinApi } from './api/hrAdminPin'
import GlobalAlertHost, { installGlobalAlert } from './components/common/GlobalAlertHost'

// [REPORT] 작업 중 격리 영역 — 로컬에 ReportProvider.local.tsx 존재 시에만 실제 Provider 활성화.
// .gitignore (Report) 로 커버되어 다른 팀원 환경에선 Fragment 로 fallback.
const aiReportMods = import.meta.glob('./contexts/AiReportProvider.local.tsx', { eager: true })
const AiReportProvider =
  (Object.values(aiReportMods)[0] as { default?: React.ComponentType<{ children: React.ReactNode }> })?.default ??
  (({ children }: { children: React.ReactNode }) => <>{children}</>)

const MessengerPanel = lazy(() => import('./components/messenger/MessengerPanel'))

const CalendarPage = lazy(() => import('./pages/calendar/CalendarPage'))
const SalaryPage = lazy(() => import('./pages/salary/SalaryPage'))
const ApprovalPage = lazy(() => import('./pages/approval/ApprovalPage'))
const BoardPage = lazy(() => import('./pages/board/BoardPage'))
const OrgChartPage = lazy(() => import('./pages/org/OrgChartPage'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const FindEmailPage = lazy(() => import('./pages/auth/FindEmailPage'))
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'))
const MessengerPage = lazy(() => import('./pages/messenger/MessengerPage'))
const DrivePage = lazy(() => import('./pages/drive/DrivePage'))
const OrgManagementPage = lazy(() => import('./pages/org-management/OrgManagementPage'))
const HRAdminPage = lazy(() => import('./pages/hr-admin/HRAdminPage'))
const EvalLayout = lazy(() => import('./pages/eval/EvalLayout'))
const EvalAdminPage = lazy(() => import('./pages/eval-admin/EvalAdminPage'))
const HRLayout = lazy(() => import('./pages/hr/HRLayout'))
const AttendancePage = lazy(() => import('./pages/attendance/AttendancePage'))
const AttendanceAdminPage = lazy(() => import('./pages/attendance-admin/AttendanceAdminPage'))
const PayrollLayout = lazy(() => import('./pages/payroll/PayrollLayout'))
const FileBoxAdminPage = lazy(() => import('./pages/filebox-admin/FileBoxAdminPage'))

function PageFallback() {
  return (
    <div className="flex items-center justify-center w-full h-full text-sm text-gray-500">
      <i className="fa-solid fa-spinner fa-spin mr-2" />
      불러오는 중...
    </div>
  )
}

installGlobalAlert()

function MainLayout() {
  const { isHRAdmin, isHRSuperAdmin } = useAuth()
  const [menuSettingsOpen, setMenuSettingsOpen] = useState(false)
  const [orgChartOpen, setOrgChartOpen] = useState(false)
  const [orgChartInitial, setOrgChartInitial] = useState<{ empId?: string; deptId?: string }>({})
  const [messengerOpen, setMessengerOpen] = useState(false)
  const [messengerTarget, setMessengerTarget] = useState<{ userId: string; userName: string } | null>(null)
  const [pinModalOpen, setPinModalOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [menuSettings, setMenuSettings] = useState<MenuSettingItem[] | null>(null)
  const dirtyRef = useRef(false)

  useEffect(() => {
    fetchMyMenuSettings()
      .then(setMenuSettings)
      .catch(err => {
        console.warn('[menu-settings] 로드 실패 - 기본값 사용:', err)
      })
  }, [])

const { menuVisibility, menuOrder, toggleableKeys } = useMemo(() => {
    if (!menuSettings) {
      return {
        menuVisibility: { approval: true, attendance: true, leave: true } as Record<string, boolean>,
        menuOrder: DEFAULT_MENU_ORDER,
        toggleableKeys: new Set<MenuKey>(['approval', 'attendance', 'leave']),
      }
    }
    const sorted = [...menuSettings].sort((a, b) => a.sortOrder - b.sortOrder)
    const vis: Record<string, boolean> = {}
    const order: MenuKey[] = []
    const toggleable = new Set<MenuKey>()
    sorted.forEach(m => {
      const key = MENU_CODE_TO_KEY[m.menuCode]
      if (!key) return
      vis[key] = m.isVisible
      order.push(key)
      if (m.toggleable) toggleable.add(key)
    })
    return { menuVisibility: vis, menuOrder: order, toggleableKeys: toggleable }
  }, [menuSettings])

  const toggleMenuVisibility = (key: string) => {
    const code = MENU_KEY_TO_CODE[key as MenuKey]
    if (!code) return
    setMenuSettings(prev => {
      if (!prev) return prev
      return prev.map(m => (m.menuCode === code ? { ...m, isVisible: !m.isVisible } : m))
    })
    dirtyRef.current = true
  }

  const handleReorder = (next: MenuKey[]) => {
    setMenuSettings(prev => {
      if (!prev) return prev
      const byCode = new Map(prev.map(m => [m.menuCode, m]))
      const result: MenuSettingItem[] = []
      next.forEach((key, idx) => {
        const code = MENU_KEY_TO_CODE[key]
        if (!code) return
        const item = byCode.get(code)
        if (item) {
          result.push({ ...item, sortOrder: idx + 1 })
          byCode.delete(code)
        }
      })
      let tail = result.length
      byCode.forEach(item => {
        tail += 1
        result.push({ ...item, sortOrder: tail })
      })
      return result
    })
    dirtyRef.current = true
  }

  const handleMenuSettingsClose = async () => {
    setMenuSettingsOpen(false)
    if (!dirtyRef.current || !menuSettings) return
    dirtyRef.current = false
    try {
      const payload = menuSettings.map(m => ({
        menuCode: m.menuCode,
        isVisible: m.isVisible,
        sortOrder: m.sortOrder,
      }))
      const updated = await updateMyMenuSettings(payload)
      setMenuSettings(updated)
    } catch (err) {
      console.error('[menu-settings] 저장 실패:', err)
    }
  }

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ empId?: string; deptId?: string }>).detail || {}
      setOrgChartInitial(detail)
      setOrgChartOpen(true)
    }
    window.addEventListener('open-orgchart', handler)
    return () => window.removeEventListener('open-orgchart', handler)
  }, [])

  useEffect(() => {
    const handler = () => setPinModalOpen(true)
    window.addEventListener('open-hr-admin-pin', handler)
    return () => window.removeEventListener('open-hr-admin-pin', handler)
  }, [])

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Header
        onOpenMessenger={() => { setMessengerTarget(null); setMessengerOpen(true) }}
        onToggleSidebar={() => setSidebarOpen(true)}
      />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          isHRAdmin={isHRAdmin}
          isHRSuperAdmin={isHRSuperAdmin}
          menuVisibility={menuVisibility}
          menuOrder={menuOrder}
          serverControlled={menuSettings !== null}
          onOpenMenuSettings={() => setMenuSettingsOpen(true)}
          onOpenOrgChart={() => setOrgChartOpen(true)}
          onOpenHRAdmin={() => setPinModalOpen(true)}
          mobileOpen={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
        />
        <main className="flex-1 flex flex-col overflow-hidden">
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/salary" element={<SalaryPage />} />
              <Route path="/approval" element={<ApprovalPage />} />
              <Route path="/org" element={<OrgChartPage />} />
              <Route path="/drive" element={<DrivePage />} />
              <Route path="/board" element={<BoardPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/attendance-admin" element={<AttendanceAdminPage />} />
              <Route path="/org-management/*" element={<OrgManagementPage />} />

              <Route path="/eval/*" element={<EvalLayout />} />
              <Route path="/eval-admin" element={<EvalAdminPage />} />
              <Route path="/hr/*" element={<HRLayout />} />
              <Route path="/payroll/*" element={<PayrollLayout />} />
              <Route path="/filebox-admin" element={<FileBoxAdminPage />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      <MenuSettingsModal
        isOpen={menuSettingsOpen}
        onClose={handleMenuSettingsClose}
        menuVisibility={menuVisibility}
        onToggle={toggleMenuVisibility}
        isHRAdmin={isHRAdmin}
        menuOrder={menuOrder}
        onReorder={handleReorder}
        serverControlled={menuSettings !== null}
        toggleableKeys={toggleableKeys}
      />
      <OrgChartModal
        isOpen={orgChartOpen}
        onClose={() => { setOrgChartOpen(false); setOrgChartInitial({}) }}
        onOpenMessenger={(userId, userName) => { setMessengerTarget({ userId, userName }); setMessengerOpen(true) }}
        initialEmpId={orgChartInitial.empId}
        initialDeptId={orgChartInitial.deptId}
      />
      {messengerOpen && (
        <Suspense fallback={null}>
          <MessengerPanel
            isOpen={messengerOpen}
            onClose={() => { setMessengerOpen(false); setMessengerTarget(null) }}
            initialUserId={messengerTarget?.userId}
            initialUserName={messengerTarget?.userName}
          />
        </Suspense>
      )}
      <HRAdminPinModal
        isOpen={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onVerified={() => { window.location.href = '/hr-admin' }}
      />
    </div>
  )
}

function HrAdminSessionBadge() {
  const { hasSession, remainingMs, clearSession, startSession } = useHrAdminSession()
  const [extending, setExtending] = useState(false)
  if (!hasSession) return null
  const warn = remainingMs < 60_000

  const handleExtend = async () => {
    if (extending) return
    setExtending(true)
    try {
      const { data } = await hrAdminPinApi.extend()
      startSession(data.hrAdminToken, data.expiresInSeconds)
    } catch {
      // 실패는 조용히 무시 — 세션 만료 시 자동 로그아웃 흐름으로 흡수됨
    } finally {
      setExtending(false)
    }
  }

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-medium ${
        warn
          ? 'border-red-300 bg-red-50 text-red-600'
          : 'border-[#1D9E75]/30 bg-[#f0faf6] text-[#1D9E75]'
      }`}
      title="인사통합 PIN 인증 세션"
    >
      <i className="fa-solid fa-shield-halved" />
      <span>인사통합</span>
      <span className="tabular-nums">· {formatRemaining(remainingMs)}</span>
      <button
        onClick={handleExtend}
        disabled={extending}
        className="ml-1 relative inline-flex items-center justify-center min-w-[44px] px-2 py-0.5 text-[10px] rounded-full border border-current opacity-70 hover:opacity-100 disabled:opacity-60 disabled:cursor-wait transition-opacity"
        title="15분 연장"
      >
        <i
          className="fa-solid fa-spinner fa-spin text-[9px] absolute left-1.5 top-1/2 -translate-y-1/2"
          style={{ opacity: extending ? 1 : 0 }}
          aria-hidden
        />
        <span>연장</span>
      </button>
      <button
        onClick={clearSession}
        className="ml-1 text-[10px] opacity-60 hover:opacity-100"
        title="세션 종료"
      >
        <i className="fa-solid fa-xmark" />
      </button>
    </div>
  )
}

function HRAdminLayout() {
  const navigate = useNavigate()
  const { hasSession } = useHrAdminSession()
  const [messengerOpen, setMessengerOpen] = useState(false)
  const [messengerTarget, setMessengerTarget] = useState<{ userId: string; userName: string } | null>(null)

  useEffect(() => {
    if (!hasSession) {
      navigate('/', { replace: true })
    }
  }, [hasSession, navigate])

  if (!hasSession) return null

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Header
        onOpenMessenger={() => { setMessengerTarget(null); setMessengerOpen(true) }}
        extraRight={<HrAdminSessionBadge />}
      />
      <div className="flex flex-1 overflow-hidden">
        <Suspense fallback={<PageFallback />}>
          <HRAdminPage />
        </Suspense>
      </div>
      {messengerOpen && (
        <Suspense fallback={null}>
          <MessengerPanel
            isOpen={messengerOpen}
            onClose={() => { setMessengerOpen(false); setMessengerTarget(null) }}
            initialUserId={messengerTarget?.userId}
            initialUserName={messengerTarget?.userName}
          />
        </Suspense>
      )}
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <HrAdminSessionProvider>
        <AiReportProvider>
        <GlobalAlertHost />
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/find-email" element={<FindEmailPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/hr-admin" element={<ProtectedRoute><HRAdminLayout /></ProtectedRoute>} />
            <Route path="/messenger" element={<ProtectedRoute><MessengerPage /></ProtectedRoute>} />
            <Route path="/dashboard/*" element={<ProtectedRoute><MainLayout /></ProtectedRoute>} />
            <Route path="/*" element={<ProtectedRoute><MainLayout /></ProtectedRoute>} />
          </Routes>
        </Suspense>
        <ApprovalModalHost />
        </AiReportProvider>
        </HrAdminSessionProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
