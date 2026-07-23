import type { Club, Member, PayStatus } from '../types'

export function won(n: number) {
  return `${n.toLocaleString('ko-KR')}원`
}

/** 탈퇴하지 않은 현재 회원 */
export function activeMembers(club: Club): Member[] {
  return club.members.filter((m) => !m.withdrawn)
}

export function sortedCharges(club: Club) {
  return [...club.charges].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function latestCharge(club: Club) {
  return sortedCharges(club)[0]
}

export function paymentOf(club: Club, chargeId: string, memberId: string) {
  return club.payments.find((p) => p.chargeId === chargeId && p.memberId === memberId)
}

export function unpaidMembers(club: Club, chargeId: string) {
  return activeMembers(club).filter((m) => {
    const row = paymentOf(club, chargeId, m.id)
    return !row || row.status === 'unpaid'
  })
}

export function pendingMembers(club: Club, chargeId: string) {
  return activeMembers(club).filter((m) => paymentOf(club, chargeId, m.id)?.status === 'pending')
}

export function paidCount(club: Club, chargeId: string) {
  return club.payments.filter((p) => p.chargeId === chargeId && p.status === 'paid').length
}

/** 해당 회차 회비가 전원 납부 완료인지 (미납·확인중 없음) */
export function chargeFullyPaid(club: Club, chargeId: string) {
  if (activeMembers(club).length === 0) return true
  return unpaidMembers(club, chargeId).length === 0 && pendingMembers(club, chargeId).length === 0
}

export function unpaidAmount(club: Club, chargeId: string) {
  const charge = club.charges.find((c) => c.id === chargeId)
  if (!charge) return 0
  return unpaidMembers(club, chargeId).length * charge.amount
}

/** 모든 회차 미납 + 회원별 이전·기타 미납 */
export function unpaidLedger(club: Club) {
  const rows: {
    key: string
    memberId: string
    memberName: string
    chargeId: string
    chargeTitle: string
    amount: number
    carryId?: string
  }[] = []

  for (const cu of club.carryUnpaids) {
    const m = club.members.find((x) => x.id === cu.memberId)
    rows.push({
      key: `carry:${cu.id}`,
      memberId: cu.memberId,
      memberName: m?.name ?? '회원',
      chargeId: '',
      chargeTitle: cu.title,
      amount: cu.amount,
      carryId: cu.id,
    })
  }

  for (const charge of sortedCharges(club)) {
    for (const m of unpaidMembers(club, charge.id)) {
      rows.push({
        key: `${charge.id}:${m.id}`,
        memberId: m.id,
        memberName: m.name,
        chargeId: charge.id,
        chargeTitle: charge.title,
        amount: charge.amount,
      })
    }
  }
  return rows
}

/** 전 회차 미납 + 이전·기타 미납 합계 */
export function unpaidTotalAll(club: Club) {
  return unpaidLedger(club).reduce((sum, r) => sum + r.amount, 0)
}

/** 미납총액에 잡힌 사람 수 (회차·이월 미납 포함, 중복 제거) */
export function unpaidPersonCount(club: Club) {
  return new Set(
    unpaidLedger(club)
      .map((r) => r.memberId)
      .filter(Boolean),
  ).size
}

/** 해당 회원에게 남은 미납(회차·이월)이 있는지 */
export function memberHasUnpaid(club: Club, memberId: string) {
  return unpaidLedger(club).some((r) => r.memberId === memberId)
}


export function duesIncome(club: Club, chargeId: string) {
  const charge = club.charges.find((c) => c.id === chargeId)
  if (!charge) return 0
  return paidCount(club, chargeId) * charge.amount
}

export function incomesForCharge(club: Club, chargeId?: string) {
  if (!chargeId) return club.incomes
  return club.incomes.filter((i) => !i.chargeId || i.chargeId === chargeId)
}

export function otherIncomeTotal(club: Club, chargeId?: string) {
  return incomesForCharge(club, chargeId).reduce((s, i) => s + i.amount, 0)
}

/** 회비 수입 + 기타 수입 */
export function totalIncome(club: Club, chargeId: string) {
  return duesIncome(club, chargeId) + otherIncomeTotal(club, chargeId)
}

export function expensesForCharge(club: Club, chargeId?: string) {
  if (!chargeId) return club.expenses
  return club.expenses.filter((e) => !e.chargeId || e.chargeId === chargeId)
}

export function expenseTotal(club: Club, chargeId?: string) {
  return expensesForCharge(club, chargeId).reduce((s, e) => s + e.amount, 0)
}

/** 시작잔고 + 총수입 − 지출 */
export function balance(club: Club, chargeId: string) {
  return club.openingBalance + totalIncome(club, chargeId) - expenseTotal(club, chargeId)
}

export function statusLabel(s: PayStatus) {
  switch (s) {
    case 'paid':
      return '납부'
    case 'pending':
      return '확인중'
    case 'exempt':
      return '면제'
    default:
      return '미납'
  }
}

/** 기한까지 D-day (음수면 지남) */
export function daysUntilDue(dueDate: string) {
  const due = new Date(dueDate + 'T23:59:59')
  const now = new Date()
  return Math.ceil((due.getTime() - now.getTime()) / 86400000)
}

export function remindText(
  clubName: string,
  memberName: string,
  title: string,
  amount: number,
  due: string,
) {
  return `[총무야] ${clubName}
${memberName}님, ${title} ${won(amount)} 납부 안내입니다.
기한: ${due}
편하실 때 입금 부탁드려요.`
}

/** 회차·이월 미납을 묶은 안내문 */
export function remindTextForLedger(
  clubName: string,
  memberName: string,
  items: { title: string; amount: number }[],
) {
  const lines = items.map((i) => `· ${i.title} ${won(i.amount)}`).join('\n')
  const total = items.reduce((s, i) => s + i.amount, 0)
  return `[총무야] ${clubName}
${memberName}님, 미납 안내입니다.
${lines}
합계 ${won(total)}
편하실 때 입금 부탁드려요.`
}

/** 미납 안내문용 — 회원별 미납 묶음 (회차+이월) */
export function unpaidRemindGroups(club: Club) {
  const map = new Map<
    string,
    { memberId: string; memberName: string; items: { title: string; amount: number }[] }
  >()
  for (const r of unpaidLedger(club)) {
    if (!r.memberId) continue
    const cur = map.get(r.memberId)
    const item = { title: r.chargeTitle, amount: r.amount }
    if (cur) cur.items.push(item)
    else {
      map.set(r.memberId, {
        memberId: r.memberId,
        memberName: r.memberName,
        items: [item],
      })
    }
  }
  return [...map.values()]
}


export function settlementText(club: Club, chargeId: string) {
  const charge = club.charges.find((c) => c.id === chargeId)
  if (!charge) return ''
  const unpaid = unpaidMembers(club, chargeId).length
  const pending = pendingMembers(club, chargeId).length
  return `📋 ${club.name} 결산 (총무야)
━━━━━━━━━━━━
${charge.title}
수입(회비) ${won(duesIncome(club, chargeId))}
기타수입 ${won(otherIncomeTotal(club, chargeId))}
시작잔고 ${won(club.openingBalance)}
지출 ${won(expenseTotal(club, chargeId))}
잔고 ${won(balance(club, chargeId))}
납부 ${paidCount(club, chargeId)}명 / 미납 ${unpaid}명 / 확인중 ${pending}명
━━━━━━━━━━━━
광고 없는 장부 · 총무야`
}

export function inviteLink(inviteCode: string) {
  if (typeof window === 'undefined') return `/welcome?invite=${encodeURIComponent(inviteCode)}`
  return `${window.location.origin}/welcome?invite=${encodeURIComponent(inviteCode)}`
}
