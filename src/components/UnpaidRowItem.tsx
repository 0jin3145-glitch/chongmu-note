import { won } from '../data/finance'
import type { UnpaidLedgerRow } from './unpaidTypes'

type Props = {
  row: UnpaidLedgerRow
  isTreasurer: boolean
  payingKey: string | null
  payDraft: string
  onStartPay: (key: string, remain: number) => void
  onConfirmPay: (carryId: string, remain: number) => void
  onCancelPay: () => void
  onSetPayDraft: (v: string) => void
  onMarkChargePaid: (chargeId: string, memberId: string) => void
  compact?: boolean
}

export function UnpaidRowItem({
  row,
  isTreasurer,
  payingKey,
  payDraft,
  onStartPay,
  onConfirmPay,
  onCancelPay,
  onSetPayDraft,
  onMarkChargePaid,
  compact = false,
}: Props) {
  const paying = payingKey === row.key

  return (
    <li style={{ alignItems: 'flex-start' }}>
      <div className="row-between" style={{ width: '100%', alignItems: 'flex-start' }}>
        <span>
          {!compact && (
            <>
              {row.memberName}
              <span className="muted" style={{ display: 'block', fontSize: '0.82rem' }}>
                {row.chargeTitle}
              </span>
            </>
          )}
          {compact && (
            <span className="muted" style={{ fontSize: '0.88rem' }}>
              {row.chargeTitle}
            </span>
          )}
        </span>
        <span className="row" style={{ gap: 6, alignItems: 'center' }}>
          <strong>{won(row.amount)}</strong>
          {isTreasurer && row.carryId && !paying && (
            <button
              type="button"
              className="btn btn-accent"
              style={{ minHeight: 32, padding: '0 10px', fontSize: '0.78rem' }}
              onClick={() => onStartPay(row.key, row.amount)}
            >
              납부
            </button>
          )}
          {isTreasurer && row.chargeId && !row.carryId && (
            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: 32, padding: '0 10px', fontSize: '0.78rem' }}
              onClick={() => onMarkChargePaid(row.chargeId, row.memberId)}
            >
              납부완료
            </button>
          )}
        </span>
      </div>
      {isTreasurer && row.carryId && paying && (
        <div className="unpaid-pay-row">
          <div className="field" style={{ marginBottom: 0, flex: 1 }}>
            <label htmlFor={`pay-${row.key}`}>납부 금액 (원)</label>
            <input
              id={`pay-${row.key}`}
              inputMode="numeric"
              value={payDraft}
              onChange={(e) => onSetPayDraft(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <div className="row" style={{ flexWrap: 'wrap', marginTop: 6 }}>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 36 }}
              onClick={() => onSetPayDraft(String(row.amount))}
            >
              전액
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: 36 }}
              onClick={() => onConfirmPay(row.carryId!, row.amount)}
            >
              납부 저장
            </button>
            <button type="button" className="btn btn-ghost" style={{ minHeight: 36 }} onClick={onCancelPay}>
              취소
            </button>
          </div>
        </div>
      )}
    </li>
  )
}
