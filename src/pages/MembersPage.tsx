import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { activeMembers } from '../data/finance'
import { useStore } from '../data/store'

export function MembersPage() {
  const { club: clubRaw, isTreasurer, addMember, withdrawMember } = useStore()
  const club = clubRaw!
  const members = activeMembers(club)
  const withdrawn = club.members.filter((m) => m.withdrawn)
  const [name, setName] = useState('')
  const [showAdd, setShowAdd] = useState(false)

  function onAdd(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    addMember(name)
    setName('')
    setShowAdd(false)
  }

  function onWithdraw(memberId: string, memberName: string) {
    if (
      !window.confirm(
        `${memberName} 님을 탈퇴회원으로 처리할까요?\n목록에서 사라지고, 앞으로 회비·출석에 포함되지 않습니다.`,
      )
    ) {
      return
    }
    withdrawMember(memberId)
  }

  return (
    <div className="page">
      <p className="eyebrow">회원</p>
      <div className="row-between" style={{ alignItems: 'flex-start', gap: 8 }}>
        <h1 className="brand" style={{ fontSize: '1.6rem', margin: 0 }}>
          회원관리
        </h1>
        <Link to="/" className="btn btn-ghost" style={{ minHeight: 40 }}>
          홈
        </Link>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="row-between" style={{ alignItems: 'center' }}>
          <strong>현재 회원 {members.length}명</strong>
          {isTreasurer && (
            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: 40, padding: '0 14px' }}
              onClick={() => {
                setShowAdd(true)
                window.setTimeout(() => document.getElementById('member-add-name')?.focus(), 50)
              }}
            >
              회원 추가
            </button>
          )}
        </div>

        <ul
          className={`member-list-home ${
            members.length >= 6 ? 'member-list-home--grid' : 'member-list-home--row'
          }`}
          style={{ marginTop: 10 }}
        >
          {members.map((m) => (
            <li key={m.id} className="member-chip">
              <span className="member-chip-name">{m.name}</span>
              <span className="member-chip-role">{m.role === 'treasurer' ? '총무' : '회원'}</span>
            </li>
          ))}
        </ul>

        {isTreasurer && showAdd && (
          <form className="stack" style={{ marginTop: 12 }} onSubmit={onAdd}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="member-add-name">이름</label>
              <input
                id="member-add-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="회원 이름"
              />
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setShowAdd(false)
                  setName('')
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

        {isTreasurer && members.some((m) => m.role !== 'treasurer') && (
          <ul className="member-manage-list">
            {members
              .filter((m) => m.role !== 'treasurer')
              .map((m) => (
                <li key={m.id} className="row-between member-manage-row">
                  <span>
                    {m.name}
                    <span className="muted" style={{ marginLeft: 6, fontSize: '0.82rem' }}>
                      회원
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ minHeight: 36, padding: '0 10px', fontSize: '0.82rem' }}
                    onClick={() => onWithdraw(m.id, m.name)}
                  >
                    탈퇴 처리
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>

      {withdrawn.length > 0 && isTreasurer && (
        <div className="card" style={{ marginTop: 12 }}>
          <strong>탈퇴 회원 {withdrawn.length}명</strong>
          <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.84rem' }}>
            장부 기록은 유지되며, 목록·회비·출석에는 나오지 않습니다.
          </p>
          <ul className="member-manage-list" style={{ marginTop: 10 }}>
            {withdrawn.map((m) => (
              <li key={m.id} className="member-manage-row muted">
                {m.name}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="muted" style={{ marginTop: 14, fontSize: '0.82rem', lineHeight: 1.5 }}>
        회원 탈퇴는 이 화면에서만 처리합니다. 홈의 회원 칩은 보기 전용입니다.
      </p>
      <p style={{ marginTop: 10, fontSize: '0.82rem' }}>
        <a href="/privacy.html" target="_blank" rel="noopener noreferrer">
          개인정보 처리방침
        </a>
      </p>
    </div>
  )
}
