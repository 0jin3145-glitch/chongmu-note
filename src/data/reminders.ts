import type { Club } from '../types'
import { daysUntilDue, latestCharge, unpaidPersonCount, unpaidTotalAll, won } from './finance'
import { enableLocalPush, localPush } from './push'

export async function enableReminders(): Promise<boolean> {
  return enableLocalPush()
}

/** 회비 마감 · 미납총액 기준 로컬 알림 */
export function maybeNotifyDues(club: Club) {
  const charge = latestCharge(club)
  if (!charge) return
  const d = daysUntilDue(charge.dueDate)
  const unpaidPeople = unpaidPersonCount(club)
  const unpaidWon = unpaidTotalAll(club)
  const key = `chongmuya-n-${club.id}-${charge.id}-${d}-${unpaidPeople}`
  if (sessionStorage.getItem(key)) return
  if (d > 7 || d < -3) return

  let body: string
  if (d < 0) {
    body = `${charge.title} 기한 지남 · 미납 ${unpaidPeople}명 · ${won(unpaidWon)}`
  } else if (d === 0) {
    body = `오늘 ${charge.title} 마감 · 미납 ${unpaidPeople}명 · ${won(unpaidWon)}`
  } else {
    body = `${charge.title} D-${d} · 미납 ${unpaidPeople}명 · ${won(unpaidWon)}`
  }

  if (localPush('총무야 · 회비 알림', body, key)) {
    sessionStorage.setItem(key, '1')
  }
}
