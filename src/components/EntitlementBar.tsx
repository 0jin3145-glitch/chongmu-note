import { useState } from 'react'
import {
  ADS_FOR_WEEK,
  daysLeft,
  FREE_TRIAL_DAYS,
  isExpired,
  SUB_PRICE_LABEL,
} from '../data/entitlement'
import { useStore } from '../data/store'
import { RewardedAdModal } from './RewardedAdModal'

export function EntitlementBar() {
  const { state, watchExtendAd, setSubscribed, wipeExpiredData } = useStore()
  const ent = state.entitlement
  const [adOpen, setAdOpen] = useState(false)
  const [detail, setDetail] = useState(false)
  const left = daysLeft(ent)
  const expired = isExpired(ent)

  if (ent.subscribed) {
    return (
      <div className="entitle-bar ok">
        <span>구독 중 · {SUB_PRICE_LABEL} · 데이터 안전하게 유지</span>
        <button type="button" className="entitle-link" onClick={() => setSubscribed(false)}>
          구독 해제(데모)
        </button>
      </div>
    )
  }

  const warn = left <= 7

  return (
    <>
      <div className={`entitle-bar ${expired ? 'danger' : warn ? 'warn' : ''}`}>
        <div className="entitle-main">
          {expired ? (
            <span>
              이용 기간 종료 · 광고 3회 또는 구독({SUB_PRICE_LABEL}) 없으면 데이터가
              초기화됩니다
            </span>
          ) : left <= 7 ? (
            <span>
              D-{left} · 기간 임박 · 광고 {ent.adsTowardExtend}/{ADS_FOR_WEEK}회 시 1주 연장 ·
              구독 {SUB_PRICE_LABEL}
            </span>
          ) : (
            <span>
              무료 {FREE_TRIAL_DAYS}일 중 · 남은 {left}일 · 구독 {SUB_PRICE_LABEL}
            </span>
          )}
        </div>
        <button type="button" className="entitle-link" onClick={() => setDetail((v) => !v)}>
          {detail ? '닫기' : '관리'}
        </button>
      </div>

      {detail && (
        <div className="entitle-panel card">
          <p className="muted" style={{ margin: '0 0 10px', fontSize: '0.88rem' }}>
            처음 {FREE_TRIAL_DAYS}일 무료. 이후 광고 {ADS_FOR_WEEK}회 = 1주 연장. 구독은{' '}
            <strong>{SUB_PRICE_LABEL}</strong>로 부담 없이 광고 없이 유지. 미조치 시 모임 데이터
            초기화. (푸시: D-7부터 하루 1회, D-3부터 하루 2회 — 스토어 앱에서 정식 발송)
          </p>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn btn-accent" onClick={() => setAdOpen(true)}>
              광고 보고 연장 ({ent.adsTowardExtend}/{ADS_FOR_WEEK})
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setSubscribed(true)}>
              구독 {SUB_PRICE_LABEL} (데모)
            </button>
            {expired && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  if (
                    window.confirm(
                      '기간이 끝나 모임 데이터를 초기화합니다. CSV로 먼저 내보내셨나요?',
                    )
                  ) {
                    wipeExpiredData()
                    window.alert('데이터가 초기화되었습니다. 환영 화면에서 다시 시작하세요.')
                    window.location.href = '/welcome'
                  }
                }}
              >
                지금 초기화
              </button>
            )}
          </div>
        </div>
      )}

      {adOpen && (
        <RewardedAdModal
          rewardId="week_extend"
          onClose={() => setAdOpen(false)}
          onUnlocked={() => watchExtendAd()}
        />
      )}
    </>
  )
}
