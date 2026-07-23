import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ChargeMeta } from '../components/ChargeMeta'
import { ChargePhotos } from '../components/ChargePhotos'
import { PhotoLightbox, readImageAsDataUrl } from '../components/PhotoLightbox'
import { PlaceInput } from '../components/PlaceInput'
import { PrivacyNote } from '../components/PrivacyNote'
import { UnpaidCountTap } from '../components/UnpaidCountTap'
import { UnpaidPanelBody } from '../components/UnpaidPanelBody'
import { UnpaidPanelProvider } from '../components/unpaidPanelContext'
import { UnpaidTotalTap } from '../components/UnpaidTotalTap'
import {
  balance,
  chargeFullyPaid,
  memberHasUnpaid,
  paidCount,
  paymentOf,
  remindTextForLedger,
  sortedCharges,
  statusLabel,
  unpaidRemindGroups,
  won,
  activeMembers,
} from '../data/finance'
import { useStore } from '../data/store'

export function DuesPage() {
  const {
    state,
    club: clubRaw,
    isTreasurer,
    createCharge,
    setPayStatus,
    claimPaid,
  } = useStore()
  const club = clubRaw!
  const charges = sortedCharges(club)
  const [selectedId, setSelectedId] = useState(charges[0]?.id ?? '')
  const charge = charges.find((c) => c.id === selectedId) ?? charges[0]
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('30000')
  const [due, setDue] = useState(new Date().toISOString().slice(0, 10))
  const [place, setPlace] = useState('')
  const [proofFile, setProofFile] = useState<string | undefined>()
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null)
  const [showCreate, setShowCreate] = useState(charges.length === 0)

  useEffect(() => {
    if (charges.length === 0) setShowCreate(true)
  }, [charges.length])

  useEffect(() => {
    if (!charge && charges[0]) setSelectedId(charges[0].id)
    else if (charge && !charges.some((c) => c.id === selectedId) && charges[0]) {
      setSelectedId(charges[0].id)
    }
  }, [charges, charge, selectedId])

  const remindGroups = useMemo(() => unpaidRemindGroups(club), [club])

  function onCreate(e: FormEvent) {
    e.preventDefault()
    const n = Number(amount)
    if (!title.trim() || !n) return
    createCharge(title, n, due, place)
    setTitle('')
    setPlace('')
    setShowCreate(false)
  }

  function copyRemindPack() {
    const text = remindGroups
      .map((g) => remindTextForLedger(club.name, g.memberName, g.items))
      .join('\n\n---\n\n')
    void navigator.clipboard.writeText(text || '미납 없음')
    window.alert(remindGroups.length ? '미납 안내문을 복사했습니다.' : '미납이 없습니다.')
  }

  async function onClaim() {
    if (!charge) return
    claimPaid(charge.id, proofFile)
    setProofFile(undefined)
    window.alert('입금 확인 요청을 보냈습니다. 총무가 승인하면 납부완료로 바뀝니다.')
  }

  return (
    <div className="page">
      <p className="eyebrow">회비</p>
      <h1 className="brand" style={{ fontSize: '1.6rem' }}>
        {isTreasurer ? '회비 · 납부' : '내 입금 확인'}
      </h1>

      {charge && (
        <div className="card dues-summary" style={{ marginTop: 10 }}>
          <p className="muted" style={{ margin: '0 0 8px', fontSize: '0.88rem' }}>
            {charge.title} 기준
          </p>
          <UnpaidPanelProvider>
            <div className="settle-grid">
              <div>
                <span className="muted">현 잔액</span>
                <strong>{won(balance(club, charge.id))}</strong>
              </div>
              <UnpaidTotalTap club={club} />
              <div>
                <span className="muted">납부</span>
                <strong>{paidCount(club, charge.id)}명</strong>
              </div>
              <UnpaidCountTap club={club} />
              <UnpaidPanelBody club={club} />
            </div>
          </UnpaidPanelProvider>
        </div>
      )}

      {charges.length > 0 && (
        <div className="card" style={{ marginTop: 12 }}>
          <strong>회차 선택</strong>
          <div className="chip-pick" style={{ marginTop: 8 }}>
            {charges.map((c) => {
              const done = chargeFullyPaid(club, c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`choice choice-sm ${done ? 'choice-done' : 'choice-owing'} ${c.id === charge?.id ? 'selected' : ''}`}
                  onClick={() => setSelectedId(c.id)}
                >
                  {c.title}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {isTreasurer && charges.length > 0 && !showCreate && (
        <button
          type="button"
          className="btn btn-ghost btn-block"
          style={{ marginTop: 12 }}
          onClick={() => setShowCreate(true)}
        >
          새 회차, 이번 회비 및 장소 등록
        </button>
      )}

      {isTreasurer && showCreate && (
        <form className="card stack" style={{ marginTop: 12 }} onSubmit={onCreate}>
          <div className="row-between">
            <strong>새 회차, 이번 회비 및 장소 등록</strong>
            {charges.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: 36 }}
                onClick={() => setShowCreate(false)}
              >
                접기
              </button>
            )}
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            새 회차 회비와 장소를 올리면 회원에게 납부 상태가 생깁니다.
          </p>
          <div className="field">
            <label htmlFor="t">제목</label>
            <input
              id="t"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="4월 회비"
            />
          </div>
          <div className="row">
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="a">금액</label>
              <input
                id="a"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="d">기한</label>
              <input id="d" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            </div>
          </div>
          <PlaceInput
            id="place"
            value={place}
            onChange={setPlace}
            placeholder="예: 산성동 맛집"
          />
          <button type="submit" className="btn btn-primary btn-block">
            회비 및 장소 등록
          </button>
        </form>
      )}

      {!charge ? (
        <div className="empty card" style={{ marginTop: 12 }}>
          아직 등록된 회비가 없습니다.
        </div>
      ) : (
        <div className="card" style={{ marginTop: 12 }}>
          <strong>
            {charge.title} · {won(charge.amount)}
          </strong>
          <ChargeMeta place={charge.place} dueDate={charge.dueDate} />
          <ChargePhotos chargeId={charge.id} chargeTitle={charge.title} />
          <ul className="member-list">
            {activeMembers(club).map((m) => {
              const row = paymentOf(club, charge.id, m.id)
              const st = row?.status ?? 'unpaid'
              const owing = memberHasUnpaid(club, m.id)
              return (
                <li key={m.id} className="row-between" style={{ flexWrap: 'wrap' }}>
                  <span>
                    {m.name}{' '}
                    {owing ? (
                      <span className="pill pill-unpaid">미납</span>
                    ) : (
                      <span className={`pill pill-${st}`}>{statusLabel(st)}</span>
                    )}
                    {owing && st === 'paid' && (
                      <span className="muted" style={{ fontSize: '0.78rem', marginLeft: 4 }}>
                        (이번 회비 납부·이전미납 있음)
                      </span>
                    )}
                  </span>
                  <span className="row" style={{ gap: 4, flexWrap: 'wrap' }}>
                    {row?.proofDataUrl && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ minHeight: 40, padding: '0 10px' }}
                        onClick={() =>
                          setLightbox({ src: row.proofDataUrl!, title: `${m.name} 입금증` })
                        }
                      >
                        입금증
                      </button>
                    )}
                    {isTreasurer ? (
                      <>
                        {st === 'pending' && (
                          <button
                            type="button"
                            className="btn btn-accent"
                            style={{ minHeight: 40, padding: '0 10px' }}
                            onClick={() => setPayStatus(charge.id, m.id, 'paid')}
                          >
                            승인
                          </button>
                        )}
                        {st !== 'paid' && (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ minHeight: 40, padding: '0 10px' }}
                            onClick={() => setPayStatus(charge.id, m.id, 'paid')}
                          >
                            납부완료
                          </button>
                        )}
                      </>
                    ) : (
                      m.id === state.meId &&
                      st === 'unpaid' && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ minHeight: 40 }}
                          onClick={() => void onClaim()}
                        >
                          냈어요
                        </button>
                      )
                    )}
                  </span>
                </li>
              )
            })}
          </ul>

          {!isTreasurer &&
            paymentOf(club, charge.id, state.meId)?.status === 'unpaid' && (
              <div className="field" style={{ marginTop: 12 }}>
                <label htmlFor="proof">입금증 사진 (선택)</label>
                <input
                  id="proof"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (!f) return
                    void readImageAsDataUrl(f).then(setProofFile).catch(() => {
                      window.alert('이미지를 읽을 수 없습니다.')
                    })
                  }}
                />
                {proofFile && <p className="muted">첨부됨 · 아래 「냈어요」를 누르세요</p>}
              </div>
            )}

          {isTreasurer && (
            <button
              type="button"
              className="btn btn-accent btn-block"
              style={{ marginTop: 12 }}
              onClick={copyRemindPack}
            >
              미납 안내문 복사 (카톡용)
            </button>
          )}
          <PrivacyNote compact />
        </div>
      )}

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
