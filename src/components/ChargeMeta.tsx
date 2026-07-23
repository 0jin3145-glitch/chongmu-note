import { daysUntilDue } from '../data/finance'

type Props = {
  place?: string
  dueDate: string
  showDday?: boolean
}

/** 장소 위 · 회비 납부 기한 아래 */
export function ChargeMeta({ place, dueDate, showDday = true }: Props) {
  const dday = daysUntilDue(dueDate)
  const dueLine =
    showDday && dday >= 0
      ? `${dueDate} · D-${dday}`
      : showDday
        ? `${dueDate} · 기한 지남`
        : dueDate

  return (
    <div className="charge-meta">
      {place?.trim() ? (
        <p className="charge-meta-place">
          <span className="muted">장소</span>
          <strong>{place.trim()}</strong>
        </p>
      ) : null}
      <p className="charge-meta-due">
        <span className="muted">회비 납부 기한</span>
        <strong>{dueLine}</strong>
      </p>
    </div>
  )
}
