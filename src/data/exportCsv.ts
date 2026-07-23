import type { Club } from '../types'
import { activeMembers, paymentOf, statusLabel, won } from './finance'

/** 엑셀에서 열 수 있는 CSV (UTF-8 BOM) */
export function exportClubCsv(club: Club, chargeId?: string) {
  const charge = chargeId
    ? club.charges.find((c) => c.id === chargeId)
    : club.charges[0]
  const lines: string[] = []
  lines.push(`모임,${esc(club.name)}`)
  lines.push(`일정,${esc(club.scheduleLabel)}`)
  lines.push(`통장,${esc(`${club.bankName} ${club.bankAccount}`)}`)
  lines.push('')
  if (charge) {
    lines.push(`회차,${esc(charge.title)},금액,${charge.amount},기한,${charge.dueDate}`)
    lines.push('회원,역할,납부상태')
    for (const m of activeMembers(club)) {
      const st = paymentOf(club, charge.id, m.id)?.status ?? 'unpaid'
      lines.push(
        `${esc(m.name)},${m.role === 'treasurer' ? '총무' : '회원'},${statusLabel(st)}`,
      )
    }
    lines.push('')
  }
  lines.push('지출일,내역,금액,회차ID')
  for (const x of club.expenses) {
    lines.push(`${x.date},${esc(x.title)},${x.amount},${x.chargeId ?? ''}`)
  }

  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8',
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${club.name}-장부.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

function esc(s: string) {
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export function exportSummaryLine(club: Club, chargeId: string) {
  const charge = club.charges.find((c) => c.id === chargeId)
  if (!charge) return ''
  return `${club.name} · ${charge.title} · ${won(charge.amount)}`
}
