import { useEffect, useMemo, useState } from 'react'
import { activeMembers } from '../data/finance'
import { findEventByDate, meetingSuggestion } from '../data/meeting'
import { useStore } from '../data/store'

export function AttendPage() {
  const { state, club: clubRaw, isTreasurer, setAttend, confirmMeeting } = useStore()
  const club = clubRaw!
  const suggestion = useMemo(() => meetingSuggestion(club), [club])

  const [meetDate, setMeetDate] = useState(suggestion.date)
  const [rosterOpen, setRosterOpen] = useState(() => Boolean(findEventByDate(club, suggestion.date)))

  useEffect(() => {
    setMeetDate(suggestion.date)
    if (findEventByDate(club, suggestion.date)) {
      setRosterOpen(true)
    }
  }, [suggestion.date, club.id])

  const event = findEventByDate(club, meetDate)

  function onConfirm() {
    if (!meetDate.trim()) return
    confirmMeeting(meetDate, suggestion.title)
    setRosterOpen(true)
  }

  const presentCount =
    event &&
    activeMembers(club).filter((m) => {
      const row = club.attendance.find((a) => a.eventId === event.id && a.memberId === m.id)
      return row?.status === 'present'
    }).length

  return (
    <div className="page">
      <p className="eyebrow">출석</p>
      <h1 className="brand" style={{ fontSize: '1.6rem' }}>
        출석 체크
      </h1>

      {isTreasurer && (
        <div className="card stack" style={{ marginTop: 12 }}>
          <strong>모임 날짜</strong>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            이번 회비·모임 일정과 연동됩니다. 날짜는 바꿀 수 있어요.
          </p>
          {suggestion.place && (
            <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
              장소 {suggestion.place}
            </p>
          )}
          <div className="field">
            <label htmlFor="meet-date">날짜</label>
            <input
              id="meet-date"
              type="date"
              value={meetDate}
              onChange={(e) => {
                setMeetDate(e.target.value)
                setRosterOpen(Boolean(findEventByDate(club, e.target.value)))
              }}
            />
          </div>
          {!rosterOpen && (
            <button type="button" className="btn btn-primary btn-block" onClick={onConfirm}>
              확인
            </button>
          )}
        </div>
      )}

      {!isTreasurer && !event && (
        <div className="empty card" style={{ marginTop: 12 }}>
          총무가 모임 날짜를 확인하면 출석 체크가 열립니다.
        </div>
      )}

      {(rosterOpen || !isTreasurer) && event && (
        <div className="card" style={{ marginTop: 12 }}>
          <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
            <strong>
              {event.title} · {event.date}
            </strong>
            {presentCount != null && (
              <span className="muted" style={{ fontSize: '0.88rem' }}>
                참석 {presentCount}/{activeMembers(club).length}명
              </span>
            )}
          </div>
          <p className="muted" style={{ margin: '8px 0 0', fontSize: '0.85rem' }}>
            회원명부 — 탭해서 참석·불참을 표시하세요.
          </p>
          <ul className="member-list" style={{ marginTop: 12 }}>
            {activeMembers(club).map((m) => {
              const row = club.attendance.find(
                (a) => a.eventId === event.id && a.memberId === m.id,
              )
              const st = row?.status ?? 'unknown'
              const canSelf = !isTreasurer && m.id === state.meId
              return (
                <li key={m.id} className="row-between">
                  <span>{m.name}</span>
                  <span className="row" style={{ gap: 4 }}>
                    <button
                      type="button"
                      className={`btn ${st === 'present' ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ minHeight: 40, padding: '0 10px' }}
                      onClick={() => setAttend(event.id, m.id, 'present')}
                      disabled={!isTreasurer && !canSelf}
                    >
                      참석
                    </button>
                    <button
                      type="button"
                      className={`btn ${st === 'absent' ? 'btn-accent' : 'btn-ghost'}`}
                      style={{ minHeight: 40, padding: '0 10px' }}
                      onClick={() => setAttend(event.id, m.id, 'absent')}
                      disabled={!isTreasurer && !canSelf}
                    >
                      불참
                    </button>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {rosterOpen && !event && isTreasurer && (
        <div className="empty card" style={{ marginTop: 12 }}>
          날짜를 확인한 뒤 회원명부가 열립니다.
        </div>
      )}
    </div>
  )
}
