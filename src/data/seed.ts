import type { AppState, CarryUnpaid, Club, ShareThemeId } from '../types'
import { freshEntitlement } from './entitlement'

export function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`
}

type LegacyClub = Partial<Club> &
  Pick<Club, 'id' | 'name'> & {
    openingUnpaid?: number
    openingUnpaidNote?: string
  }

function normalizeCarryUnpaids(raw: LegacyClub): CarryUnpaid[] {
  const list = [...(raw.carryUnpaids ?? [])]
  const legacy = raw.openingUnpaid ?? 0
  if (legacy > 0 && list.length === 0) {
    const memberId = raw.members?.[0]?.id ?? ''
    list.push({
      id: uid('cu'),
      memberId,
      title: (raw.openingUnpaidNote ?? '').trim() || '이전 미납',
      amount: legacy,
    })
  }
  return list
}

export function normalizeClub(raw: LegacyClub): Club {
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description ?? '',
    inviteCode: raw.inviteCode ?? 'CHONGMUYA',
    scheduleLabel: raw.scheduleLabel ?? '',
    bankName: raw.bankName ?? '',
    bankAccount: raw.bankAccount ?? '',
    accountHolder: raw.accountHolder ?? '',
    members: (raw.members ?? []).map((m) => ({
      ...m,
      withdrawn: Boolean(m.withdrawn),
    })),
    charges: (raw.charges ?? []).map((ch) => ({
      ...ch,
      place: ch.place ?? '',
    })),
    payments: (raw.payments ?? []).map((p) => ({
      ...p,
      proofDataUrl: p.proofDataUrl,
    })),
    events: raw.events ?? [],
    attendance: raw.attendance ?? [],
    expenses: (raw.expenses ?? []).map((e) => ({
      ...e,
      chargeId: e.chargeId,
      receiptDataUrl: e.receiptDataUrl,
    })),
    incomes: (raw.incomes ?? []).map((i) => ({
      ...i,
      chargeId: i.chargeId,
    })),
    openingBalance: raw.openingBalance ?? 0,
    carryUnpaids: normalizeCarryUnpaids(raw),
    albumPhotos: raw.albumPhotos ?? [],
    shareThemeId: (raw.shareThemeId as ShareThemeId) ?? 'forest',
  }
}

export function demoClub(): Club {
  const me = { id: 'm_me', name: '김총무', role: 'treasurer' as const }
  const members = [
    me,
    { id: 'm2', name: '이회원', role: 'member' as const },
    { id: 'm3', name: '박회원', role: 'member' as const },
    { id: 'm4', name: '최회원', role: 'member' as const },
    { id: 'm5', name: '정회원', role: 'member' as const },
  ]
  const chargeId = 'c1'
  const chargeId2 = 'c0'
  const eventId = 'e1'
  const due = new Date()
  due.setDate(due.getDate() + 7)
  const prevDue = new Date()
  prevDue.setMonth(prevDue.getMonth() - 1)

  return normalizeClub({
    id: 'club1',
    name: '조기축구 A조',
    description: '매주 아침 뛰는 조기축구 모임입니다.',
    inviteCode: 'CHONGMUYA',
    scheduleLabel: '매월 둘째주 토요일',
    bankName: '카카오뱅크',
    bankAccount: '3333-01-1234567',
    accountHolder: '김총무',
    openingBalance: 120000,
    carryUnpaids: [
      {
        id: 'cu1',
        memberId: 'm3',
        title: '작년도 미납회비',
        amount: 200000,
      },
    ],
    shareThemeId: 'forest',
    members,
    charges: [
      {
        id: chargeId,
        title: `${due.getMonth() + 1}월 회비`,
        amount: 30000,
        dueDate: due.toISOString().slice(0, 10),
        createdAt: new Date().toISOString(),
        place: '한강공원 축구장',
      },
      {
        id: chargeId2,
        title: `${prevDue.getMonth() + 1}월 회비`,
        amount: 30000,
        dueDate: prevDue.toISOString().slice(0, 10),
        createdAt: new Date(Date.now() - 86400000 * 35).toISOString(),
        place: '',
      },
    ],
    payments: [
      ...members.map((m) => ({
        chargeId,
        memberId: m.id,
        status:
          m.id === 'm_me'
            ? ('paid' as const)
            : m.id === 'm2'
              ? ('pending' as const)
              : ('unpaid' as const),
      })),
      ...members.map((m) => ({
        chargeId: chargeId2,
        memberId: m.id,
        status: 'paid' as const,
      })),
    ],
    events: [
      {
        id: eventId,
        title: '이번 주 경기',
        date: new Date().toISOString().slice(0, 10),
      },
    ],
    attendance: members.map((m) => ({
      eventId,
      memberId: m.id,
      status: m.id === 'm5' ? ('absent' as const) : ('unknown' as const),
    })),
    expenses: [
      {
        id: 'x1',
        title: '구장비',
        amount: 50000,
        date: new Date().toISOString().slice(0, 10),
        chargeId,
      },
    ],
  })
}

export const initialState = (): AppState => {
  const club = demoClub()
  return {
    meId: 'm_me',
    clubs: [club],
    activeClubId: club.id,
    unlockedRewards: [],
    remindersEnabled: false,
    entitlement: freshEntitlement(),
  }
}
