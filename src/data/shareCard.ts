import type { Club, ShareCardKind, ShareThemeId } from '../types'
import {
  balance,
  duesIncome,
  expenseTotal,
  otherIncomeTotal,
  paidCount,
  unpaidMembers,
  unpaidPersonCount,
  unpaidRemindGroups,
  unpaidTotalAll,
  won,
} from './finance'
import { drawScene } from './sceneDraw'
import { themeById } from './themes'

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
) {
  const chars = [...text]
  let line = ''
  let yy = y
  for (const ch of chars) {
    const test = line + ch
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy)
      line = ch
      yy += lineH
    } else {
      line = test
    }
  }
  if (line) ctx.fillText(line, x, yy)
  return yy
}

const KIND_LABEL: Record<ShareCardKind, string> = {
  settlement: '이번 달 결산',
  status: '회비 현황',
  remind: '미납 안내',
}

const WATERMARK = '이 화면은 총무야앱에서 작성되었습니다.'

export async function renderSharePng(
  club: Club,
  chargeId: string,
  kind: ShareCardKind = 'settlement',
  themeId?: ShareThemeId,
): Promise<Blob> {
  const charge = club.charges.find((c) => c.id === chargeId)
  if (!charge) throw new Error('no charge')

  const theme = themeById(themeId ?? club.shareThemeId)
  const c = theme.canvas

  const W = 1080
  const H = 1440
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')

  const g = ctx.createLinearGradient(0, 0, W, H)
  g.addColorStop(0, c.stops[0])
  g.addColorStop(0.55, c.stops[1])
  g.addColorStop(1, c.stops[2])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  drawScene(ctx, theme.id, W, H)

  const glow = ctx.createRadialGradient(820, 220, 40, 820, 220, 420)
  glow.addColorStop(0, c.glow)
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = c.card
  roundRect(ctx, 72, 100, W - 144, H - 220, 48)
  ctx.fill()

  ctx.fillStyle = c.brand
  ctx.font = '700 42px "Figtree", "Noto Sans KR", sans-serif'
  ctx.fillText('총무야', 120, 190)

  ctx.fillStyle = c.accent
  ctx.font = '700 28px "Noto Sans KR", sans-serif'
  ctx.fillText(KIND_LABEL[kind], 120, 240)

  ctx.fillStyle = c.ink
  ctx.font = '700 64px "Figtree", "Noto Sans KR", sans-serif'
  let y = wrapText(ctx, club.name, 120, 340, W - 240, 72) + 50

  ctx.fillStyle = c.soft
  ctx.font = '500 34px "Noto Sans KR", sans-serif'
  if (club.scheduleLabel) {
    ctx.fillText(`일정  ${club.scheduleLabel}`, 120, y)
    y += 52
  }
  if (club.bankAccount) {
    ctx.fillText(`통장  ${club.bankName || '모임통장'} ${club.bankAccount}`, 120, y)
    y += 52
    if (club.accountHolder) {
      ctx.fillText(`예금주  ${club.accountHolder}`, 120, y)
      y += 52
    }
  }

  y += 16
  ctx.strokeStyle = c.line
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(120, y)
  ctx.lineTo(W - 120, y)
  ctx.stroke()
  y += 64

  ctx.fillStyle = c.ink
  ctx.font = '700 48px "Noto Sans KR", sans-serif'
  ctx.fillText(charge.title, 120, y)
  y += 80

  let rows: [string, string][] = []
  if (kind === 'settlement') {
    rows = [
      ['시작 잔고', won(club.openingBalance)],
      ['회비 수입', won(duesIncome(club, chargeId))],
      ['기타 수입', won(otherIncomeTotal(club, chargeId))],
      ['지출', won(expenseTotal(club, chargeId))],
      ['현 잔액', won(balance(club, chargeId))],
      [
        '납부 / 미납',
        `${paidCount(club, chargeId)}명 / ${unpaidMembers(club, chargeId).length}명`,
      ],
    ]
  } else if (kind === 'status') {
    rows = [
      ['회비', won(charge.amount)],
      ['기한', charge.dueDate],
      ['납부 완료', `${paidCount(club, chargeId)}명`],
      ['미납', `${unpaidPersonCount(club)}명`],
      ['미납총액', won(unpaidTotalAll(club))],
    ]
  } else {
    const groups = unpaidRemindGroups(club)
    rows = [
      ['미납총액', won(unpaidTotalAll(club))],
      ['미납 인원', `${groups.length}명`],
      [
        '미납 회원',
        groups.length ? groups.map((g) => g.memberName).slice(0, 6).join(', ') : '없음',
      ],
    ]
  }

  for (const [k, v] of rows) {
    ctx.fillStyle = c.soft
    ctx.font = '500 34px "Noto Sans KR", sans-serif'
    ctx.fillText(k, 120, y)
    ctx.fillStyle = c.ink
    ctx.font = '700 40px "Noto Sans KR", sans-serif'
    const tw = ctx.measureText(v).width
    if (tw > W - 360) {
      wrapText(ctx, v, 120, y + 48, W - 240, 44)
      y += 120
    } else {
      ctx.fillText(v, W - 120 - tw, y)
      y += 80
    }
  }

  y = Math.max(y + 20, H - 280)
  ctx.fillStyle = c.brand
  ctx.font = '600 28px "Noto Sans KR", sans-serif'
  ctx.fillText('투명한 장부 · 총무야', 120, y)

  // watermark footer outside card
  ctx.fillStyle = 'rgba(255,255,255,0.72)'
  ctx.font = '500 22px "Noto Sans KR", sans-serif'
  const wm = WATERMARK
  const wmW = ctx.measureText(wm).width
  ctx.fillText(wm, (W - wmW) / 2, H - 48)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('blob'))),
      'image/png',
      0.95,
    )
  })
}

/** @deprecated use renderSharePng */
export async function renderSettlementPng(club: Club, chargeId: string) {
  return renderSharePng(club, chargeId, 'settlement')
}

export async function shareSettlementImage(
  club: Club,
  chargeId: string,
  kind: ShareCardKind = 'settlement',
  themeId?: ShareThemeId,
) {
  const blob = await renderSharePng(club, chargeId, kind, themeId)
  const label = KIND_LABEL[kind]
  const file = new File([blob], `${club.name}-${label}.png`, { type: 'image/png' })

  try {
    const { kakaoConfigured, shareKakaoFeed } = await import('./kakaoShare')
    if (kakaoConfigured()) {
      const link = `${window.location.origin}/?club=${encodeURIComponent(club.id)}`
      const sent = await shareKakaoFeed({
        title: `${club.name} · ${label}`,
        description: '총무야 결산·현황 카드',
        link,
      })
      if (sent) return 'kakao' as const
    }
  } catch {
    /* fall through */
  }

  const nav = navigator as Navigator & {
    share?: (data: ShareData & { files?: File[] }) => Promise<void>
    canShare?: (data: { files?: File[] }) => boolean
  }
  if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
    await nav.share({
      files: [file],
      title: `${club.name} ${label}`,
      text: '총무야 공유 카드',
    })
    return 'shared' as const
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  URL.revokeObjectURL(url)
  return 'downloaded' as const
}
