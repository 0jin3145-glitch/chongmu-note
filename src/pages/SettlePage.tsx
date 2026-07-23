import { useState, type FormEvent } from 'react'
import { PhotoLightbox, readImageAsDataUrl } from '../components/PhotoLightbox'
import { SceneBackdrop } from '../components/SceneBackdrop'
import { UnpaidTotalTap } from '../components/UnpaidTotalTap'
import { PrivacyNote } from '../components/PrivacyNote'
import { ledgerCheck } from '../data/ledgerCheck'
import {
  balance,
  duesIncome,
  expenseTotal,
  expensesForCharge,
  incomesForCharge,
  otherIncomeTotal,
  paidCount,
  sortedCharges,
  totalIncome,
  unpaidPersonCount,
  unpaidRemindGroups,
  unpaidTotalAll,
  won,
} from '../data/finance'
import { shareSettlementImage } from '../data/shareCard'
import { useStore } from '../data/store'
import type { ShareCardKind } from '../types'

const KINDS: { id: ShareCardKind; label: string }[] = [
  { id: 'settlement', label: '결산' },
  { id: 'status', label: '현황' },
  { id: 'remind', label: '미납안내' },
]

export function SettlePage() {
  const {
    club: clubRaw,
    isTreasurer,
    addExpense,
    addIncome,
    updateClub,
  } = useStore()
  const club = clubRaw!
  const charges = sortedCharges(club)
  const [chargeId, setChargeId] = useState(charges[0]?.id ?? '')
  const charge = charges.find((c) => c.id === chargeId) ?? charges[0]
  const [kind, setKind] = useState<ShareCardKind>('settlement')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [receipt, setReceipt] = useState<string | undefined>()
  const [incTitle, setIncTitle] = useState('')
  const [incAmount, setIncAmount] = useState('')
  const [showIncomeForm, setShowIncomeForm] = useState(false)
  const [showOpeningForm, setShowOpeningForm] = useState(false)
  const [showExpensePanel, setShowExpensePanel] = useState(false)
  const [openBalDraft, setOpenBalDraft] = useState(String(club.openingBalance || ''))
  const [busy, setBusy] = useState(false)
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null)

  const themeId = club.shareThemeId
  const expenseList = charge ? expensesForCharge(club, charge.id) : club.expenses
  const incomeList = charge ? incomesForCharge(club, charge.id) : club.incomes

  function onSaveOpening(e: FormEvent) {
    e.preventDefault()
    const n = Number(openBalDraft.replace(/\D/g, '')) || 0
    updateClub({ openingBalance: n })
    setShowOpeningForm(false)
    window.alert('시작 잔고(기존 잔액)를 저장했습니다.')
  }

  function onIncome(e: FormEvent) {
    e.preventDefault()
    const n = Number(incAmount)
    if (!incTitle.trim() || !n) return
    addIncome(incTitle, n, charge ? { chargeId: charge.id } : undefined)
    setIncTitle('')
    setIncAmount('')
    setShowIncomeForm(false)
  }

  function onExpense(e: FormEvent) {
    e.preventDefault()
    const n = Number(amount)
    if (!title.trim() || !n || !charge) return
    addExpense(title, n, { chargeId: charge.id, receiptDataUrl: receipt })
    setTitle('')
    setAmount('')
    setReceipt(undefined)
  }

  async function sendToKakao() {
    if (!charge) return
    try {
      setBusy(true)
      const mode = await shareSettlementImage(club, charge.id, kind, club.shareThemeId)
      window.alert(
        mode === 'kakao'
          ? '카카오톡 공유 창을 열었습니다.'
          : mode === 'shared'
            ? '공유 창이 열렸습니다. 카카오톡을 고르세요.'
            : '카드를 저장했습니다. 카톡으로 보내세요.',
      )
    } catch {
      window.alert('공유에 실패했습니다. 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  const unpaid = unpaidPersonCount(club)
  const unpaidWon = unpaidTotalAll(club)
  const dues = charge ? duesIncome(club, charge.id) : 0
  const other = charge ? otherIncomeTotal(club, charge.id) : otherIncomeTotal(club)
  const exp = charge ? expenseTotal(club, charge.id) : expenseTotal(club)
  const bal = charge
    ? balance(club, charge.id)
    : club.openingBalance + other - exp
  const check = ledgerCheck(club)

  return (
    <div className="page">
      <p className="eyebrow">결산 · 현황</p>
      <h1 className="brand" style={{ fontSize: '1.6rem' }}>
        장부 · 카톡 보내기
      </h1>
      <p className="lead">기존 잔액을 옮기고, 수입·지출을 맞춰 현 잔액을 봅니다.</p>

      <div className={`card ledger-check ${check.ok ? 'ok' : 'warn'}`} style={{ marginTop: 10 }}>
        <strong>장부 점검</strong>
        <p style={{ margin: '6px 0 0', fontWeight: 700 }}>{check.summary}</p>
        <ul className="ledger-check-list">
          {check.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>

      <div className="card dues-summary" style={{ marginTop: 10 }}>
        <p className="muted" style={{ margin: '0 0 8px', fontSize: '0.88rem' }}>
          모임 현황{charge ? ` · ${charge.title}` : ''}
        </p>
        <div className="settle-grid">
          <div>
            <span className="muted">시작 잔고</span>
            <strong>{won(club.openingBalance)}</strong>
          </div>
          <div>
            <span className="muted">회비 수입</span>
            <strong>{won(dues)}</strong>
          </div>
          <div>
            <span className="muted">기타 수입</span>
            <strong>{won(other)}</strong>
          </div>
          <div>
            <span className="muted">총 수입</span>
            <strong>{won(charge ? totalIncome(club, charge.id) : other)}</strong>
          </div>
          <div>
            <span className="muted">지출</span>
            <strong>{won(exp)}</strong>
          </div>
          <div>
            <span className="muted">현 잔액</span>
            <strong>{won(bal)}</strong>
          </div>
          <UnpaidTotalTap club={club} />
        </div>
      </div>

      {isTreasurer && !showOpeningForm && (
        <button
          type="button"
          className="btn btn-ghost btn-block"
          style={{ marginTop: 12 }}
          onClick={() => {
            setOpenBalDraft(String(club.openingBalance || ''))
            setShowOpeningForm(true)
          }}
        >
          기존 잔액 옮기기
        </button>
      )}

      {isTreasurer && showOpeningForm && (
        <form className="card stack" style={{ marginTop: 12 }} onSubmit={onSaveOpening}>
          <div className="row-between">
            <strong>기존 잔액 옮기기</strong>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 36 }}
              onClick={() => setShowOpeningForm(false)}
            >
              접기
            </button>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            이 앱을 처음 쓸 때, 예전 장부의 남은 돈을 시작 잔고로 적습니다.
          </p>
          <div className="field">
            <label htmlFor="ob">시작 잔고 (원)</label>
            <input
              id="ob"
              inputMode="numeric"
              value={openBalDraft}
              onChange={(e) => setOpenBalDraft(e.target.value.replace(/\D/g, ''))}
              placeholder="예: 120000"
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block">
            시작 잔고 저장
          </button>
        </form>
      )}

      {isTreasurer && !showIncomeForm && (
        <button
          type="button"
          className="btn btn-ghost btn-block"
          style={{ marginTop: 12 }}
          onClick={() => setShowIncomeForm(true)}
        >
          회비 외 수입 추가
        </button>
      )}

      {isTreasurer && showIncomeForm && (
        <form className="card stack" style={{ marginTop: 12 }} onSubmit={onIncome}>
          <div className="row-between">
            <strong>
              회비 외 수입 추가
              {charge ? ` (${charge.title.replace(/\s*회비\s*$/, '').trim() || charge.title})` : ''}
            </strong>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 36 }}
              onClick={() => setShowIncomeForm(false)}
            >
              접기
            </button>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            찬조·후원·기타 수입을 적습니다. (회비 납부는 회비 탭)
          </p>
          <div className="field">
            <label htmlFor="it">내역</label>
            <input
              id="it"
              value={incTitle}
              onChange={(e) => setIncTitle(e.target.value)}
              placeholder="예: 찬조금"
            />
          </div>
          <div className="field">
            <label htmlFor="ia">금액</label>
            <input
              id="ia"
              inputMode="numeric"
              value={incAmount}
              onChange={(e) => setIncAmount(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <button type="submit" className="btn btn-accent btn-block">
            수입 기록
          </button>
        </form>
      )}

      <div className="card" style={{ marginTop: 12 }}>
        <strong>수입 목록</strong>
        {incomeList.length === 0 ? (
          <p className="muted">기타 수입 없음 (회비 수입은 납부 완료분 자동 반영)</p>
        ) : (
          <ul className="member-list">
            {incomeList.map((x) => (
              <li key={x.id} className="row-between">
                <span>
                  {x.title} <span className="muted">{x.date}</span>
                </span>
                <strong>{won(x.amount)}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!charge ? (
        <div className="empty card" style={{ marginTop: 12 }}>
          회비를 등록하면 회차별 결산 카드·지출을 쓸 수 있습니다.
        </div>
      ) : (
        <>
          <div className="card" style={{ marginTop: 12 }}>
            <strong>회차</strong>
            <div className="chip-pick" style={{ marginTop: 8 }}>
              {charges.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`choice choice-sm ${c.id === charge.id ? 'selected' : ''}`}
                  onClick={() => setChargeId(c.id)}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </div>

          <div className="card" style={{ marginTop: 12 }}>
            <strong>공유할 내용</strong>
            <div className="chip-pick" style={{ marginTop: 8 }}>
              {KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  className={`choice choice-sm ${kind === k.id ? 'selected' : ''}`}
                  onClick={() => setKind(k.id)}
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>

          <div className="share-preview" aria-hidden>
            <SceneBackdrop themeId={themeId} />
            <div className="share-preview-inner">
              <p className="eyebrow">
                총무야 · {KINDS.find((k) => k.id === kind)?.label}
              </p>
              <h2>{club.name}</h2>
              {club.scheduleLabel && <p className="muted">일정 {club.scheduleLabel}</p>}
              <hr />
              <p className="charge-title">{charge.title}</p>
              <div className="settle-grid">
                {kind === 'settlement' && (
                  <>
                    <div>
                      <span className="muted">시작잔고</span>
                      <strong>{won(club.openingBalance)}</strong>
                    </div>
                    <div>
                      <span className="muted">회비수입</span>
                      <strong>{won(dues)}</strong>
                    </div>
                    <div>
                      <span className="muted">기타수입</span>
                      <strong>{won(other)}</strong>
                    </div>
                    <div>
                      <span className="muted">지출</span>
                      <strong>{won(exp)}</strong>
                    </div>
                    <div>
                      <span className="muted">현 잔액</span>
                      <strong>{won(bal)}</strong>
                    </div>
                    <div>
                      <span className="muted">미납총액</span>
                      <strong className={unpaidWon ? 'dues-warn' : undefined}>
                        {won(unpaidWon)}
                      </strong>
                    </div>
                    <div>
                      <span className="muted">납부/미납</span>
                      <strong>
                        {paidCount(club, charge.id)} / {unpaid}
                      </strong>
                    </div>
                  </>
                )}
                {kind === 'status' && (
                  <>
                    <div>
                      <span className="muted">현 잔액</span>
                      <strong>{won(bal)}</strong>
                    </div>
                    <div>
                      <span className="muted">미납총액</span>
                      <strong className={unpaidWon ? 'dues-warn' : undefined}>
                        {won(unpaidWon)}
                      </strong>
                    </div>
                    <div>
                      <span className="muted">회비</span>
                      <strong>{won(charge.amount)}</strong>
                    </div>
                    <div>
                      <span className="muted">납부</span>
                      <strong>{paidCount(club, charge.id)}명</strong>
                    </div>
                    <div>
                      <span className="muted">미납</span>
                      <strong>{unpaid}명</strong>
                    </div>
                  </>
                )}
                {kind === 'remind' && (
                  <>
                    <div>
                      <span className="muted">미납총액</span>
                      <strong className={unpaidWon ? 'dues-warn' : undefined}>
                        {won(unpaidWon)}
                      </strong>
                    </div>
                    <div>
                      <span className="muted">미납</span>
                      <strong className={unpaid ? 'dues-warn' : undefined}>
                        {unpaid}명
                      </strong>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <span className="muted">미납 회원</span>
                      <strong>
                        {unpaid
                          ? unpaidRemindGroups(club)
                              .map((g) => g.memberName)
                              .join(', ')
                          : '없음'}
                      </strong>
                    </div>
                  </>
                )}
              </div>
              <p className="share-watermark">이 화면은 총무야앱에서 작성되었습니다.</p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-block"
            style={{ marginTop: 14 }}
            disabled={busy}
            onClick={() => void sendToKakao()}
          >
            {busy ? '카드 만드는 중…' : '화면에 카톡으로 보내기'}
          </button>

          {!showExpensePanel && (
            <button
              type="button"
              className="btn btn-ghost btn-block"
              style={{ marginTop: 12 }}
              onClick={() => setShowExpensePanel(true)}
            >
              지출내역{expenseList.length ? ` (${expenseList.length})` : ''}
            </button>
          )}

          {showExpensePanel && (
            <div className="card stack" style={{ marginTop: 12 }}>
              <div className="row-between">
                <strong>지출내역{charge ? ` (${charge.title})` : ''}</strong>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ minHeight: 36 }}
                  onClick={() => setShowExpensePanel(false)}
                >
                  접기
                </button>
              </div>

              {expenseList.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>
                  등록된 지출 없음
                </p>
              ) : (
                <ul className="member-list">
                  {expenseList.map((x) => (
                    <li key={x.id} className="row-between" style={{ flexWrap: 'wrap' }}>
                      <span>
                        {x.title} <span className="muted">{x.date}</span>
                      </span>
                      <span className="row" style={{ gap: 8 }}>
                        {x.receiptDataUrl && (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ minHeight: 36, padding: '0 10px' }}
                            onClick={() =>
                              setLightbox({ src: x.receiptDataUrl!, title: `${x.title} 영수증` })
                            }
                          >
                            영수증사진
                          </button>
                        )}
                        <strong>{won(x.amount)}</strong>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {isTreasurer && (
                <form className="stack" onSubmit={onExpense}>
                  <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                    새 지출을 입력합니다.
                  </p>
                  <div className="field">
                    <label htmlFor="xt">내역</label>
                    <input
                      id="xt"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="구장비"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="xa">금액</label>
                    <input
                      id="xa"
                      inputMode="numeric"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="xr">영수증 사진 (선택)</label>
                    <input
                      id="xr"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (!f) return
                        void readImageAsDataUrl(f).then(setReceipt).catch(() => {
                          window.alert('이미지를 읽을 수 없습니다.')
                        })
                      }}
                    />
                    {receipt && <p className="muted">영수증 첨부됨</p>}
                  </div>
                  <button type="submit" className="btn btn-primary btn-block">
                    지출 저장
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      )}

      <PrivacyNote />

      {lightbox && (
        <PhotoLightbox
          src={lightbox.src}
          title={lightbox.title}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  )
}
