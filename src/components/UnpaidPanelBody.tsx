import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { activeMembers, unpaidLedger, won } from '../data/finance'
import { useStore } from '../data/store'
import type { Club } from '../types'
import { UnpaidRowItem } from './UnpaidRowItem'
import { useUnpaidPanel } from './unpaidPanelContext'

export function UnpaidPanelBody({ club }: { club: Club }) {
  const navigate = useNavigate()
  const { panel, closePanel, selectedMemberId, setSelectedMemberId, linked } = useUnpaidPanel()
  const { isTreasurer, addCarryUnpaid, payCarryUnpaid, setPayStatus } = useStore()
  const members = activeMembers(club)
  const [memberId, setMemberId] = useState(members[0]?.id ?? '')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [payingKey, setPayingKey] = useState<string | null>(null)
  const [payDraft, setPayDraft] = useState('')

  const rows = unpaidLedger(club)

  useEffect(() => {
    if (!members.some((m) => m.id === memberId)) {
      setMemberId(members[0]?.id ?? '')
    }
  }, [members, memberId])

  useEffect(() => {
    setPayingKey(null)
    setPayDraft('')
  }, [panel, selectedMemberId])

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

  const selectedRows = selectedMemberId ? rows.filter((r) => r.memberId === selectedMemberId) : []
  const selectedName = people.find((p) => p.memberId === selectedMemberId)?.memberName

  if (!linked || !panel) return null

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
    closePanel?.()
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

  return (
    <div className="unpaid-panel-detail">
      <div className="unpaid-detail-wrap">
        <button type="button" className="unpaid-back" aria-label="미납 닫기" onClick={() => closePanel?.()}>
          ← 돌아가기
        </button>

        {panel === 'count' && !selectedMemberId && (
          <>
            {rows.length === 0 ? (
              <ul className="unpaid-detail">
                <li className="muted">미납 없음</li>
              </ul>
            ) : (
              <ul className="unpaid-detail">
                {people.map((p) => (
                  <li key={p.memberId}>
                    <button
                      type="button"
                      className="unpaid-person-pick"
                      onClick={() => setSelectedMemberId?.(p.memberId)}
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
          </>
        )}

        {panel === 'count' && selectedMemberId && (
          <>
            <div className="row-between" style={{ marginBottom: 6 }}>
              <strong>{selectedName} · 미납 {won(selectedRows.reduce((s, r) => s + r.amount, 0))}</strong>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: 32, padding: '0 10px', fontSize: '0.82rem' }}
                onClick={() => setSelectedMemberId?.(null)}
              >
                목록
              </button>
            </div>
            <ul className="unpaid-detail">
              {selectedRows.length === 0 ? (
                <li className="muted">미납 없음</li>
              ) : (
                selectedRows.map((r) => (
                  <UnpaidRowItem key={r.key} row={r} compact {...rowProps} />
                ))
              )}
            </ul>
          </>
        )}

        {panel === 'total' && (
          <>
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
          </>
        )}
      </div>
    </div>
  )
}
