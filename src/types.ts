export type Role = 'treasurer' | 'member'
export type PayStatus = 'unpaid' | 'pending' | 'paid' | 'exempt'
export type AttendStatus = 'unknown' | 'present' | 'absent'

export type RewardId = 'settlement_card' | 'remind_pack' | 'week_extend'

/** 카톡 공유 카드 배경 테마 */
export type ShareThemeId = 'forest' | 'blush' | 'midnight' | 'sky' | 'gold'

/** 공유 카드 종류 */
export type ShareCardKind = 'settlement' | 'status' | 'remind'

export interface Member {
  id: string
  name: string
  role: Role
  /** 탈퇴 · 화면 목록에서 숨김 (장부 기록은 유지) */
  withdrawn?: boolean
}

export interface DuesCharge {
  id: string
  title: string
  amount: number
  dueDate: string
  createdAt: string
  /** 이번 회차 모임 장소 */
  place: string
}

export interface PaymentRow {
  chargeId: string
  memberId: string
  status: PayStatus
  proofDataUrl?: string
}

export interface EventItem {
  id: string
  title: string
  date: string
}

export interface AttendanceRow {
  eventId: string
  memberId: string
  status: AttendStatus
}

export interface Expense {
  id: string
  title: string
  amount: number
  date: string
  chargeId?: string
  receiptDataUrl?: string
}

/** 회비 외 기타 수입 (찬조·후원 등) */
export interface Income {
  id: string
  title: string
  amount: number
  date: string
  chargeId?: string
}

/** 앱 이전·별도 미납 (회원별 수동 입력) */
export interface CarryUnpaid {
  id: string
  memberId: string
  /** 예: 작년도 미납회비 */
  title: string
  amount: number
}

/** 회차 모임 사진 */
export interface AlbumPhoto {
  id: string
  chargeId: string
  dataUrl: string
  createdAt: string
}

export interface Club {
  id: string
  name: string
  description: string
  inviteCode: string
  scheduleLabel: string
  bankName: string
  bankAccount: string
  accountHolder: string
  members: Member[]
  charges: DuesCharge[]
  payments: PaymentRow[]
  events: EventItem[]
  attendance: AttendanceRow[]
  expenses: Expense[]
  incomes: Income[]
  /** 앱 시작 전 기존 잔액(이관) */
  openingBalance: number
  /** 회원별 이전·기타 미납 */
  carryUnpaids: CarryUnpaid[]
  albumPhotos: AlbumPhoto[]
  shareThemeId: ShareThemeId
}

export type ClubPatch = Partial<
  Pick<
    Club,
    | 'name'
    | 'description'
    | 'scheduleLabel'
    | 'bankName'
    | 'bankAccount'
    | 'accountHolder'
    | 'openingBalance'
    | 'shareThemeId'
  >
>

/** 무료·광고 연장·구독 */
export interface Entitlement {
  trialStartedAt: string
  expiresAt: string
  /** 1주 연장용 광고 누적 (3회 = +7일) */
  adsTowardExtend: number
  subscribed: boolean
  /** 회차 사진 추가용 광고 크레딧 (1회 = +1장) */
  photoAdCredits: number
  /** 사진 무제한 종료일 (연 구독) */
  photosUnlimitedUntil: string | null
}

export interface AppState {
  meId: string
  clubs: Club[]
  activeClubId: string | null
  unlockedRewards: RewardId[]
  remindersEnabled: boolean
  entitlement: Entitlement
}
