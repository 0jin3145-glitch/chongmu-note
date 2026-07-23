import type { Entitlement } from '../types'

export const FREE_TRIAL_DAYS = 20
export const ADS_FOR_WEEK = 3
export const EXTEND_DAYS = 7
/** 월 구독 가격(원) */
export const SUB_PRICE_WON = 999
export const SUB_PRICE_LABEL = `월 ${SUB_PRICE_WON.toLocaleString('ko-KR')}원`
/** 회차당 무료 사진 */
export const FREE_PHOTOS_PER_CHARGE = 3
/** 사진 무제한 연 구독 */
export const PHOTO_YEAR_PRICE_WON = 2990
export const PHOTO_YEAR_PRICE_LABEL = `연 ${PHOTO_YEAR_PRICE_WON.toLocaleString('ko-KR')}원`

export function addDays(iso: string, days: number) {
  const d = new Date(iso)
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

export function freshEntitlement(now = new Date()): Entitlement {
  const start = now.toISOString()
  return {
    trialStartedAt: start,
    expiresAt: addDays(start, FREE_TRIAL_DAYS),
    adsTowardExtend: 0,
    subscribed: false,
    photoAdCredits: 0,
    photosUnlimitedUntil: null,
  }
}

export function normalizeEntitlement(raw?: Partial<Entitlement> | null): Entitlement {
  if (!raw?.expiresAt || !raw?.trialStartedAt) return freshEntitlement()
  return {
    trialStartedAt: raw.trialStartedAt,
    expiresAt: raw.expiresAt,
    adsTowardExtend: Math.min(ADS_FOR_WEEK, Math.max(0, raw.adsTowardExtend ?? 0)),
    subscribed: Boolean(raw.subscribed),
    photoAdCredits: Math.max(0, raw.photoAdCredits ?? 0),
    photosUnlimitedUntil: raw.photosUnlimitedUntil ?? null,
  }
}

export function photosUnlimited(ent: Entitlement, now = new Date()) {
  if (!ent.photosUnlimitedUntil) return false
  return new Date(ent.photosUnlimitedUntil).getTime() > now.getTime()
}

export function afterPhotoAd(ent: Entitlement): Entitlement {
  return { ...ent, photoAdCredits: ent.photoAdCredits + 1 }
}

export function consumePhotoCredit(ent: Entitlement): Entitlement {
  return { ...ent, photoAdCredits: Math.max(0, ent.photoAdCredits - 1) }
}

export function withPhotoYear(ent: Entitlement, now = new Date()): Entitlement {
  const base =
    ent.photosUnlimitedUntil && new Date(ent.photosUnlimitedUntil).getTime() > now.getTime()
      ? ent.photosUnlimitedUntil
      : now.toISOString()
  return { ...ent, photosUnlimitedUntil: addDays(base, 365) }
}

/** 남은 일수 (구독이면 Infinity) */
export function daysLeft(ent: Entitlement, now = new Date()) {
  if (ent.subscribed) return Number.POSITIVE_INFINITY
  const ms = new Date(ent.expiresAt).getTime() - now.getTime()
  return Math.ceil(ms / 86400000)
}

export function isExpired(ent: Entitlement, now = new Date()) {
  if (ent.subscribed) return false
  return new Date(ent.expiresAt).getTime() <= now.getTime()
}

/** 광고 1회 시청 → 3회면 7일 연장 */
export function afterWatchExtendAd(ent: Entitlement): Entitlement {
  const next = ent.adsTowardExtend + 1
  if (next >= ADS_FOR_WEEK) {
    const base =
      new Date(ent.expiresAt).getTime() > Date.now()
        ? ent.expiresAt
        : new Date().toISOString()
    return {
      ...ent,
      adsTowardExtend: 0,
      expiresAt: addDays(base, EXTEND_DAYS),
    }
  }
  return { ...ent, adsTowardExtend: next }
}

export function withSubscription(ent: Entitlement, on: boolean): Entitlement {
  return { ...ent, subscribed: on }
}

/**
 * 앱 푸시 대체(로컬): D-7~D-4 하루 1회, D-3~D-1 하루 2회.
 * 앱을 열었을 때 스케줄에 맞으면 Notification 시도.
 */
export function maybeExpiryLocalPush(ent: Entitlement) {
  if (ent.subscribed || typeof Notification === 'undefined') return
  if (Notification.permission !== 'granted') return

  const left = daysLeft(ent)
  if (left > 7 || left < 0) return

  const hour = new Date().getHours()
  const dayKey = new Date().toISOString().slice(0, 10)
  let slot = 'once'
  if (left <= 3) {
    slot = hour < 14 ? 'am' : 'pm'
  }
  const key = `chongmuya-exp-${dayKey}-${left}-${slot}`
  if (localStorage.getItem(key)) return

  const body =
    left <= 0
      ? `이용 기간이 끝났습니다. 광고 3회 또는 구독(${SUB_PRICE_LABEL})으로 데이터를 지켜 주세요.`
      : left <= 3
        ? `D-${left}: 곧 모임 데이터가 초기화될 수 있습니다. 광고 3회(1주 연장) 또는 구독 ${SUB_PRICE_LABEL}을 확인해 주세요.`
        : `D-${left}: 무료/연장 기간이 ${left}일 남았습니다. 구독은 ${SUB_PRICE_LABEL}입니다.`

  try {
    new Notification('총무야 · 이용 안내', { body, tag: key })
    localStorage.setItem(key, '1')
  } catch {
    /* ignore */
  }
}
