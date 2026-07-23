/**
 * AdMob / 리워드 광고 스캐폴드
 * VITE_ADMOB_REWARD_ID 가 있으면 실연동 자리, 없으면 데모 모달 유지
 */

export function admobConfigured() {
  return Boolean(import.meta.env.VITE_ADMOB_REWARD_ID)
}

export async function showRewardedAd(): Promise<'rewarded' | 'skipped' | 'unavailable'> {
  const unit = import.meta.env.VITE_ADMOB_REWARD_ID as string | undefined
  if (!unit) return 'unavailable'
  // Capacitor/AdMob 플러그인 연동 자리
  console.info('[총무야] AdMob 유닛:', unit)
  return 'unavailable'
}
