import type { AttendanceRow, Club, EventItem } from '../types'
import { activeMembers, latestCharge } from './finance'
import { uid } from './seed'

export function findEventByDate(club: Club, date: string): EventItem | undefined {
  return club.events.find((e) => e.date === date)
}

/** 최신 회비 회차 → 모임 날짜·제목 제안 */
export function meetingSuggestion(club: Club) {
  const charge = latestCharge(club)
  if (!charge) {
    const today = new Date().toISOString().slice(0, 10)
    return { date: today, title: '정기 모임', place: '' }
  }
  const title = charge.title.replace(/\s*회비\s*$/u, '').trim() || charge.title
  return {
    date: charge.dueDate,
    title,
    place: charge.place?.trim() ?? '',
  }
}

export function ensureMeetingInClub(
  club: Club,
  date: string,
  title?: string,
): { club: Club; eventId: string } {
  const existing = findEventByDate(club, date)
  if (existing) {
    return { club, eventId: existing.id }
  }

  const id = uid('e')
  const eventTitle = title?.trim() || meetingSuggestion(club).title || '정기 모임'
  const attendance: AttendanceRow[] = [...club.attendance]

  for (const m of activeMembers(club)) {
    if (!attendance.some((a) => a.eventId === id && a.memberId === m.id)) {
      attendance.push({ eventId: id, memberId: m.id, status: 'unknown' })
    }
  }

  return {
    club: {
      ...club,
      events: [{ id, title: eventTitle, date }, ...club.events],
      attendance,
    },
    eventId: id,
  }
}
