import type { ShareThemeId } from '../types'

/** 공유 카드·미리보기용 풍경 실루엣 */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  themeId: ShareThemeId,
  W: number,
  H: number,
) {
  switch (themeId) {
    case 'forest':
      drawMountains(ctx, W, H)
      break
    case 'blush':
      drawFlowers(ctx, W, H)
      break
    case 'midnight':
      drawMoonStars(ctx, W, H)
      break
    case 'sky':
      drawClouds(ctx, W, H)
      break
    case 'gold':
      drawFields(ctx, W, H)
      break
  }
}

function drawMountains(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = 'rgba(20, 60, 45, 0.35)'
  ctx.beginPath()
  ctx.moveTo(0, H * 0.72)
  ctx.lineTo(W * 0.22, H * 0.48)
  ctx.lineTo(W * 0.38, H * 0.62)
  ctx.lineTo(W * 0.55, H * 0.4)
  ctx.lineTo(W * 0.72, H * 0.58)
  ctx.lineTo(W, H * 0.45)
  ctx.lineTo(W, H)
  ctx.lineTo(0, H)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = 'rgba(30, 80, 55, 0.45)'
  ctx.beginPath()
  ctx.moveTo(0, H * 0.82)
  ctx.lineTo(W * 0.3, H * 0.58)
  ctx.lineTo(W * 0.5, H * 0.72)
  ctx.lineTo(W * 0.78, H * 0.52)
  ctx.lineTo(W, H * 0.68)
  ctx.lineTo(W, H)
  ctx.lineTo(0, H)
  ctx.closePath()
  ctx.fill()

  // sun
  const sun = ctx.createRadialGradient(W * 0.78, H * 0.22, 10, W * 0.78, H * 0.22, 90)
  sun.addColorStop(0, 'rgba(255, 230, 150, 0.85)')
  sun.addColorStop(1, 'rgba(255, 230, 150, 0)')
  ctx.fillStyle = sun
  ctx.beginPath()
  ctx.arc(W * 0.78, H * 0.22, 90, 0, Math.PI * 2)
  ctx.fill()
}

function drawFlowers(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const petals = [
    [0.12, 0.78, 28, '#ffb7c8'],
    [0.28, 0.88, 22, '#ff9eb8'],
    [0.45, 0.8, 32, '#ffc5d4'],
    [0.62, 0.9, 24, '#f090a8'],
    [0.82, 0.76, 30, '#ffb0c4'],
    [0.18, 0.55, 18, 'rgba(255,200,220,0.7)'],
    [0.88, 0.5, 20, 'rgba(255,180,200,0.65)'],
  ] as const
  for (const [x, y, r, color] of petals) {
    flower(ctx, W * x, H * y, r, color)
  }
}

function flower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  ctx.fillStyle = color
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    ctx.beginPath()
    ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.45, r * 0.28, a, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = 'rgba(255, 220, 100, 0.9)'
  ctx.beginPath()
  ctx.arc(x, y, r * 0.28, 0, Math.PI * 2)
  ctx.fill()
}

function drawMoonStars(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = 'rgba(255, 245, 210, 0.92)'
  ctx.beginPath()
  ctx.arc(W * 0.78, H * 0.2, 70, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#1a2240'
  ctx.beginPath()
  ctx.arc(W * 0.84, H * 0.16, 58, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  const stars = [
    [0.1, 0.12, 3],
    [0.22, 0.28, 2],
    [0.35, 0.15, 2.5],
    [0.48, 0.32, 2],
    [0.58, 0.1, 3],
    [0.15, 0.42, 2],
    [0.92, 0.38, 2.5],
    [0.05, 0.55, 2],
  ] as const
  for (const [x, y, r] of stars) {
    ctx.beginPath()
    ctx.arc(W * x, H * y, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawClouds(ctx: CanvasRenderingContext2D, W: number, H: number) {
  cloud(ctx, W * 0.2, H * 0.22, 90)
  cloud(ctx, W * 0.7, H * 0.18, 110)
  cloud(ctx, W * 0.45, H * 0.35, 70)
  cloud(ctx, W * 0.85, H * 0.42, 60)
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.beginPath()
  ctx.arc(x, y, s * 0.45, 0, Math.PI * 2)
  ctx.arc(x + s * 0.4, y - s * 0.1, s * 0.38, 0, Math.PI * 2)
  ctx.arc(x + s * 0.75, y + s * 0.05, s * 0.32, 0, Math.PI * 2)
  ctx.arc(x + s * 0.35, y + s * 0.2, s * 0.4, 0, Math.PI * 2)
  ctx.fill()
}

function drawFields(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = 'rgba(180, 130, 40, 0.35)'
  for (let i = 0; i < 8; i++) {
    const y = H * 0.55 + i * 40
    ctx.beginPath()
    ctx.moveTo(0, y)
    for (let x = 0; x <= W; x += 40) {
      ctx.quadraticCurveTo(x + 20, y + (i % 2 === 0 ? 12 : -10), x + 40, y)
    }
    ctx.lineTo(W, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()
  }
  // wheat tips
  ctx.strokeStyle = 'rgba(255, 220, 120, 0.45)'
  ctx.lineWidth = 3
  for (let i = 0; i < 18; i++) {
    const x = 40 + i * 58
    ctx.beginPath()
    ctx.moveTo(x, H * 0.7)
    ctx.quadraticCurveTo(x + 8, H * 0.55, x - 4, H * 0.42)
    ctx.stroke()
  }
}
