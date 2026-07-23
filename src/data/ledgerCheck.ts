import type { Club } from '../types'
import {
  balance,
  duesIncome,
  expenseTotal,
  latestCharge,
  otherIncomeTotal,
  unpaidTotalAll,
  won,
} from './finance'

export type LedgerCheck = {
  ok: boolean
  lines: string[]
  summary: string
}

/** 장부 숫자 한눈 점검 */
export function ledgerCheck(club: Club): LedgerCheck {
  const charge = latestCharge(club)
  const lines: string[] = []
  let ok = true

  const opening = club.openingBalance
  const other = charge ? otherIncomeTotal(club, charge.id) : otherIncomeTotal(club)
  const dues = charge ? duesIncome(club, charge.id) : 0
  const exp = charge ? expenseTotal(club, charge.id) : expenseTotal(club)
  const bal = charge
    ? balance(club, charge.id)
    : opening + other - exp
  const expected = opening + dues + other - exp

  lines.push(`시작잔고 ${won(opening)}`)
  lines.push(`회비수입 ${won(dues)} + 기타수입 ${won(other)}`)
  lines.push(`지출 ${won(exp)}`)
  lines.push(`현 잔액 ${won(bal)}`)

  if (bal !== expected) {
    ok = false
    lines.push(`점검: 계산 불일치 (예상 ${won(expected)})`)
  } else {
    lines.push('점검: 시작+수입−지출 = 현 잔액 ✓')
  }

  const unpaid = unpaidTotalAll(club)
  lines.push(`미납총액 ${won(unpaid)} (잔액과 별도 · 받을 돈)`)

  if (opening < 0 || dues < 0 || other < 0 || exp < 0) {
    ok = false
    lines.push('점검: 음수 금액이 있습니다')
  }

  return {
    ok,
    lines,
    summary: ok
      ? `장부 OK · 잔액 ${won(bal)} · 미납 ${won(unpaid)}`
      : `장부 확인 필요 · 잔액 ${won(bal)}`,
  }
}
