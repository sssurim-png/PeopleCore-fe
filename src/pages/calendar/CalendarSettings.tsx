import { useState, useRef, useEffect, useCallback } from 'react'
import type { SharedCalendar } from './types'
import { CALENDAR_PALETTE } from './types'
import { interestCalendarApi } from '../../api/calendar'
import type { InterestCalendarRes, ShareRequestRes } from '../../api/calendar'

type SettingsTab = 'my-calendar' | 'subscription'
type SubFilter = 'registered' | 'viewers'

// ISO 문자열을 "YYYY-MM-DD HH:mm:ss" 형식으로
function formatDateTime(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

interface CalendarSettingsProps {
  onClose: () => void
  myCalendars: SharedCalendar[]
  onAddMyCalendar: (name: string) => void
  onUpdateMyCalendar: (id: string, name: string, color?: string, isPublic?: boolean) => void
  onDeleteMyCalendar: (id: string) => void
  onReorderMyCalendars: (ids: string[]) => void
}

export default function CalendarSettings({ onClose, myCalendars, onAddMyCalendar, onUpdateMyCalendar, onDeleteMyCalendar, onReorderMyCalendars }: CalendarSettingsProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('my-calendar')

  return (
    <div className="flex-1 overflow-y-auto p-8">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">캘린더 관리</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
          <i className="fas fa-times text-lg" />
        </button>
      </div>

      {/* 탭 */}
      <div className="flex border-b border-gray-200 mb-6">
        <button onClick={() => setActiveTab('my-calendar')} className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${activeTab === 'my-calendar' ? 'border-gray-800 text-gray-800' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
          내 캘린더 관리
        </button>
        <button onClick={() => setActiveTab('subscription')} className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${activeTab === 'subscription' ? 'border-gray-800 text-gray-800' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
          관심 캘린더 관리
        </button>
      </div>

      {activeTab === 'my-calendar' && <MyCalendarManageView myCalendars={myCalendars} onAdd={onAddMyCalendar} onUpdate={onUpdateMyCalendar} onDelete={onDeleteMyCalendar} onReorder={onReorderMyCalendars} />}
      {activeTab === 'subscription' && <SubscriptionView />}
    </div>
  )
}

// ── 내 캘린더 관리 ──
function MyCalendarManageView({ myCalendars, onAdd, onUpdate, onDelete, onReorder }: { myCalendars: SharedCalendar[]; onAdd: (name: string) => void; onUpdate: (id: string, name: string, color?: string, isPublic?: boolean) => void; onDelete: (id: string) => void; onReorder: (ids: string[]) => void }) {
  const [addMode, setAddMode] = useState(false)
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('')
  const [colorPickerId, setColorPickerId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const dragItem = useRef<number | null>(null)
  const dragOverItem = useRef<number | null>(null)

  // 기본 캘린더(내 일정, 휴가 일정 등 isDefault=true)는 수정/삭제/이동 불가
  const defaultCals = myCalendars.filter(c => c.isDefault)
  const sortableCalendars = myCalendars.filter(c => !c.isDefault)

  const handleDragStart = (idx: number) => { dragItem.current = idx }
  const handleDragEnter = (idx: number) => { dragOverItem.current = idx }
  const handleDragEnd = () => {
    if (dragItem.current === null || dragOverItem.current === null) return
    const items = [...sortableCalendars]
    const dragged = items.splice(dragItem.current, 1)[0]
    items.splice(dragOverItem.current, 0, dragged)
    dragItem.current = null
    dragOverItem.current = null
    onReorder([...defaultCals.map(c => c.id), ...items.map(c => c.id)])
  }

  return (
    <div>
      <p className="text-xs text-gray-500 mb-4">내 캘린더를 추가, 수정, 삭제할 수 있습니다. 기본 캘린더는 이름 수정/삭제/이동할 수 없습니다.</p>

      <div className="mb-4">
        <button onClick={() => { setAddMode(true); setNewName('') }} className="px-3 py-1.5 text-[12px] border border-gray-200 rounded hover:bg-gray-50">+ 캘린더 추가</button>
      </div>

      <div className="border border-gray-200 rounded-lg overflow-visible">
        {/* 기본 캘린더 (고정, 여러 개 가능) */}
        {defaultCals.map(cal => (
          <div key={cal.id} className="flex items-center gap-3 px-4 py-2.5 border-b border-gray-100 hover:bg-[#f2faf6] transition-colors">
            <div className="w-4 text-gray-300 text-center"><i className="fas fa-lock text-[9px]" /></div>
            <div className="relative">
              <button onClick={() => setColorPickerId(colorPickerId === cal.id ? null : cal.id)} className="w-3 h-3 rounded-full shrink-0 hover:ring-2 hover:ring-gray-300" style={{ backgroundColor: cal.color }} />
              {colorPickerId === cal.id && (
                <div className="absolute left-0 top-5 z-50 bg-white border border-gray-200 rounded-lg shadow-lg p-2" style={{ width: '132px' }}>
                  <div className="grid grid-cols-6 gap-1">
                    {CALENDAR_PALETTE.map(c => (
                      <button key={c} onClick={() => { onUpdate(cal.id, cal.name, c); setColorPickerId(null) }}
                        className="w-4 h-4 rounded-full border-2 hover:scale-110 transition-transform"
                        style={{ backgroundColor: c, borderColor: c === cal.color ? '#1f2937' : 'transparent' }} />
                    ))}
                  </div>
                </div>
              )}
            </div>
            <span className="text-xs text-gray-800 flex-1">{cal.name}<span className="text-[10px] text-gray-400 ml-1">(기본)</span></span>
            <button
              onClick={() => onUpdate(cal.id, cal.name, undefined, !(cal.isPublic ?? true))}
              className={`text-[11px] hover:underline ${(cal.isPublic ?? true) ? 'text-[#2e9e6e]' : 'text-gray-400'}`}
            >
              {(cal.isPublic ?? true) ? '공개' : '비공개'}
            </button>
          </div>
        ))}

        {/* 정렬 가능한 캘린더들 */}
        {sortableCalendars.map((cal, idx) => (
          <div
            key={cal.id}
            draggable
            onDragStart={() => handleDragStart(idx)}
            onDragEnter={() => handleDragEnter(idx)}
            onDragEnd={handleDragEnd}
            onDragOver={e => e.preventDefault()}
            className="flex items-center gap-3 px-4 py-2.5 border-b border-gray-100 hover:bg-[#f2faf6] transition-colors cursor-grab active:cursor-grabbing active:bg-[#e8f5f0]"
          >
            <div className="w-4 text-gray-300 text-center"><i className="fas fa-grip-vertical text-[10px]" /></div>
            <div className="relative">
              <button onClick={() => setColorPickerId(colorPickerId === cal.id ? null : cal.id)} className="w-3 h-3 rounded-full shrink-0 hover:ring-2 hover:ring-gray-300" style={{ backgroundColor: cal.color }} />
              {colorPickerId === cal.id && (
                <div className={`absolute left-0 z-50 bg-white border border-gray-200 rounded-lg shadow-lg p-2 ${idx >= sortableCalendars.length - 2 ? 'bottom-5' : 'top-5'}`} style={{ width: '132px' }}>
                  <div className="grid grid-cols-6 gap-1">
                    {CALENDAR_PALETTE.map(c => (
                      <button key={c} onClick={() => { onUpdate(cal.id, cal.name, c); setColorPickerId(null) }}
                        className="w-4 h-4 rounded-full border-2 hover:scale-110 transition-transform"
                        style={{ backgroundColor: c, borderColor: c === cal.color ? '#1f2937' : 'transparent' }} />
                    ))}
                  </div>
                </div>
              )}
            </div>
            {editingId === cal.id ? (
              <>
                <input type="text" value={editName} onChange={e => setEditName(e.target.value)} className="text-xs border border-gray-200 rounded px-2 py-1 outline-none focus:border-[#2e9e6e] flex-1" autoFocus />
                <button onClick={() => { if (editName.trim()) { onUpdate(cal.id, editName.trim(), editColor || undefined); setEditingId(null) } }} className="text-[11px] text-[#2e9e6e] hover:underline">저장</button>
                <button onClick={() => setEditingId(null)} className="text-[11px] text-gray-400 hover:underline">취소</button>
              </>
            ) : (
              <>
                <span className="text-xs text-gray-800 flex-1">{cal.name}</span>
                <button onClick={() => { setEditingId(cal.id); setEditName(cal.name); setEditColor(cal.color) }} className="text-[11px] text-gray-500 hover:text-[#2e9e6e] hover:underline">수정</button>
                <button onClick={() => setDeleteId(cal.id)} className="text-[11px] text-red-500 hover:underline">삭제</button>
                <button
                  onClick={() => onUpdate(cal.id, cal.name, undefined, !(cal.isPublic ?? true))}
                  className={`text-[11px] hover:underline ${(cal.isPublic ?? true) ? 'text-[#2e9e6e]' : 'text-gray-400'}`}
                >
                  {(cal.isPublic ?? true) ? '공개' : '비공개'}
                </button>
              </>
            )}
          </div>
        ))}

        {/* 추가 행 (하단) */}
        {addMode && (
          <div className="flex items-center gap-3 px-4 py-2.5 bg-[#f0f9f6] border-t border-gray-100">
            <div className="w-4" />
            <div className="w-3 h-3 rounded-full bg-[#3b82f6] shrink-0" />
            <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="캘린더 이름" className="text-xs border border-gray-200 rounded px-2 py-1 outline-none focus:border-[#2e9e6e] flex-1" autoFocus />
            <button onClick={() => { if (newName.trim()) { onAdd(newName.trim()); setAddMode(false) } }} className="text-[11px] text-[#2e9e6e] hover:underline">확인</button>
            <button onClick={() => setAddMode(false)} className="text-[11px] text-gray-400 hover:underline">취소</button>
          </div>
        )}
      </div>

      {/* 삭제 확인 모달 */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={() => setDeleteId(null)} />
          <div className="relative bg-white rounded-xl shadow-xl w-[min(340px,calc(100vw-24px))] p-6 text-center">
            <p className="text-sm text-gray-800 mb-1 font-medium">'{myCalendars.find(c => c.id === deleteId)?.name}'을 삭제하시겠습니까?</p>
            <p className="text-xs text-gray-400 mb-5">해당 캘린더의 일정도 함께 삭제됩니다.</p>
            <div className="flex justify-center gap-2">
              <button onClick={() => { onDelete(deleteId); setDeleteId(null) }} className="px-5 py-2 text-[13px] font-medium text-white bg-red-500 rounded-lg hover:bg-red-600">삭제</button>
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-[13px] text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">취소</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── 관심 캘린더 관리 ──
// 통합 행 타입 (보낸 요청 / 등록된 관심 캘린더 / 받은 요청)
interface SubRow {
  key: string
  refType: 'sent' | 'interest' | 'received'
  refId: number              // sent/received: shareReqId, interest: interestCalendarId
  name: string
  statusLabel: string
  statusColor: string
  date: string           // 요청 시각 (YYYY-MM-DD HH:mm:ss)
  respondedDate: string  // 응답 시각 (YYYY-MM-DD HH:mm:ss)
}

function SubscriptionView() {
  const [subFilter, setSubFilter] = useState<SubFilter>('registered')
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [registeredRows, setRegisteredRows] = useState<SubRow[]>([])
  const [receivedRows, setReceivedRows] = useState<SubRow[]>([])
  const [loading, setLoading] = useState(false)

  const fetchRegistered = useCallback(async () => {
    setLoading(true)
    try {
      const [sentRes, interestList] = await Promise.all([
        interestCalendarApi.getSentRequests(0, 100).catch(() => ({ content: [] as ShareRequestRes[] })),
        interestCalendarApi.getList().catch(() => [] as InterestCalendarRes[]),
      ])
      const pendingRows: SubRow[] = sentRes.content
        .filter(r => r.shareStatus === 'PENDING')
        .map(r => ({
          key: 'sent-' + r.calendarShareReqId,
          refType: 'sent', refId: r.calendarShareReqId,
          name: r.toEmpName,
          statusLabel: '신청대기', statusColor: 'text-gray-400',
          date: formatDateTime(r.requestedAt),
          respondedDate: formatDateTime(r.respondedAt),
        }))
      const interestRows: SubRow[] = interestList.map(ic => ({
        key: 'interest-' + ic.interestCalendarId,
        refType: 'interest', refId: ic.interestCalendarId,
        name: ic.targetEmpName,
        statusLabel: '관심 캘린더', statusColor: 'text-gray-700',
        date: formatDateTime(ic.requestedAt),
        respondedDate: formatDateTime(ic.respondedAt),
      }))
      setRegisteredRows([...pendingRows, ...interestRows])
    } finally { setLoading(false) }
  }, [])

  const fetchReceived = useCallback(async () => {
    setLoading(true)
    try {
      const r = await interestCalendarApi.getReceivedRequests(0, 100)
      setReceivedRows(r.content.map(req => ({
        key: 'recv-' + req.calendarShareReqId,
        refType: 'received', refId: req.calendarShareReqId,
        name: req.fromEmpName,
        statusLabel: req.shareStatus === 'PENDING' ? '대기' : req.shareStatus === 'APPROVED' ? '수락' : '거절',
        statusColor: req.shareStatus === 'PENDING' ? 'text-gray-400' : req.shareStatus === 'APPROVED' ? 'text-green-600' : 'text-red-500',
        date: formatDateTime(req.requestedAt),
        respondedDate: formatDateTime(req.respondedAt),
      })))
    } catch { setReceivedRows([]) } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    if (subFilter === 'registered') fetchRegistered()
    else fetchReceived()
    setSelectedKeys([])
  }, [subFilter, fetchRegistered, fetchReceived])

  const currentList = subFilter === 'registered' ? registeredRows : receivedRows
  const allSelected = currentList.length > 0 && selectedKeys.length === currentList.length

  const toggleSelectAll = () => {
    if (allSelected) setSelectedKeys([])
    else setSelectedKeys(currentList.map(item => item.key))
  }
  const toggleSelect = (k: string) => {
    setSelectedKeys(prev => prev.includes(k) ? prev.filter(i => i !== k) : [...prev, k])
  }

  const handleAcceptReceived = async () => {
    const targets = receivedRows.filter(r => selectedKeys.includes(r.key) && r.statusLabel === '대기')
    if (targets.length === 0) { alert('대기중인 요청을 선택하세요.'); return }
    await Promise.all(targets.map(t => interestCalendarApi.respondShare(t.refId, true).catch(() => { })))
    alert(`${targets.length}건 수락 완료`)
    fetchReceived()
    setSelectedKeys([])
  }

  const handleRejectReceived = async () => {
    const targets = receivedRows.filter(r => selectedKeys.includes(r.key) && r.statusLabel === '대기')
    if (targets.length === 0) { alert('대기중인 요청을 선택하세요.'); return }
    if (!confirm(`${targets.length}건을 거절하시겠습니까?`)) return
    await Promise.all(targets.map(t => interestCalendarApi.respondShare(t.refId, false).catch(() => { })))
    alert(`${targets.length}건 거절 완료`)
    fetchReceived()
    setSelectedKeys([])
  }

  const handleDeleteRegistered = async () => {
    const targets = registeredRows.filter(r => selectedKeys.includes(r.key))
    if (targets.length === 0) { alert('삭제할 항목을 선택하세요.'); return }
    if (!confirm(`${targets.length}건을 삭제하시겠습니까?`)) return
    await Promise.all(targets.map(t => {
      if (t.refType === 'interest') return interestCalendarApi.delete(t.refId).catch(() => { })
      // 보낸 요청 취소는 별도 API 없음 → respondShare로 거절 처리하면 안되니, 일단 무시
      return Promise.resolve()
    }))
    fetchRegistered()
    setSelectedKeys([])
  }

  return (
    <div>
      <div className="flex items-center gap-6 mb-5">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="subFilter" checked={subFilter === 'registered'} onChange={() => setSubFilter('registered')} className="w-3.5 h-3.5" style={{ accentColor: '#3b82f6' }} />
          <span className="text-xs text-gray-700">내가 등록한 관심 캘린더</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="subFilter" checked={subFilter === 'viewers'} onChange={() => setSubFilter('viewers')} className="w-3.5 h-3.5" style={{ accentColor: '#3b82f6' }} />
          <span className="text-xs text-gray-700">받은 공유 요청</span>
        </label>
      </div>

      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          {subFilter === 'viewers' ? (
            <>
              <button onClick={handleAcceptReceived} className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-[#1D9E75]"><i className="fas fa-check text-xs" />수락</button>
              <button onClick={handleRejectReceived} className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-red-500"><i className="fas fa-times text-xs" />거절</button>
            </>
          ) : (
            <button onClick={handleDeleteRegistered} className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-red-500"><i className="fas fa-trash-alt text-xs" />삭제</button>
          )}
        </div>
        <button onClick={() => subFilter === 'registered' ? fetchRegistered() : fetchReceived()} className="text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded px-2 py-1">
          <i className="fas fa-sync text-[10px] mr-1" />새로고침
        </button>
      </div>

      <div className="border-t border-gray-300">
        <table className="w-full table-fixed">
          <colgroup>
            <col className="w-10" />
            <col className="w-[20%]" />
            <col className="w-[15%]" />
            <col className="w-[30%]" />
            <col className="w-[30%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-gray-200">
              <th className="py-3 text-center"><input type="checkbox" checked={allSelected} onChange={toggleSelectAll} className="w-3.5 h-3.5" /></th>
              <th className="py-3 text-center text-xs font-medium text-gray-500">이름</th>
              <th className="py-3 text-center text-xs font-medium text-gray-500">상태</th>
              <th className="py-3 text-center text-xs font-medium text-gray-500">요청일</th>
              <th className="py-3 text-center text-xs font-medium text-gray-500">응답일</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="py-12 text-center text-xs text-gray-400">로딩 중...</td></tr>
            ) : currentList.length > 0 ? currentList.map(item => (
              <tr key={item.key} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-3 text-center"><input type="checkbox" checked={selectedKeys.includes(item.key)} onChange={() => toggleSelect(item.key)} className="w-3.5 h-3.5" /></td>
                <td className="py-3 text-center text-xs text-gray-700">{item.name}</td>
                <td className={`py-3 text-center text-xs ${item.statusColor}`}>{item.statusLabel}</td>
                <td className="py-3 text-center text-xs text-gray-500">{item.date}</td>
                <td className="py-3 text-center text-xs text-gray-500">{item.respondedDate || '-'}</td>
              </tr>
            )) : (
              <tr><td colSpan={5} className="py-20 text-center">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center"><i className="fas fa-calendar-alt text-3xl text-gray-300" /></div>
                  <p className="text-xs text-gray-400">{subFilter === 'registered' ? '등록한 관심 캘린더가 없습니다.' : '받은 공유 요청이 없습니다.'}</p>
                </div>
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

