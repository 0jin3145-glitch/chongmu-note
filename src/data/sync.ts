/**
 * 서버 동기화 스캐폴드
 * VITE_SYNC_URL 이 있으면 POST/GET 으로 상태 동기화 자리
 */

import type { AppState } from '../types'

const SYNC_URL = import.meta.env.VITE_SYNC_URL as string | undefined

export function syncConfigured() {
  return Boolean(SYNC_URL)
}

export async function pushStateToServer(state: AppState): Promise<boolean> {
  if (!SYNC_URL) return false
  try {
    const res = await fetch(`${SYNC_URL}/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    })
    return res.ok
  } catch {
    return false
  }
}

export async function pullStateFromServer(): Promise<AppState | null> {
  if (!SYNC_URL) return null
  try {
    const res = await fetch(`${SYNC_URL}/state`)
    if (!res.ok) return null
    return (await res.json()) as AppState
  } catch {
    return null
  }
}
