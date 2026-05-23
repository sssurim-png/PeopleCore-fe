import api from './client'

// ── 타입 ──
export interface BankRes {
  bankCode: string
  bankName: string
}

export interface PaySettingsReq {
  salaryPayMonth: 'CURRENT' | 'NEXT'
  salaryPayDay: number | null
  salaryPayLastDay: boolean
  mainBankCode: string
}

export interface PaySettingsRes {
  companyPaySettingsId: number
  salaryPayDay: number | null
  salaryPayLastDay: boolean
  salaryPayMonth: 'CURRENT' | 'NEXT'
  salaryPayMonthLabel: string
  mainBankCode: string
  mainBankName: string
  updatedAt: string
}

export type PayItemType = 'PAYMENT' | 'DEDUCTION'
export type PayItemCategory = 'SALARY' | 'ALLOWANCE' | 'BONUS' | 'INSURANCE' | 'TAX' | 'OTHER_DEDUCTION'

export interface PayItemReq {
  payItemName: string
  payItemType: PayItemType
  isFixed?: boolean
  isTaxable?: boolean
  taxExemptLimit?: number
  payItemCategory?: PayItemCategory
  sortOrder?: number
}

export type LegalCalcType = 'OVERTIME' | 'NIGHT' | 'HOLIDAY' | 'LEAVE' | null

export interface PayItemRes {
  payItemId: number
  payItemName: string
  payItemType: PayItemType
  isFixed: boolean
  isTaxable: boolean
  taxExemptLimit: number
  payItemCategory: PayItemCategory
  sortOrder: number
  isActive: boolean
  isLegal: boolean
  legalCalcType: LegalCalcType
  isProtect?: boolean
}

// ── 보험요율 타입 ──
export interface InsuranceRatesRes {
  insuranceRatesId: number
  year: number
  nationalPension: number
  healthInsurance: number
  longTermCare: number
  employInsurance: number
  employInsuranceEmployer: number
  pensionUpperLimit: number
  pensionLowerLimit: number
  validFrom: string
  validTo: string
  updatedAt: string
}

export interface InsuranceJobTypesReq {
  name: string
  description?: string
  industrialAccidentRate: number
}

export interface InsuranceJobTypesRes {
  jobTypesId: number
  name: string
  description: string
  industrialAccidentRate: number
  isActive: boolean
}

// ── 보험요율 API ──
export const insuranceApi = {
  getRates: (year?: number) =>
    year
      ? api.get<InsuranceRatesRes>(`/hr-service/pay/superadmin/insurance/rates/${year}`).then(r => r.data)
      : api.get<InsuranceRatesRes>('/hr-service/pay/superadmin/insurance/rates').then(r => r.data),

  updateEmployerRate: (employmentInsuranceEmployer: number) =>
    api.put('/hr-service/pay/superadmin/insurance/rates/employer', { employmentInsuranceEmployer }).then(r => r.data),

  getJobTypes: () =>
    api.get<InsuranceJobTypesRes[]>('/hr-service/pay/superadmin/insurance/jobtypes').then(r => r.data),

  createJobType: (data: InsuranceJobTypesReq) =>
    api.post<InsuranceJobTypesRes>('/hr-service/pay/superadmin/insurance/jobtypes', data).then(r => r.data),

  updateJobType: (id: number, data: InsuranceJobTypesReq) =>
    api.put<InsuranceJobTypesRes>(`/hr-service/pay/superadmin/insurance/jobtypes/${id}`, data).then(r => r.data),

  toggleJobType: (id: number) =>
    api.patch<InsuranceJobTypesRes>(`/hr-service/pay/superadmin/insurance/jobtypes/${id}`).then(r => r.data),

  deleteJobType: (id: number) =>
    api.delete(`/hr-service/pay/superadmin/insurance/jobtypes/${id}`),
}

// ── 급여대장(작성) 타입 ──
export type PayrollStatus = 'CALCULATING' | 'CONFIRMED' | 'PENDING_APPROVAL' | 'APPROVED' | 'PAID'
export type PayrollEmpStatusType = 'CALCULATING' | 'CONFIRMED' | 'APPROVED' | 'PAID'   // 사원별 상태 (부분 결재 흐름)

export interface PayrollEmpRes {
  empId: number; empNum?: string; empName: string; deptName: string; gradeName: string | null
  empType: string; status: string                  // PayrollRun 상태
  empStatus?: string                                // 사원 재직 상태 (ACTIVE/ON_LEAVE/RESIGNED)
  payrollEmpStatus?: PayrollEmpStatusType          // 사원별 워크플로우 상태
  approvalDocId?: number | null                     // 묶인 결재 문서 ID (결재 진행 중이면 채워짐)
  totalPay: number; totalDeduction: number; netPay: number; unpaid: number
  pendingOvertimeAmount?: number | null             // null = OT 결재 없음, 0 = 적용완료, > 0 = 미적용 금액
  isProrated?: boolean                              // 일할계산 적용 여부 (그 달 일부만 재직)
  proratedDays?: number | null                      // 실제 재직 일수
  monthDays?: number | null                         // 그 달 총 일수
  effectiveResignDate?: string | null               // 그 달 퇴직(예정)일
  effectiveHireDate?: string | null                 // 그 달 신규 입사일
}

export interface PayrollRunRes {
  payrollRunId: number; payYearMonth: string; payrollStatus: string
  totalEmployees: number; totalPay: number; totalDeduction: number; totalNetPay: number; unpaidAmount: number
  payDate: string | null
  employees: PayrollEmpRes[]
}

export interface PayrollItemDto { payItemId: number; payItemName: string; amount: number }

export interface PayrollEmpDetailRes {
  empID: number; empName: string; deptName: string; gradeName: string | null; empType: string
  paymentItems: PayrollItemDto[]
  deductionItems: PayrollItemDto[]
  totalPay: number; totalDeduction: number; netPay: number
}

export interface WageInfoRes { hourlyWage: number; dailyWage: number }

export interface DailyOvertimeDto {
  workDate: string
  recognizedExtendedMinutes: number
  recognizedNightMinutes: number
  recognizedHolidayMinutes: number
  actualWorkMinutes: number
}

export interface ApprovedOvertimeRes {
  totalExtendedMinutes: number; totalNightMinutes: number; totalHolidayMinutes: number
  extendedPay: number; nightPay: number; holidayPay: number; totalAmount: number
  applied: boolean
  dailyItems: DailyOvertimeDto[]
}

export interface CalcDeductionReq { totalPay: number; taxablePay?: number; empId: number }
export interface CalcDeductionRes {
  nationalPension: number; healthInsurance: number; longTermCare: number; employmentInsurance: number
  incomeTax: number; localIncomeTax: number
  totalDeduction: number; netPay: number
}

export interface PayrollSyncResultRes { addedCount: number; totalEmployeesAfter: number }

const PAYROLL_BASE = '/hr-service/pay/admin/payroll'

export const payrollApi = {
  getPayroll: (payYearMonth: string) =>
    api.get<PayrollRunRes>(PAYROLL_BASE, { params: { payYearMonth } }).then(r => r.data),

  createPayroll: (payYearMonth: string) =>
    api.post<PayrollRunRes>(`${PAYROLL_BASE}/create`, null, { params: { payYearMonth } }).then(r => r.data),

  syncEmployees: (payrollRunId: number) =>
    api.post<PayrollSyncResultRes>(`${PAYROLL_BASE}/${payrollRunId}/sync-employees`).then(r => r.data),

  getEmpDetail: (payrollRunId: number, empId: number) =>
    api.get<PayrollEmpDetailRes>(`${PAYROLL_BASE}/${payrollRunId}/employees/${empId}`).then(r => r.data),

  // 지급처리 — empIds 비우면 APPROVED 사원 전체. 일부만 승인된 부분 결재 흐름에서는 선택 지급.
  processPayment: (payrollRunId: number, empIds: number[]) =>
    api.put(`${PAYROLL_BASE}/${payrollRunId}/pay`, empIds, {
      headers: { 'Content-Type': 'application/json' },
    }),

  // 사원별 확정/되돌리기
  confirmEmployee: (payrollRunId: number, empId: number) =>
    api.put(`${PAYROLL_BASE}/${payrollRunId}/employees/${empId}/confirm`),
  revertEmployee: (payrollRunId: number, empId: number) =>
    api.put(`${PAYROLL_BASE}/${payrollRunId}/employees/${empId}/revert`),

  // 사원별 지급/공제 금액 일괄 수정 (CALCULATING 상태에서만)
  updateEmpDetails: (payrollRunId: number, empId: number, items: { payItemId: number; amount: number }[]) =>
    api.put(`${PAYROLL_BASE}/${payrollRunId}/employees/${empId}/details`, { items }),

  // 대량이체 파일 다운로드 — empIds 필수 (선택된 사원만, 백엔드에서 확정 검증)
  downloadTransferFile: (payrollRunId: number, empIds: number[]) =>
    api.post(`${PAYROLL_BASE}/${payrollRunId}/transfer-file`, empIds, {
      responseType: 'blob',
      headers: { 'Content-Type': 'application/json' },
    }),

  getWageInfo: (payrollRunId: number, empId: number) =>
    api.get<WageInfoRes>(`${PAYROLL_BASE}/${payrollRunId}/employees/${empId}/wage-info`).then(r => r.data),

  getApprovedOvertime: (payrollRunId: number, empId: number) =>
    api.get<ApprovedOvertimeRes>(`${PAYROLL_BASE}/${payrollRunId}/employees/${empId}/approved-overtime`).then(r => r.data),

  applyOvertime: (payrollRunId: number, empId: number) =>
    api.post(`${PAYROLL_BASE}/${payrollRunId}/employees/${empId}/apply-overtime`),

  calcDeductions: (data: CalcDeductionReq) =>
    api.post<CalcDeductionRes>(`${PAYROLL_BASE}/calc-deductions`, data).then(r => r.data),
}

// ── 연차수당 산정 타입 ──
export type AllowanceType = 'FISCAL_YEAR' | 'ANNIVERSARY' | 'RESIGNED'
export type AllowanceStatus = 'PENDING' | 'CALCULATED' | 'APPLIED' | 'EXEMPTED' | 'SKIPPED'

export interface LeaveAllowanceRes {
  allowanceId: number; empId: number; empName: string; deptName: string; gradeName: string | null
  hireDate: string; resignDate: string | null
  normalMonthlySalary: number; dailyWage: number
  totalLeaveDays: number; usedLeaveDays: number; unusedLeaveDays: number
  allowanceAmount: number; status: AllowanceStatus; appliedMonth: string | null
}

export interface LeaveAllowanceSummaryRes {
  totalTarget: number; calculatedCount: number; appliedCount: number; totalAllowanceAmount: number
  employees: LeaveAllowanceRes[]
}

export interface LeavePolicyTypeRes {
  policyBaseType: 'FISCAL' | 'HIRE'
  fiscalYearStart: string | null
}

export interface ApplyResultRes {
  appliedCount: number
  skippedCount: number
  skippedAllowanceIds: number[]
}

const LEAVE_ALLOW_BASE = '/hr-service/pay/admin/leave-allowance'

export const leaveAllowanceApi = {
  getPolicyType: () =>
    api.get<LeavePolicyTypeRes>(`${LEAVE_ALLOW_BASE}/policy-type`).then(r => r.data),

  getFiscalYearList: (year: number) =>
    api.get<LeaveAllowanceSummaryRes>(`${LEAVE_ALLOW_BASE}/year-end`, { params: { year } }).then(r => r.data),

  getResignedList: (year: number) =>
    api.get<LeaveAllowanceSummaryRes>(`${LEAVE_ALLOW_BASE}/resigned`, { params: { year } }).then(r => r.data),

  /** 입사일 기준 - 해당 월(yearMonth='YYYY-MM') 입사기념일 도래 사원 */
  getAnniversaryList: (yearMonth: string) =>
    api.get<LeaveAllowanceSummaryRes>(`${LEAVE_ALLOW_BASE}/anniversary`, { params: { yearMonth } }).then(r => r.data),

  calculate: (year: number, type: AllowanceType, empIds: number[]) =>
    api.post(`${LEAVE_ALLOW_BASE}/calculate`, empIds, { params: { year, type } }),

  applyToPayroll: (allowanceIds: number[]) =>
    api.post<ApplyResultRes>(`${LEAVE_ALLOW_BASE}/apply-to-payroll`, allowanceIds).then(r => r.data),

  countPendingReview: (yearMonth: string) =>
    api.get<number>(`${LEAVE_ALLOW_BASE}/pending-review/count`, { params: { yearMonth } }).then(r => r.data),
}

// ── 전자결재 상신(결의서) 타입 ──
export type ApprovalFormType = 'SALARY' | 'RETIREMENT'

export interface ApprovalDraftRes {
  type: ApprovalFormType
  ledgerId: number | null         // SALARY 만 채워짐
  sevIds?: number[]               // RETIREMENT 만 채워짐 (다인 묶음)
  htmlTemplate: string
  dataMap: Record<string, string>
}

export interface ApprovalDraftReq {
  type: ApprovalFormType
  ledgerId?: number               // SALARY 전용 (payrollRunId)
  sevIds?: number[]               // RETIREMENT 전용 (다인 묶음)
}

const APPROVAL_DRAFT_BASE = '/hr-service/pay/admin/approval'

export interface ApprovalSnapshotRes {
  approvalDocId: number
  approvalType: ApprovalFormType
  htmlSnapshot: string
  createdAt: string
}

export const approvalDraftApi = {
  /**
   * 결의서 미리보기 HTML + dataMap 조회.
   * SALARY: ledgerId(payrollRunId) 필수.
   * RETIREMENT: sevIds[] 필수 (1명이든 N명이든 동일 — sevIds=[X] 1개짜리도 가능).
   */
  getDraft: (req: ApprovalDraftReq) => {
    const params: Record<string, string | number> = { type: req.type }
    if (req.ledgerId != null) params.ledgerId = req.ledgerId
    if (req.sevIds && req.sevIds.length > 0) params.sevIds = req.sevIds.join(',')
    return api.get<ApprovalDraftRes>(`${APPROVAL_DRAFT_BASE}/draft`, { params }).then(r => r.data)
  },

  /**
   * 결재 상신 시점에 박힌 결의서 스냅샷 HTML 조회.
   * 급여(SALARY) / 퇴직급여(RETIREMENT) 결재 문서 조회 시 immutable 본문으로 사용.
   * 스냅샷이 없으면 404 — 호출부에서 양식 fallback 처리.
   */
  getSnapshot: (docId: number) =>
    api.get<ApprovalSnapshotRes>(`${APPROVAL_DRAFT_BASE}/${docId}/snapshot`).then(r => r.data),
}

// ── 퇴직금 타입 ──
export type SevStatus = 'CALCULATING' | 'CONFIRMED' | 'PENDING_APPROVAL' | 'APPROVED' | 'PAID'

export interface SeveranceCalcReq { empId: number }

export interface SeveranceRes {
  sevId: number; empId: number; empNum?: string; empName: string; deptName: string; gradeName: string | null
  workGroupName: string | null; retirementType: 'severance' | 'DB' | 'DC'
  hireDate: string; resignDate: string
  serviceYears: number
  severanceAmount: number; taxAmount: number; netAmount: number
  dcDepositedTotal: number; dcDiffAmount: number
  sevStatus: string
  approvalDocId: number | null   // null = 미바인딩 = 다중선택 결재 가능
  transferDate: string | null
}

export interface SeveranceListRes {
  totalCount: number
  calculatingCount: number
  confirmedCount: number
  approvedCount: number
  paidCount: number
  totalSeveranceAmount: number
  totalNetAmount: number
  severances: {
    content: SeveranceRes[]
    totalElements: number
    totalPages: number
    number: number
    size: number
  }
}

export interface SeveranceDetailRes {
  sevId: number; empId: number; empName: string; deptName: string; gradeName: string | null
  workGroupName: string | null; retirementType: 'severance' | 'DB' | 'DC'
  hireDate: string; resignDate: string
  serviceYears: number; serviceDays: number
  last3MonthPay: number; lastYearBonus: number
  annualLeaveForAvgWage: number; annualLeaveOnRetirement: number
  last3MonthDays: number; avgDailyWage: number
  severanceAmount: number; taxAmount: number; netAmount: number
  dcDepositedTotal: number; dcDiffAmount: number
  sevStatus: string
  approvalDocId: number | null
  transferDate: string | null
  confirmedBy: number | null; confirmedAt: string | null
  paidBy: number | null; paidAt: string | null
}

const SEV_BASE = '/hr-service/pay/admin/severance'

export interface SeveranceEstimateRowRes {
  empId: number
  empNum?: string
  empName: string
  deptName: string | null
  gradeName: string | null
  hireDate: string
  serviceYears: number
  retirementType: 'severance' | 'DB' | 'DC'
  avgDailyWage: number
  estimatedSeverance: number
  dcDepositedTotal: number | null
  dcDiffAmount: number | null
  displayAmount: number
}

export interface SeveranceEstimateSummaryRes {
  baseDate: string
  totalEmployees: number
  totalEstimateAmount: number
  severanceCount: number; severanceAmount: number
  dbCount: number; dbAmount: number
  dcCount: number; dcDiffAmount: number
  employees: SeveranceEstimateRowRes[]
}

export interface SeverancePayReq {
  sevIds: number[]
  transferDate: string         // "YYYY-MM-DD"
}

export const severanceApi = {
  calculate: (data: SeveranceCalcReq) =>
    api.post<SeveranceDetailRes>(`${SEV_BASE}/calculate`, data).then(r => r.data),

  list: (params?: { status?: SevStatus; page?: number; size?: number }) =>
    api.get<SeveranceListRes>(SEV_BASE, { params }).then(r => r.data),

  detail: (sevId: number) =>
    api.get<SeveranceDetailRes>(`${SEV_BASE}/${sevId}`).then(r => r.data),

  confirm: (sevId: number) =>
    api.put(`${SEV_BASE}/${sevId}/confirm`),

  estimate: (baseDate?: string, typeFilter?: string) =>
    api.get<SeveranceEstimateSummaryRes>(`${SEV_BASE}/estimate`, {
      params: { baseDate: baseDate || undefined, typeFilter: typeFilter || undefined },
    }).then(r => r.data),

  // 다인 일괄 지급처리 — APPROVED 상태 sev[] 만 가능
  processPayment: (data: SeverancePayReq) =>
    api.put(`${SEV_BASE}/pay`, data),

  downloadTransferFile: (sevIds: number[]) =>
    api.post(`${SEV_BASE}/transfer-file`, sevIds, { responseType: 'blob' }),
}

// ── 정산보험료 타입 ──
export interface InsuranceSettlementRes {
  settlementId: number; empId: number; empName: string; deptName: string
  baseSalary: number
  pensionEmployee: number; healthEmployee: number; ltcEmployee: number; employmentEmployee: number; totalEmployee: number
  deductedPension: number; deductedHealth: number; deductedLtc: number; deductedEmployment: number; totalDeducted: number
  diffPension: number; diffHealth: number; diffLtc: number; diffEmployment: number; totalDiff: number
  diffCategory: string
  isApplied: boolean
}

export interface InsuranceSettlementSummaryRes {
  settlementFromMonth: string
  settlementToMonth: string
  totalEmployees: number
  appliedCount: number
  totalChargeAmount: number
  totalRefundAmount: number
  totalBaseSalary: number
  totalPensionEmployee: number; totalPensionEmployer: number
  totalHealthEmployee: number; totalHealthEmployer: number
  totalLtcEmployee: number; totalLtcEmployer: number
  totalEmploymentEmployee: number; totalEmploymentEmployer: number
  totalIndustrialEmployer: number
  grandTotalEmployee: number; grandTotalEmployer: number
  grandTotalDeducted: number
  grandTotalDiff: number
  settlements: InsuranceSettlementRes[]
}

export interface InsuranceSettlementDetailRes {
  settlementId: number; payYearMonth: string
  settlementFromMonth: string; settlementToMonth: string
  empId: number; empName: string; deptName: string; gradeName: string | null; titleName: string | null
  baseSalary: number
  pensionRate: number; healthRate: number; ltcRate: number; employmentRate: number; employmentEmployerRate: number; industrialRate: number
  pensionEmployee: number; pensionEmployer: number
  healthEmployee: number; healthEmployer: number
  ltcEmployee: number; ltcEmployer: number
  employmentEmployee: number; employmentEmployer: number; industrialEmployer: number
  totalEmployee: number; totalEmployer: number; totalAmount: number
  deductedPension: number; deductedHealth: number; deductedLtc: number; deductedEmployment: number; totalDeducted: number
  diffPension: number; diffHealth: number; diffLtc: number; diffEmployment: number; totalDiff: number
  isApplied: boolean
}

export interface InsuranceSettlementCalcReq {
  fromYearMonth: string
  toYearMonth: string
}

export interface InsuranceSettlementApplyReq {
  targetPayYearMonth: string
  fromYearMonth: string
  toYearMonth: string
}

const INS_SETTLE_BASE = '/hr-service/pay/insurance'

export const insuranceSettlementApi = {
  getList: (fromYearMonth: string, toYearMonth: string, page = 0, size = 100) =>
    api.get<InsuranceSettlementSummaryRes>(INS_SETTLE_BASE, { params: { fromYearMonth, toYearMonth, page, size } }).then(r => r.data),

  calculate: (data: InsuranceSettlementCalcReq) =>
    api.post<InsuranceSettlementSummaryRes>(`${INS_SETTLE_BASE}/calculate`, data, { params: { size: 100 } }).then(r => r.data),

  getDetail: (settlementId: number) =>
    api.get<InsuranceSettlementDetailRes>(`${INS_SETTLE_BASE}/${settlementId}`).then(r => r.data),

  applyToPayroll: (data: InsuranceSettlementApplyReq) =>
    api.post(`${INS_SETTLE_BASE}/apply-to-payroll`, data),
}

// ── 사원별 급여관리 타입 ──
export type RetirementType = 'severance' | 'DB' | 'DC'

export interface EmpSalaryRes {
  empId: number; empNum?: string; empStatus: string; empName: string; deptName: string; titleName: string | null
  empHireDate: string; empResignDate: string | null; empType: string
  annualSalary: number; monthlySalary: number
  contractStartDate: string | null; contractEndDate: string | null
  bankName: string | null; accountNumber: string | null
}

export interface ContractPayItemRes {
  payItemId: number; payItemName: string; amount: number
}

export interface EmpSalaryDetailRes {
  empId: number; empName: string; empNum: string; empEmail: string
  empStatus: string; deptName: string; gradeName: string | null; titleName: string | null
  empHireDate: string; empResignDate: string | null; empType: string
  dependentsCount: number | null
  annualSalary: number; monthlySalary: number
  contractStartDate: string | null; contractEndDate: string | null
  fixedPayItems: ContractPayItemRes[]
  empAccountId: number | null; bankName: string | null; accountNumber: string | null; accountHolder: string | null
  companyPensionType: PensionType; empRetirementType: RetirementType | null
  companyPensionProvider: string | null; companyPensionAccount: string | null
  retirementAccountId: number | null; pensionProvider: string | null; retirementAccountNumber: string | null
}

export interface EmpAccountReq {
  bankName: string; bankCode: string; accountNumber: string; accountHolder: string; verificationToken: string
}

// ── 계좌 검증 ──
export interface AccountVerifyReq {
  bankCode: string
  accountNumber: string
  accountHolder: string
}

export interface AccountVerifyRes {
  verified: boolean
  holder: string
  verificationToken: string
  expiresIn: number
}

export const accountVerifyApi = {
  /** 오픈뱅킹 실명조회 → verificationToken 발급 */
  verify: (data: AccountVerifyReq) =>
    api.post<AccountVerifyRes>('/hr-service/pay/account/verify', data).then(r => r.data),
}

export interface EmpRetirementAccountReq {
  retirementType: RetirementType; pensionProvider: string; accountNumber?: string
}

export interface RetirementTypeUpdateReq {
  retirementType: 'DB' | 'DC'
}

export interface ExpectedDeductionRes {
  empId: number; empNum?: string; empStatus: string; empName: string; deptName: string; titleName: string | null
  annualSalary: number; monthlySalary: number; basePay: number
  nationalPension: number; healthInsurance: number; longTermCare: number; employmentInsurance: number
  incomeTax: number; localIncomeTax: number; totalDeduction: number; expectedNetPay: number
}

export interface ExpectedDeductionSummaryRes {
  totalEmployees: number; totalExpectedNetPay: number; employees: ExpectedDeductionRes[]
}

// ── 사원별 급여관리 API ──
const EMP_PAY_BASE = '/hr-service/pay/admin/employees'

export const empSalaryApi = {
  getList: (params?: { keyword?: string; deptId?: number; empType?: string; empStatus?: string; page?: number; size?: number }) =>
    api.get<{ content: EmpSalaryRes[]; totalElements: number }>(EMP_PAY_BASE, { params }).then(r => r.data),

  getDetail: (empId: number) =>
    api.get<EmpSalaryDetailRes>(`${EMP_PAY_BASE}/${empId}`).then(r => r.data),

  updateAccount: (empId: number, data: EmpAccountReq) =>
    api.put(`${EMP_PAY_BASE}/${empId}/account`, data),

  updateRetirementAccount: (empId: number, data: EmpRetirementAccountReq) =>
    api.put(`${EMP_PAY_BASE}/${empId}/retirement-account`, data),

  updateRetirementType: (empId: number, data: RetirementTypeUpdateReq) =>
    api.put(`${EMP_PAY_BASE}/${empId}/retirement-type`, data),

  updateDependents: (empId: number, dependentsCount: number) =>
    api.put(`${EMP_PAY_BASE}/${empId}/dependents`, { dependentsCount }),

  getExpectedDeductions: () =>
    api.get<ExpectedDeductionSummaryRes>(`${EMP_PAY_BASE}/expected-deductions`).then(r => r.data),
}

// ── 퇴직연금 설정 타입 ──
export type PensionType = 'severance' | 'DB' | 'DC' | 'DB_DC'

export interface RetirementSettingsReq {
  pensionType: PensionType
  pensionProvider?: string
  pensionAccount?: string
}

export interface RetirementSettingsRes {
  retirementSettingsId: number
  pensionType: PensionType
  pensionProvider: string | null
  pensionAccount: string | null
}

// ── 퇴직연금 설정 API ──
export const retirementApi = {
  getSettings: () =>
    api.get<RetirementSettingsRes>('/hr-service/pay/superadmin/retirement').then(r => r.data),

  saveSettings: (data: RetirementSettingsReq) =>
    api.put<RetirementSettingsRes>('/hr-service/pay/superadmin/retirement', data).then(r => r.data),
}

// ── 간이세액표 (시스템 전역, 천원 단위) ──
export interface TaxWithholdingRowRes {
  taxId: number
  taxYear: number
  salaryMin: number   // 천원 단위
  salaryMax: number   // 천원 단위
  taxDep01: number
  taxDep02: number
  taxDep03: number
  taxDep04: number
  taxDep05: number
  taxDep06: number
  taxDep07: number
  taxDep08: number
  taxDep09: number
  taxDep10: number
  taxDep11: number
}

const TAX_TABLE_BASE = '/hr-service/pay/superadmin/taxtable'

export const taxTableApi = {
  getYears: () =>
    api.get<number[]>(`${TAX_TABLE_BASE}/years`).then(r => r.data),

  getByYear: (year: number, page = 0, size = 1000) =>
    api.get<{ content: TaxWithholdingRowRes[] }>(
      `${TAX_TABLE_BASE}/${year}`,
      { params: { page, size } }
    ).then(r => r.data),

  upload: (year: number, file: File) => {
    const formData = new FormData()
    formData.append('year', String(year))
    formData.append('file', file)
    return api.post<{ year: number; inserted: number; message: string }>(
      `${TAX_TABLE_BASE}/upload`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    ).then(r => r.data)
  },
}

// ── 급여지급 설정 API ──
export const paySettingsApi = {
  getBanks: () =>
    api.get<BankRes[]>('/hr-service/pay/superadmin/settings/banks').then(r => r.data),

  getSettings: () =>
    api.get<PaySettingsRes>('/hr-service/pay/superadmin/settings/payment').then(r => r.data),

  updateSettings: (data: PaySettingsReq) =>
    api.put<PaySettingsRes>('/hr-service/pay/superadmin/settings/payment', data).then(r => r.data),
}

// ── 퇴직연금 적립내역 타입 ──
export type DepStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELED'

export interface PensionDepositByEmployeeRes {
  empId: number
  empNum?: string
  empName: string
  deptName: string
  monthCount: number
  totalAmount: number
  lastDepositDate: string | null
  hasManual: boolean
  hasCanceled: boolean
}

export interface PensionDepositByEmployeeSummaryRes {
  totalEmployees: number
  totalDepositAmount: number
  monthlyAverage: number
  grandTotalDeposited: number
  // 적립예정(자동 산정 후 운영자 처리 대기) — UI 필터와 무관하게 항상 집계
  scheduledCount?: number
  scheduledAmount?: number
  scheduledMonths?: string[]   // 처리 대기 payYearMonth 목록 (예: ["2026-04", "2026-05"])
  employees: PensionDepositByEmployeeRes[]
}

export interface PensionDepositRes {
  depId: number
  empId: number
  empName: string
  deptName: string
  payYearMonth: string
  baseAmount: number
  depositAmount: number
  depStatus: DepStatus
  depositDate: string | null
  payrollRunId: number | null
  isManual: boolean
}

export interface PensionDepositEmployeeRes {
  empId: number
  empName: string
  deptName: string
  retirementType: string
  totalDeposited: number
  deposits: PensionDepositRes[]
}

export interface PensionDepositCreateReq {
  empId: number
  payYearMonth: string
  baseAmount: number
  depositAmount: number
  depStatus: DepStatus
  reason: string
}

// ── 퇴직연금 적립내역 API ──
const PENSION_DEP_BASE = '/hr-service/pay/admin/pension-deposits'

export const pensionDepositApi = {
  getByEmployee: (params?: { fromYm?: string; toYm?: string; search?: string; deptId?: number; status?: DepStatus }) =>
    api.get<PensionDepositByEmployeeSummaryRes>(`${PENSION_DEP_BASE}/by-employee`, { params }).then(r => r.data),

  getEmployeeDeposits: (empId: number, params?: { fromYm?: string; toYm?: string }) =>
    api.get<PensionDepositEmployeeRes>(`${PENSION_DEP_BASE}/employee/${empId}`, { params }).then(r => r.data),

  createManual: (data: PensionDepositCreateReq) =>
    api.post<PensionDepositRes>(PENSION_DEP_BASE, data).then(r => r.data),

  cancel: (depId: number, reason?: string) =>
    api.delete(`${PENSION_DEP_BASE}/${depId}`, { params: reason ? { reason } : undefined }),

  // 월별 DC 사원 일괄 적립 (PAID 급여대장 → DC 사원 1/12 자동 적립)
  createMonthly: (payYearMonth: string) =>
    api.post<{ created: number }>(`${PENSION_DEP_BASE}/create`, null, { params: { payYearMonth } }).then(r => r.data),

  // 임의 기간 적립 명세 Excel 다운로드 (사업자 송금 첨부 / 회계 결산 / 노무 감사용)
  // 시트 1: 사원별 합산, 시트 2: 월별 상세
  downloadExcel: (fromYm: string, toYm: string) =>
    api.get(`${PENSION_DEP_BASE}/excel`, { params: { fromYm, toYm }, responseType: 'blob' }),
}

// ── 지급/공제 항목 API ──
export const payItemsApi = {
  getList: (type: PayItemType, name?: string, isLegal?: boolean) =>
    api.get<PayItemRes[]>('/hr-service/pay/superadmin/payitems', { params: { type, name, isLegal } }).then(r => r.data),

  create: (data: PayItemReq) =>
    api.post<PayItemRes>('/hr-service/pay/superadmin/payitems', data).then(r => r.data),

  update: (id: number, data: PayItemReq) =>
    api.put<PayItemRes>(`/hr-service/pay/superadmin/payitems/${id}`, data).then(r => r.data),

  toggleActive: (id: number) =>
    api.patch<PayItemRes>(`/hr-service/pay/superadmin/payitems/${id}`).then(r => r.data),

  deleteItems: (ids: number[]) =>
    api.delete('/hr-service/pay/superadmin/payitems', { data: ids }),
}
