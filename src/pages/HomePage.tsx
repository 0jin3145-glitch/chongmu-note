import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChargeMeta } from '../components/ChargeMeta'
import { PrivacyNote } from '../components/PrivacyNote'
import { SceneBackdrop } from '../components/SceneBackdrop'
import { UnpaidCountTap } from '../components/UnpaidCountTap'
import { UnpaidPanelBody } from '../components/UnpaidPanelBody'
import { UnpaidPanelProvider } from '../components/unpaidPanelContext'
import { UnpaidTotalTap } from '../components/UnpaidTotalTap'
import { downloadClubBackup, downloadFullBackup, readBackupFile } from '../data/backup'
import { copyText } from '../data/copyText'
import { exportClubCsv } from '../data/exportCsv'
import {
  balance,
  inviteLink,
  latestCharge,
  memberHasUnpaid,
  paidCount,
  paymentOf,
  statusLabel,
  unpaidLedger,
  won,
  activeMembers,
} from '../data/finance'
import { enableReminders, maybeNotifyDues } from '../data/reminders'
import { fcmConfigured } from '../data/push'
import { SHARE_THEMES } from '../data/themes'
import { useStore } from '../data/store'

const SCHEDULE_PRESETS = [
  '매월 둘째주 토요일',
  '매월 첫째주 일요일',
  '매주 토요일',
  '매주 일요일',
  '격주 수요일',
]

function ClubAction({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" className="club-action" aria-label={label} onClick={onClick}>
      <span className="club-action-circle">{children}</span>
      <span className="club-action-txt">{label}</span>
    </button>
  )
}

export function HomePage() {
  const {
    state,
    club: clubRaw,
    isTreasurer,
    meName,
    addMember,
    updateClub,
    switchClub,
    createClub,
    setRemindersEnabled,
    setShareTheme,
    switchRoleDemo,
    resetDemo,
    replaceState,
  } = useStore()
  const club = clubRaw!
  const charge = latestCharge(club)
  const myPay = charge ? paymentOf(club, charge.id, state.meId) : null
  const [memberName, setMemberName] = useState('')
  const [showAddMember, setShowAddMember] = useState(false)
  const [edit, setEdit] = useState(false)
  const [name, setName] = useState(club.name)
  const [scheduleLabel, setScheduleLabel] = useState(club.scheduleLabel)
  const [bankName, setBankName] = useState(club.bankName)
  const [bankAccount, setBankAccount] = useState(club.bankAccount)
  const [accountHolder, setAccountHolder] = useState(club.accountHolder)
  const [descOpen, setDescOpen] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [descDraft, setDescDraft] = useState(club.description)
  const [flash, setFlash] = useState<string | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)

  function showFlash(msg: string) {
    setFlash(msg)
    window.setTimeout(() => setFlash(null), 2800)
  }

  useEffect(() => {
    setName(club.name)
    setScheduleLabel(club.scheduleLabel)
    setBankName(club.bankName)
    setBankAccount(club.bankAccount)
    setAccountHolder(club.accountHolder)
    setDescDraft(club.description)
  }, [
    club.id,
    club.name,
    club.description,
    club.scheduleLabel,
    club.bankName,
    club.bankAccount,
    club.accountHolder,
  ])

  useEffect(() => {
    if (state.remindersEnabled) maybeNotifyDues(club)
  }, [club, state.remindersEnabled])

  function onAdd(e: FormEvent) {
    e.preventDefault()
    if (!memberName.trim()) return
    addMember(memberName)
    setMemberName('')
    setShowAddMember(false)
  }

  function onSaveClub(e: FormEvent) {
    e.preventDefault()
    updateClub({
      name: name.trim() || club.name,
      scheduleLabel: scheduleLabel.trim(),
      bankName: bankName.trim(),
      bankAccount: bankAccount.trim(),
      accountHolder: accountHolder.trim(),
    })
    setEdit(false)
  }

  function openClubEdit(kind: 'schedule' | 'bank' | 'all') {
    const hasSchedule = Boolean(club.scheduleLabel.trim())
    const hasBank = Boolean(club.bankAccount.trim())
    const registered = kind === 'schedule' ? hasSchedule : kind === 'bank' ? hasBank : hasSchedule || hasBank

    if (registered) {
      if (!window.confirm('수정하시겠습니까?')) return
    }
    setEdit(true)
    // focus hint for form
    window.setTimeout(() => {
      const id = kind === 'bank' ? 'ba' : kind === 'schedule' ? 'sched' : 'cname'
      document.getElementById(id)?.focus()
    }, 50)
  }

  async function copyAccount() {
    if (!club.bankAccount) {
      showFlash('모임통장 계좌를 먼저 등록해 주세요.')
      return
    }
    const text = `[총무야] ${club.name}
모임통장 ${club.bankName} ${club.bankAccount}
예금주 ${club.accountHolder || '-'}
일정 ${club.scheduleLabel || '-'}`
    const ok = await copyText(text)
    showFlash(ok ? '모임계좌를 복사했습니다.' : '복사에 실패했습니다. 계좌를 직접 선택해 주세요.')
  }

  function openInvite() {
    setInviteOpen(true)
  }

  async function copyInviteText() {
    const link = inviteLink(club.inviteCode)
    const text = `[총무야] ${club.name}
회원 초대
초대코드: ${club.inviteCode}
링크: ${link}`
    const ok = await copyText(text)
    showFlash(ok ? '초대 내용을 복사했습니다. 카톡에 붙여넣으세요.' : '직접 길게 눌러 복사해 주세요.')
  }

  async function onReminders() {
    const ok = await enableReminders()
    setRemindersEnabled(ok)
    if (ok) {
      maybeNotifyDues(club)
      showFlash(
        fcmConfigured()
          ? '알림을 켰습니다. (FCM 키 있음 · 로컬 알림 사용 중)'
          : '회비 D-day 로컬 알림을 켰습니다.',
      )
    } else {
      showFlash('알림 권한이 필요합니다.')
    }
  }

  async function onRestoreBackup(file: File | undefined) {
    if (!file) return
    try {
      const backup = await readBackupFile(file)
      if (backup.kind !== 'chongmuya-full' || !backup.state) {
        showFlash('전체 백업 파일을 선택해 주세요.')
        return
      }
      if (!window.confirm('현재 데이터를 이 백업으로 바꿀까요?')) return
      replaceState(backup.state)
      showFlash('백업을 복구했습니다.')
    } catch (err) {
      showFlash(err instanceof Error ? err.message : '복구 실패')
    }
  }

  function onNewClub() {
    const n = window.prompt('새 모임 이름')
    if (!n?.trim()) return
    createClub(n.trim(), meName || '총무')
  }

  function openDesc() {
    setDescDraft(club.description)
    setDescOpen(true)
  }

  function saveDesc(e: FormEvent) {
    e.preventDefault()
    if (!isTreasurer) {
      setDescOpen(false)
      return
    }
    updateClub({ description: descDraft.trim() })
    setDescOpen(false)
  }

  const clubHero = (
    <div className="club-hero">
      <p className="section-label">모임명</p>
      <div className="club-hero-line">
        <h1 className="club-hero-name">{club.name}</h1>
        <div className="club-hero-actions">
          <ClubAction label="모임설명" onClick={openDesc}>
            ✎
          </ClubAction>
          <ClubAction label="모임목록" onClick={() => setListOpen(true)}>
            ☰
          </ClubAction>
          {isTreasurer && (
            <ClubAction label="새모임" onClick={onNewClub}>
              +
            </ClubAction>
          )}
        </div>
      </div>
      {club.description ? <p className="club-hero-desc">{club.description}</p> : null}
    </div>
  )

  const modals = (
    <>
      {descOpen && (
        <div className="modal-backdrop" role="dialog" onClick={() => setDescOpen(false)}>
          <form
            className="modal-card card stack"
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveDesc}
          >
            <strong>모임설명</strong>
            <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
              회원에게 보이는 짧은 소개입니다.
            </p>
            <textarea
              className="club-desc-input"
              rows={4}
              value={descDraft}
              onChange={(e) => setDescDraft(e.target.value)}
              placeholder="예: 매주 토요일 아침 조기축구"
              maxLength={120}
              readOnly={!isTreasurer}
            />
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setDescOpen(false)}>
                닫기
              </button>
              {isTreasurer && (
                <button type="submit" className="btn btn-primary">
                  저장
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {listOpen && (
        <div className="modal-backdrop" role="dialog" onClick={() => setListOpen(false)}>
          <div className="modal-card card" onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <strong>모임목록</strong>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: 40 }}
                onClick={() => setListOpen(false)}
              >
                닫기
              </button>
            </div>
            <ul className="club-list-modal">
              {state.clubs.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`club-list-item ${c.id === club.id ? 'selected' : ''}`}
                    onClick={() => {
                      switchClub(c.id)
                      setListOpen(false)
                    }}
                  >
                    <span>{c.name}</span>
                    {c.id === club.id && <span className="muted">현재</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {inviteOpen && (
        <div className="modal-backdrop" role="dialog" onClick={() => setInviteOpen(false)}>
          <div className="modal-card card stack" onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <strong>회원초대</strong>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: 40 }}
                onClick={() => setInviteOpen(false)}
              >
                닫기
              </button>
            </div>
            <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.5 }}>
              모임에 새 회원을 부를 때 씁니다.
              <br />
              초대코드·링크는 같은 기기 데모용이고, <strong>다른 폰</strong>은 아래 「초대용 파일
              저장」을 카톡으로 보낸 뒤, 받는 사람이 총무야에서 「파일로 복구」하면 들어옵니다.
            </p>
            <p className="muted" style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.45 }}>
              서버 계정 연동(실시간 동기화)은 키·백엔드 준비 후 연결됩니다.
            </p>
            <div className="field">
              <label>초대코드</label>
              <input readOnly value={club.inviteCode} onFocus={(e) => e.target.select()} />
            </div>
            <div className="field">
              <label>링크</label>
              <input
                readOnly
                value={inviteLink(club.inviteCode)}
                onFocus={(e) => e.target.select()}
              />
            </div>
            <button type="button" className="btn btn-primary btn-block" onClick={() => void copyInviteText()}>
              카톡용으로 복사
            </button>
            <button
              type="button"
              className="btn btn-accent btn-block"
              onClick={() => {
                downloadClubBackup(club)
                showFlash('초대용 파일을 저장했습니다. 카톡으로 보내세요.')
              }}
            >
              초대용 파일 저장 (다른 폰용)
            </button>
          </div>
        </div>
      )}
    </>
  )

  if (!isTreasurer) {
    const myUnpaidRows = unpaidLedger(club).filter((r) => r.memberId === state.meId)
    const myUnpaidSum = myUnpaidRows.reduce((s, r) => s + r.amount, 0)
    const nextEvent = club.events[0]

    return (
      <div className="page">
        {clubHero}
        <div className="card next-card" style={{ marginTop: 12 }}>
          <p className="eyebrow">오늘 할 일</p>
          <ul className="member-next">
            <li>
              {memberHasUnpaid(club, state.meId)
                ? `미납 ${won(myUnpaidSum)} · 회비 탭에서 확인`
                : '미납 없음'}
            </li>
            <li>{club.scheduleLabel ? `일정 ${club.scheduleLabel}` : '정기 일정 미등록'}</li>
            <li>{nextEvent ? `출석 ${nextEvent.title} · ${nextEvent.date}` : '다가올 출석 일정 없음'}</li>
          </ul>
          <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
            <Link to="/dues" className="btn btn-primary">
              내 회비
            </Link>
            <Link to="/attend" className="btn btn-ghost">
              출석
            </Link>
          </div>
        </div>

        <div className="card info-hero" style={{ marginTop: 12 }}>
          <div className="info-row">
            <span className="muted">정기 일정</span>
            <strong>{club.scheduleLabel || '미등록'}</strong>
          </div>
          <div className="info-row">
            <span className="muted">모임통장</span>
            <strong>
              {club.bankAccount ? `${club.bankName} ${club.bankAccount}` : '미등록'}
            </strong>
          </div>
          {club.accountHolder && (
            <div className="info-row">
              <span className="muted">예금주</span>
              <strong>{club.accountHolder}</strong>
            </div>
          )}
          <button
            type="button"
            className="btn btn-primary btn-block"
            style={{ marginTop: 12 }}
            onClick={() => void copyAccount()}
          >
            모임계좌복사
          </button>
        </div>

        {charge && (
          <div className="card next-card" style={{ marginTop: 12 }}>
            <p className="eyebrow">내 납부</p>
            <h2 style={{ margin: '4px 0 8px', fontFamily: 'var(--font-display)' }}>
              {charge.title} {won(charge.amount)}
            </h2>
            <ChargeMeta place={charge.place} dueDate={charge.dueDate} />
            <p className="muted" style={{ margin: '8px 0 0' }}>
              <span
                className={`pill pill-${memberHasUnpaid(club, state.meId) ? 'unpaid' : myPay?.status ?? 'unpaid'}`}
              >
                {memberHasUnpaid(club, state.meId)
                  ? '미납'
                  : statusLabel(myPay?.status ?? 'unpaid')}
              </span>
            </p>
            <Link to="/dues" className="btn btn-primary btn-block" style={{ marginTop: 12 }}>
              입금 확인 보내기
            </Link>
          </div>
        )}

        <PrivacyNote />
        <button
          type="button"
          className="btn btn-ghost btn-block"
          style={{ marginTop: 12 }}
          onClick={switchRoleDemo}
        >
          데모: 총무 시점으로
        </button>
        {flash && <div className="app-flash">{flash}</div>}
        {modals}
      </div>
    )
  }

  return (
    <div className="page">
      {clubHero}

      <div className="card info-hero" style={{ marginTop: 12 }}>
        <div className="row-between" style={{ marginBottom: 4 }}>
          <span className="chip">총무 · {meName}</span>
        </div>
        <button
          type="button"
          className="info-tap"
          onClick={() => openClubEdit('schedule')}
        >
          <span className="muted">정기 일정</span>
          <strong className={club.scheduleLabel ? undefined : 'info-cta'}>
            {club.scheduleLabel || '등록하기'}
          </strong>
        </button>
        <button type="button" className="info-tap" onClick={() => openClubEdit('bank')}>
          <span className="muted">모임통장</span>
          <strong className={club.bankAccount ? undefined : 'info-cta'}>
            {club.bankAccount
              ? `${club.bankName} ${club.bankAccount}`
              : '등록하기'}
          </strong>
        </button>
        {club.accountHolder ? (
          <button type="button" className="info-tap" onClick={() => openClubEdit('bank')}>
            <span className="muted">예금주</span>
            <strong>{club.accountHolder}</strong>
          </button>
        ) : (
          <button type="button" className="info-tap" onClick={() => openClubEdit('bank')}>
            <span className="muted">예금주</span>
            <strong className="info-cta">등록하기</strong>
          </button>
        )}
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => void copyAccount()}>
            모임계좌복사
          </button>
          <button type="button" className="btn btn-accent" onClick={openInvite}>
            회원초대
          </button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <p className="muted" style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700 }}>
          원하시는 배경을 선택하세요
        </p>
        <div className="theme-grid" style={{ marginTop: 10 }}>
          {SHARE_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`theme-swatch ${club.shareThemeId === t.id ? 'selected' : ''}`}
              onClick={() => setShareTheme(t.id)}
              aria-label={`${t.label} ${t.hint}`}
              title={t.hint}
            >
              <SceneBackdrop themeId={t.id} />
              <span className="theme-swatch-label">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {edit && (
        <form className="card stack" style={{ marginTop: 12 }} onSubmit={onSaveClub}>
          <div className="row-between">
            <strong>모임 정보</strong>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 36 }}
              onClick={() => setEdit(false)}
            >
              닫기
            </button>
          </div>
          <div className="field">
            <label htmlFor="cname">모임 이름</label>
            <input id="cname" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="sched">정기 일정</label>
            <input
              id="sched"
              value={scheduleLabel}
              onChange={(e) => setScheduleLabel(e.target.value)}
              list="schedule-presets"
            />
            <datalist id="schedule-presets">
              {SCHEDULE_PRESETS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor="bn">은행</label>
            <input id="bn" value={bankName} onChange={(e) => setBankName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="ba">계좌번호</label>
            <input id="ba" value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="ah">예금주</label>
            <input id="ah" value={accountHolder} onChange={(e) => setAccountHolder(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary btn-block">
            저장
          </button>
        </form>
      )}

      {charge && (
        <div className="card next-card" style={{ marginTop: 12 }}>
          <p className="eyebrow">이번 회차</p>
          <h2 style={{ margin: '4px 0 8px', fontFamily: 'var(--font-display)' }}>
            {charge.title} {won(charge.amount)}
          </h2>
          <UnpaidPanelProvider>
            <div className="settle-grid" style={{ margin: '8px 0 4px' }}>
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
          <ChargeMeta place={charge.place} dueDate={charge.dueDate} />
          <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
            <Link to="/dues" className="btn btn-primary">
              회비 관리
            </Link>
            <Link to="/settle" className="btn btn-ghost">
              결산 · 카톡
            </Link>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 12 }}>
        <div className="row-between" style={{ alignItems: 'center' }}>
          <strong>회원 {activeMembers(club).length}명</strong>
          <span className="row" style={{ gap: 2 }}>
            {isTreasurer && (
              <Link to="/members" className="club-action" aria-label="회원관리">
                <span className="club-action-circle">⚙</span>
                <span className="club-action-txt">회원관리</span>
              </Link>
            )}
            <ClubAction
              label="회원추가"
              onClick={() => {
                setShowAddMember(true)
                window.setTimeout(() => document.getElementById('new-member')?.focus(), 50)
              }}
            >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.3 0-6 1.6-6 3.5V19h12v-1.5c0-1.9-2.7-3.5-6-3.5Zm7-5.5h-1.5V7H16v1.5h-1.5V10H16v1.5h1.5V10H19V8.5Z"
              />
            </svg>
          </ClubAction>
          </span>
        </div>
        <ul
          className={`member-list-home ${
            activeMembers(club).length >= 6 ? 'member-list-home--grid' : 'member-list-home--row'
          }`}
        >
          {activeMembers(club).map((m) => (
            <li key={m.id} className="member-chip">
              <span className="member-chip-name">{m.name}</span>
              <span className="member-chip-role">{m.role === 'treasurer' ? '총무' : '회원'}</span>
            </li>
          ))}
        </ul>
        {showAddMember && (
          <form className="stack" style={{ marginTop: 10 }} onSubmit={onAdd}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="new-member">이름</label>
              <input
                id="new-member"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="회원 이름"
              />
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setShowAddMember(false)
                  setMemberName('')
                }}
              >
                취소
              </button>
              <button type="submit" className="btn btn-primary">
                저장
              </button>
            </div>
          </form>
        )}

        <div className="home-tool-row">
          <button
            type="button"
            className={`home-tool ${state.remindersEnabled ? 'home-tool-on' : ''}`}
            onClick={() => void onReminders()}
            aria-label="회비 D-day 알림"
          >
            <span className="home-tool-icon" aria-hidden="true">
              🔔
            </span>
            <span className="home-tool-label">{state.remindersEnabled ? '알림 켜짐' : '회비알림'}</span>
          </button>
          <button
            type="button"
            className="home-tool"
            onClick={() => exportClubCsv(club, charge?.id)}
            aria-label="엑셀 CSV 보내기"
          >
            <span className="home-tool-icon" aria-hidden="true">
              📊
            </span>
            <span className="home-tool-label">엑셀</span>
          </button>
          <button
            type="button"
            className="home-tool"
            onClick={() => {
              downloadFullBackup(state)
              showFlash('전체 백업 파일을 저장했습니다.')
            }}
            aria-label="데이터 백업"
          >
            <span className="home-tool-icon" aria-hidden="true">
              💾
            </span>
            <span className="home-tool-label">백업</span>
          </button>
          <label className="home-tool" aria-label="백업 복구">
            <span className="home-tool-icon" aria-hidden="true">
              ↩
            </span>
            <span className="home-tool-label">복구</span>
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                void onRestoreBackup(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
        </div>
      </div>

      <PrivacyNote />

      <button type="button" className="btn btn-ghost btn-block" style={{ marginTop: 12 }} onClick={switchRoleDemo}>
        데모: 회원 시점
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-block"
        style={{ marginTop: 8 }}
        onClick={() => {
          if (window.confirm('초기화할까요?')) resetDemo()
        }}
      >
        데모 초기화
      </button>
      {flash && <div className="app-flash">{flash}</div>}
      {modals}
    </div>
  )
}
