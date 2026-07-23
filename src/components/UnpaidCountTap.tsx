import { useMemo, useState } from 'react'
import { unpaidLedger, unpaidPersonCount, won } from '../data/finance'
import type { Club } from '../types'
import { useStore } from '../data/store'
import { UnpaidRowItem } from './UnpaidRowItem'
import { useUnpaidPanel } from './unpaidPanelContext'

type Props = {
  club: Club
  asCell?: boolean
}

/** 미납 N명 → 사람 선택 → 그 사람 미납 내역 · 납부 */
export function UnpaidCountTap({ club, asCell = true }: Props) {
  const { panel, openCount, linked } = useUnpaidPanel()
  const { isTreasurer, payCarryUnpaid, setPayStatus } = useStore()
  const [localOpen, setLocalOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [payingKey, setPayingKey] = useState<string | null>(null)
  const [payDraft, setPayDraft] = useState('')
  const open = linked ? panel === 'count' : localOpen
  const rows = unpaidLedger(club)
  const count = unpaidPersonCount(club)

  const people = useMemo(() => {
    const map = new Map<string, { memberId: string; memberName: string; total: number }>()
    for (const r of rows) {
      if (!r.memberId) continue
      const cur = map.get(r.memberId)
      if (cur) cur.total += r.amount
      else {
        map.set(r.memberId, {
          memberId: r.memberId,
          memberName: r.memberName,
          total: r.amount,
        })
      }
    }
    return [...map.values()]
  }, [rows])

  const selectedRows = selectedId ? rows.filter((r) => r.memberId === selectedId) : []
  const selectedName = people.find((p) => p.memberId === selectedId)?.memberName

  function confirmPay(carryId: string, remain: number) {
    const n = Number(payDraft.replace(/\D/g, '')) || 0
    if (!n) {
      window.alert('납부 금액을 입력해 주세요.')
      return
    }
    if (n > remain) {
      window.alert(`남은 미납은 ${won(remain)}입니다.`)
      return
    }
    payCarryUnpaid(carryId, n)
    setPayingKey(null)
    setPayDraft('')
    window.alert(
      n >= remain
        ? '전액 납부 처리했습니다.'
        : `${won(n)} 납부 · 남은 미납 ${won(remain - n)}`,
    )
  }

  function markChargePaid(chargeId: string, memberId: string) {
    if (!window.confirm('이 회비를 납부완료로 처리할까요?')) return
    setPayStatus(chargeId, memberId, 'paid')
    window.alert('납부완료로 처리했습니다.')
  }

  const rowProps = {
    isTreasurer,
    payingKey,
    payDraft,
    onStartPay: (key: string, remain: number) => {
      setPayingKey(key)
      setPayDraft(String(remain))
    },
    onConfirmPay: confirmPay,
    onCancelPay: () => {
      setPayingKey(null)
      setPayDraft('')
    },
    onSetPayDraft: setPayDraft,
    onMarkChargePaid: markChargePaid,
  }

  const body = (
    <>
      <button
        type="button"
        className={`stat-tap ${count ? 'dues-warn' : ''}`}
        onClick={() => {
          if (linked) openCount?.()
          else {
            setLocalOpen((v) => !v)
            setSelectedId(null)
            setPayingKey(null)
          }
        }}
        aria-expanded={open}
      >
        <span className="muted">미납</span>
        <strong>
          {count}명
          <span className="stat-tap-hint">{open ? ' ▲' : ' ▼'}</span>
        </strong>
      </button>
      {!linked && open && (
        <div className="unpaid-detail-wrap">
          <button
            type="button"
            className="unpaid-back"
            aria-label="미납 닫기"
            onClick={() => {
              setLocalOpen(false)
              setSelectedId(null)
              setPayingKey(null)
            }}
          >
            ← 돌아가기
          </button>
          {rows.length === 0 ? (
            <ul className="unpaid-detail">
              <li className="muted">미납 없음</li>
            </ul>
          ) : selectedId ? (
            <>
              <div className="row-between" style={{ marginBottom: 6 }}>
                <strong>{selectedName} · 미납 {won(selectedRows.reduce((s, r) => s + r.amount, 0))}</strong>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ minHeight: 32, padding: '0 10px', fontSize: '0.82rem' }}
                  onClick={() => {
                    setSelectedId(null)
                    setPayingKey(null)
                  }}
                >
                  목록
                </button>
              </div>
              <ul className="unpaid-detail">
                {selectedRows.map((r) => (
                  <UnpaidRowItem key={r.key} row={r} compact {...rowProps} />
                ))}
              </ul>
            </>
          ) : (
            <ul className="unpaid-detail">
              {people.map((p) => (
                <li key={p.memberId}>
                  <button
                    type="button"
                    className="unpaid-person-pick"
                    onClick={() => setSelectedId(p.memberId)}
                  >
                    <span>{p.memberName}</span>
                    <strong>
                      {won(p.total)}
                      <span className="stat-tap-hint"> ›</span>
                    </strong>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )

  if (!asCell) return <div className="unpaid-tap-block">{body}</div>
  return (
    <div
      className={`unpaid-tap-cell${open && !linked ? ' unpaid-tap-open' : ''}${open && linked ? ' unpaid-tap-active' : ''}`}
    >
      {body}
    </div>
  )
}
