import type { ShareCardKind } from '../types'

declare global {
  interface Window {
    Kakao?: {
      isInitialized: () => boolean
      init: (key: string) => void
      Share: {
        sendDefault: (settings: Record<string, unknown>) => void
      }
    }
  }
}

const KAKAO_JS_KEY = import.meta.env.VITE_KAKAO_JS_KEY as string | undefined

let scriptPromise: Promise<boolean> | null = null

function loadKakaoScript(): Promise<boolean> {
  if (!KAKAO_JS_KEY) return Promise.resolve(false)
  if (window.Kakao?.isInitialized()) return Promise.resolve(true)
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[data-kakao-sdk]')
    if (existing) {
      existing.addEventListener('load', () => {
        try {
          if (window.Kakao && !window.Kakao.isInitialized()) window.Kakao.init(KAKAO_JS_KEY!)
          resolve(Boolean(window.Kakao?.isInitialized()))
        } catch {
          resolve(false)
        }
      })
      return
    }
    const s = document.createElement('script')
    s.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js'
    s.async = true
    s.dataset.kakaoSdk = '1'
    s.onload = () => {
      try {
        window.Kakao?.init(KAKAO_JS_KEY!)
        resolve(Boolean(window.Kakao?.isInitialized()))
      } catch {
        resolve(false)
      }
    }
    s.onerror = () => resolve(false)
    document.head.appendChild(s)
  })
  return scriptPromise
}

/** 카카오 공유 가능 여부 (키 있을 때) */
export async function kakaoReady() {
  return loadKakaoScript()
}

/** 카카오톡 피드 공유 — 키 없으면 false */
export async function shareKakaoFeed(opts: {
  title: string
  description: string
  link: string
  imageUrl?: string
  kind?: ShareCardKind
}): Promise<boolean> {
  const ok = await loadKakaoScript()
  if (!ok || !window.Kakao) return false
  try {
    window.Kakao.Share.sendDefault({
      objectType: 'feed',
      content: {
        title: opts.title,
        description: opts.description,
        imageUrl: opts.imageUrl || `${window.location.origin}/app-icon.png`,
        link: {
          mobileWebUrl: opts.link,
          webUrl: opts.link,
        },
      },
      buttons: [
        {
          title: '총무야에서 보기',
          link: {
            mobileWebUrl: opts.link,
            webUrl: opts.link,
          },
        },
      ],
    })
    return true
  } catch {
    return false
  }
}

export function kakaoConfigured() {
  return Boolean(KAKAO_JS_KEY)
}
