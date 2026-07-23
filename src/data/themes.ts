import type { ShareThemeId } from '../types'

export interface ShareTheme {
  id: ShareThemeId
  label: string
  hint: string
  cssClass: string
  canvas: {
    stops: [string, string, string]
    glow: string
    card: string
    brand: string
    accent: string
    ink: string
    soft: string
    line: string
  }
}

export const SHARE_THEMES: ShareTheme[] = [
  {
    id: 'forest',
    label: '산자락',
    hint: '초록 산 능선',
    cssClass: 'theme-forest',
    canvas: {
      stops: ['#7eb8a2', '#2f6b52', '#1a3d30'],
      glow: 'rgba(255, 236, 170, 0.35)',
      card: 'rgba(255,252,248,0.94)',
      brand: '#1f4d3a',
      accent: '#c4782b',
      ink: '#14261c',
      soft: '#3d5c48',
      line: '#c5d9cc',
    },
  },
  {
    id: 'blush',
    label: '꽃길',
    hint: '분홍 꽃밭',
    cssClass: 'theme-blush',
    canvas: {
      stops: ['#f7c4d4', '#e889a8', '#c45f7e'],
      glow: 'rgba(255, 255, 255, 0.4)',
      card: 'rgba(255,250,252,0.95)',
      brand: '#8b3d58',
      accent: '#e07a94',
      ink: '#3a1a28',
      soft: '#7a4a5c',
      line: '#f0d0da',
    },
  },
  {
    id: 'midnight',
    label: '달밤',
    hint: '달과 별',
    cssClass: 'theme-midnight',
    canvas: {
      stops: ['#2a3558', '#1a2240', '#0d1224'],
      glow: 'rgba(200, 220, 255, 0.35)',
      card: 'rgba(248,250,255,0.95)',
      brand: '#2c3d6e',
      accent: '#8aa4e0',
      ink: '#161c30',
      soft: '#4e5a7a',
      line: '#d0d8ec',
    },
  },
  {
    id: 'sky',
    label: '구름하늘',
    hint: '파란 하늘',
    cssClass: 'theme-sky',
    canvas: {
      stops: ['#9fd4f0', '#5ba8d4', '#2e7aad'],
      glow: 'rgba(255, 255, 255, 0.45)',
      card: 'rgba(250,253,255,0.95)',
      brand: '#1f5f7a',
      accent: '#3aa8c9',
      ink: '#123040',
      soft: '#3d6578',
      line: '#c8e0ec',
    },
  },
  {
    id: 'gold',
    label: '황금들',
    hint: '가을 들판',
    cssClass: 'theme-gold',
    canvas: {
      stops: ['#f0d78a', '#d4a84a', '#8a6a28'],
      glow: 'rgba(255, 240, 180, 0.4)',
      card: 'rgba(255,252,245,0.95)',
      brand: '#6a5020',
      accent: '#c9a227',
      ink: '#2a2010',
      soft: '#6b5840',
      line: '#e8d8b0',
    },
  },
]

export function themeById(id: ShareThemeId | undefined): ShareTheme {
  return SHARE_THEMES.find((t) => t.id === id) ?? SHARE_THEMES[0]
}
