import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { PrivacyNote } from '../components/PrivacyNote'
import { clubFromBackup, readBackupFile } from '../data/backup'
import { useStore } from '../data/store'

export function WelcomePage() {
  const { createClub, joinByInvite, importClubPack, replaceState, club, resetDemo, state } =
    useStore()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<'create' | 'join' | 'restore'>('create')
  const [name, setName] = useState('')
  const [treasurer, setTreasurer] = useState('')
  const [scheduleLabel, setScheduleLabel] = useState('매월 둘째주 토요일')
  const [bankName, setBankName] = useState('카카오뱅크')
  const [bankAccount, setBankAccount] = useState('')
  const [accountHolder, setAccountHolder] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [joinName, setJoinName] = useState('')

  useEffect(() => {
    const inv = params.get('invite')
    if (inv) {
      setInviteCode(inv)
      setMode('join')
    }
  }, [params])

  function onCreate(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      window.alert('모임 이름을 입력해 주세요.')
      return
    }
    createClub(name, treasurer || '총무', {
      scheduleLabel,
      bankName,
      bankAccount,
      accountHolder: accountHolder || treasurer,
    })
    navigate('/')
  }

  function onJoin(e: FormEvent) {
    e.preventDefault()
    const r = joinByInvite(inviteCode, joinName)
    if (!r.ok) {
      window.alert(r.reason)
      return
    }
    navigate('/')
  }

  async function onRestoreFile(file: File | undefined) {
    if (!file) return
    try {
      const backup = await readBackupFile(file)
      if (backup.kind === 'chongmuya-full' && backup.state) {
        if (!window.confirm('이 기기의 현재 데이터를 백업으로 바꿀까요?')) return
        replaceState(backup.state)
        window.alert('백업을 복구했습니다.')
        navigate('/')
        return
      }
      const pack = clubFromBackup(backup)
      if (!pack) {
        window.alert('모임 데이터를 읽을 수 없습니다.')
        return
      }
      const who = window.prompt('이 모임에서 쓸 내 이름', joinName || '')
      if (!who?.trim()) return
      const r = importClubPack(pack, who.trim())
      if (!r.ok) {
        window.alert(r.reason)
        return
      }
      window.alert('모임 파일을 불러왔습니다. (다른 폰에서도 가능)')
      navigate('/')
    } catch (err) {
      window.alert(err instanceof Error ? err.message : '백업 파일을 읽을 수 없습니다.')
    }
  }

  return (
    <div className="app-shell theme-forest" data-theme="forest">
      <div className="scene-backdrop scene-forest" aria-hidden>
        <div className="scene-sky" />
        <div className="scene-mid" />
        <div className="scene-fore" />
        <div className="scene-drift a" />
        <div className="scene-drift b" />
      </div>
      <div className="app-shell-inner">
        <div className="page">
          <p className="eyebrow">총무야</p>
          <h1 className="brand">모임 시작</h1>
          <p className="lead">만들거나, 초대·백업으로 들어옵니다.</p>

          <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`choice ${mode === 'create' ? 'selected' : ''}`}
              onClick={() => setMode('create')}
            >
              모임 만들기
            </button>
            <button
              type="button"
              className={`choice ${mode === 'join' ? 'selected' : ''}`}
              onClick={() => setMode('join')}
            >
              초대코드
            </button>
            <button
              type="button"
              className={`choice ${mode === 'restore' ? 'selected' : ''}`}
              onClick={() => setMode('restore')}
            >
              파일로 복구
            </button>
          </div>

          {mode === 'create' ? (
            <form className="card stack" style={{ marginTop: 16 }} onSubmit={onCreate}>
              <div className="field">
                <label htmlFor="club">모임 이름</label>
                <input
                  id="club"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="예: 조기축구 A조"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="tr">총무 이름</label>
                <input
                  id="tr"
                  value={treasurer}
                  onChange={(e) => setTreasurer(e.target.value)}
                  placeholder="예: 김총무"
                />
              </div>
              <div className="field">
                <label htmlFor="sched">정기 일정</label>
                <input
                  id="sched"
                  value={scheduleLabel}
                  onChange={(e) => setScheduleLabel(e.target.value)}
                  list="welcome-sched"
                />
                <datalist id="welcome-sched">
                  <option value="매월 둘째주 토요일" />
                  <option value="매월 첫째주 일요일" />
                  <option value="매주 토요일" />
                  <option value="격주 수요일" />
                </datalist>
              </div>
              <div className="field">
                <label htmlFor="bn">모임통장 은행</label>
                <input id="bn" value={bankName} onChange={(e) => setBankName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="ba">모임통장 계좌번호</label>
                <input
                  id="ba"
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  placeholder="3333-00-0000000"
                />
              </div>
              <div className="field">
                <label htmlFor="ah">예금주</label>
                <input
                  id="ah"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-block">
                시작하기
              </button>
            </form>
          ) : mode === 'join' ? (
            <form className="card stack" style={{ marginTop: 16 }} onSubmit={onJoin}>
              <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                같은 기기 데모는 초대코드로, 다른 폰은 「파일로 복구」로 모임 JSON을 불러오세요.
              </p>
              <div className="field">
                <label htmlFor="inv">초대코드</label>
                <input
                  id="inv"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="예: CHONGMUYA"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="jn">내 이름</label>
                <input
                  id="jn"
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="카톡에 보이는 이름"
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-block">
                참여하기
              </button>
            </form>
          ) : (
            <div className="card stack" style={{ marginTop: 16 }}>
              <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.5 }}>
                총무가 보낸 <strong>백업/초대용 JSON</strong>을 선택하면, 이 폰에서도 같은 모임을
                볼 수 있습니다. (서버 없이 파일로 동기화)
              </p>
              <div className="field">
                <label htmlFor="bk">백업 · 초대 파일</label>
                <input
                  id="bk"
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void onRestoreFile(e.target.files?.[0])}
                />
              </div>
              <PrivacyNote compact />
            </div>
          )}

          {club && (
            <button
              type="button"
              className="btn btn-ghost btn-block"
              style={{ marginTop: 12 }}
              onClick={() => navigate('/')}
            >
              {club.name} 으로 돌아가기
            </button>
          )}

          {state.clubs.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-block"
              style={{ marginTop: 8 }}
              onClick={() => {
                if (window.confirm('데모를 초기화할까요?')) {
                  resetDemo()
                  navigate('/')
                }
              }}
            >
              데모 초기화
            </button>
          )}

          <PrivacyNote />
        </div>
      </div>
    </div>
  )
}
