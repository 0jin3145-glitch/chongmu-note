/**
 * 푸시 스캐폴드
 * - 로컬: Notification API (즉시 사용)
 * - FCM: VITE_FIREBASE_* 설정 시 등록 준비
 */

const FCM_CONFIGURED = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID,
)

export function fcmConfigured() {
  return FCM_CONFIGURED
}

export async function enableLocalPush(): Promise<boolean> {
  if (typeof Notification === 'undefined') {
    window.alert('이 브라우저는 알림을 지원하지 않습니다.')
    return false
  }
  const perm = await Notification.requestPermission()
  return perm === 'granted'
}

export function localPush(title: string, body: string, tag?: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false
  try {
    new Notification(title, { body, tag })
    return true
  } catch {
    return false
  }
}

/** FCM 토큰 발급 자리 — 키 없으면 null */
export async function registerFcmToken(): Promise<string | null> {
  if (!FCM_CONFIGURED) return null
  // Firebase SDK 연동 시 여기에 getToken() 연결
  console.info('[총무야] FCM 키가 있습니다. firebase 패키지 연동 후 토큰을 발급하세요.')
  return null
}

export async function enablePushStack(): Promise<{ local: boolean; fcm: boolean }> {
  const local = await enableLocalPush()
  const token = local ? await registerFcmToken() : null
  return { local, fcm: Boolean(token) }
}
