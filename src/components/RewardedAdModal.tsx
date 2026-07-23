import { useEffect, useState } from 'react'
import type { RewardId } from '../types'

const LABELS: Record<RewardId, { title: string; reward: string }> = {
  settlement_card: {
    title: '결산 카드 잠금 해제',
    reward: '카톡용 결산 카드 문구를 복사할 수 있습니다.',
  },
  remind_pack: {
    title: '미납 안내 문구 팩',
    reward: '미납 회원별 카톡 안내문을 한 번에 복사할 수 있습니다.',
  },
  week_extend: {
    title: '1주 연장용 광고',
    reward: '광고 3회를 모으면 이용 기간이 7일 늘어납니다.',
  },
}

/** 데모: AdMob 키 없으면 5초 시청 시뮬레이션. */
export function RewardedAdModal({
  rewardId,
  onClose,
  onUnlocked,
}: {
  rewardId: RewardId
  onClose: () => void
  onUnlocked: () => void
}) {
  const [sec, setSec] = useState(5)
  const [done, setDone] = useState(false)
  const meta = LABELS[rewardId]

  useEffect(() => {
    let cancelled = false
    void import('../data/admob').then(async ({ admobConfigured, showRewardedAd }) => {
      if (!admobConfigured()) return
      const r = await showRewardedAd()
      if (cancelled) return
      if (r === 'rewarded') {
        setDone(true)
        onUnlocked()
      }
    })
    return () => {
      cancelled = true
    }
  }, [onUnlocked])

  useEffect(() => {
    if (done) return
    if (sec <= 0) {
      setDone(true)
      return
    }
    const t = window.setTimeout(() => setSec((s) => s - 1), 1000)
    return () => window.clearTimeout(t)
  }, [sec, done])

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="card modal-card">
        <p className="eyebrow">보상형 광고 · 선택 시청</p>
        <h2 style={{ margin: '6px 0 8px', fontFamily: 'var(--font-display)' }}>
          {meta.title}
        </h2>
        <p className="muted">{meta.reward}</p>

        <div className="ad-stage">
          {done ? (
            <p style={{ margin: 0, fontWeight: 700 }}>시청 완료</p>
          ) : (
            <>
              <p style={{ margin: 0 }}>데모 광고 재생 중…</p>
              <p className="ad-count">{sec}</p>
              <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                (실서비스: AdMob 보상형 동영상)
              </p>
            </>
          )}
        </div>

        {done ? (
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => {
              onUnlocked()
              onClose()
            }}
          >
            보상 받기
          </button>
        ) : (
          <button type="button" className="btn btn-ghost btn-block" onClick={onClose}>
            닫기 (보상 없음)
          </button>
        )}
      </div>
    </div>
  )
}
