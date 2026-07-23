import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { activeMembers, unpaidLedger, unpaidTotalAll, won } from '../data/finance'
import { useStore } from '../data/store'
import type { Club } from '../types'
import { UnpaidRowItem } from './UnpaidRowItem'
import { useUnpaidPanel } from './unpaidPanelContext'

type Props = {
  club: Club
  asCell?: boolean
}

export function UnpaidTotalTap({ club, asCell = true }: Props) {
  const navigate = useNavigate()
  const { panel, openTotal, linked } = useUnpaidPanel()
  const { isTreasurer, addCarryUnpaid, payCarryUnpaid, setPayStatus } = useStore()
  const [localOpen, setLocalOpen] = useState(false)
  const open = linked ? panel === 'total' : localOpen
  const members = activeMembers(club)
  const [memberId, setMemberId] = useState(members[0]?.id ?? '')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [payingKey, setPayingKey] = useState<string | null>(null)
  const [payDraft, setPayDraft] = useState('')

  useEffect(() => {
    if (!members.some((m) => m.id === memberId)) {
      setMemberId(members[0]?.id ?? '')
    }
  }, [members, memberId])

  const total = unpaidTotalAll(club)
  const rows = unpaidLedger(club)

  function onAdd(e: FormEvent) {
    e.preventDefault()
    const n = Number(amount.replace(/\D/g, '')) || 0
    if (!memberId || !title.trim() || !n) {
      window.alert('회원, 내역, 금액을 모두 입력해 주세요.')
      return
    }
    addCarryUnpaid(memberId, title, n)
    setTitle('')
    setAmount('')
    if (linked) openTotal?.()
    else setLocalOpen(false)
    navigate('/')
  }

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

  function markChargePaid(chargeId: string, mid: string) {
    if (!window.confirm('이 회비를 납부완료로 처리할까요?')) return
    setPayStatus(chargeId, mid, 'paid')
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
        className={`stat-tap ${total ? 'dues-warn' : ''}`}
        onClick={() => {
          if (linked) openTotal?.()
          else {
            setLocalOpen((v) => !v)
            setPayingKey(null)
          }
        }}
        aria-expanded={open}
      >
        <span className="muted">미납총액</span>
        <strong>
          {won(total)}
          <span className="stat-tap-hint">{open ? ' ▲' : ' ▼'}</span>
        </strong>
      </button>
      {!linked && open && (
        <div className="unpaid-detail-wrap">
          <button
            type="button"
            className="unpaid-back"
            aria-label="미납총액 닫기"
            onClick={() => {
              setLocalOpen(false)
              setPayingKey(null)
              setPayDraft('')
            }}
          >
            ← 돌아가기
          </button>
          <ul className="unpaid-detail">
            {rows.length === 0 ? (
              <li className="muted">미납 없음</li>
            ) : (
              rows.map((r) => <UnpaidRowItem key={r.key} row={r} {...rowProps} />)
            )}
          </ul>
          {isTreasurer && (
            <form className="unpaid-add stack" onSubmit={onAdd}>
              <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>
                예전 미납 등 — 회원 · 내역 · 금액을 적습니다.
              </p>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="cu-m">회원</label>
                <select id="cu-m" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="cu-t">내역</label>
                <input
                  id="cu-t"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 작년도 미납회비"
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="cu-a">금액 (원)</label>
                <input
                  id="cu-a"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                  placeholder="예: 200000"
                />
              </div>
              <button type="submit" className="btn btn-primary btn-block">
                저장후 홈으로 가기
              </button>
            </form>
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
