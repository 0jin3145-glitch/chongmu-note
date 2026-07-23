import { useRef, useState } from 'react'
import {
  FREE_PHOTOS_PER_CHARGE,
  PHOTO_YEAR_PRICE_LABEL,
  photosUnlimited,
} from '../data/entitlement'
import { useStore } from '../data/store'
import { PhotoLightbox, readImageAsDataUrl } from './PhotoLightbox'

export function ChargePhotos({ chargeId, chargeTitle }: { chargeId: string; chargeTitle: string }) {
  const {
    club,
    state,
    isTreasurer,
    addAlbumPhoto,
    removeAlbumPhoto,
    watchPhotoAd,
    buyPhotoYear,
  } = useStore()
  const photos = (club?.albumPhotos ?? []).filter((p) => p.chargeId === chargeId)
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const [lightbox, setLightbox] = useState<string | null>(null)
  const [paywall, setPaywall] = useState(false)
  const [pending, setPending] = useState<string | null>(null)
  const [adSec, setAdSec] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)

  const unlimited = photosUnlimited(state.entitlement)
  const credits = state.entitlement.photoAdCredits

  function tryAdd(dataUrl: string) {
    const r = addAlbumPhoto(chargeId, dataUrl)
    if (r.ok) {
      setPending(null)
      setPaywall(false)
      return true
    }
    setPending(dataUrl)
    setPaywall(true)
    return false
  }

  async function onPick(file: File | undefined, input: HTMLInputElement | null) {
    if (!file || busy) return
    setBusy(true)
    try {
      const dataUrl = await readImageAsDataUrl(file)
      tryAdd(dataUrl)
    } catch {
      window.alert('이미지를 읽을 수 없습니다.')
    } finally {
      setBusy(false)
      if (input) input.value = ''
    }
  }

  function openPicker(kind: 'camera' | 'gallery') {
    if (!unlimited && photos.length >= FREE_PHOTOS_PER_CHARGE && credits <= 0) {
      setPending(null)
      setPaywall(true)
      return
    }
    if (kind === 'camera') cameraRef.current?.click()
    else galleryRef.current?.click()
  }

  function startAd() {
    setAdSec(5)
    let left = 5
    const tick = window.setInterval(() => {
      left -= 1
      if (left <= 0) {
        window.clearInterval(tick)
        watchPhotoAd()
        setAdSec(0)
        return
      }
      setAdSec(left)
    }, 1000)
  }

  function afterAdDone() {
    setAdSec(null)
    if (pending) tryAdd(pending)
    else setPaywall(false)
  }

  function onBuyYear() {
    buyPhotoYear()
    if (pending) tryAdd(pending)
    else setPaywall(false)
  }

  return (
    <div className="charge-photos" style={{ marginTop: 14 }}>
      <div className="row-between" style={{ alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <strong>모임 사진</strong>
        <span className="row" style={{ gap: 4 }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 36, padding: '0 10px' }}
            disabled={busy}
            onClick={() => openPicker('camera')}
          >
            촬영
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 36, padding: '0 10px' }}
            disabled={busy}
            onClick={() => openPicker('gallery')}
          >
            가져오기
          </button>
        </span>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => void onPick(e.target.files?.[0], cameraRef.current)}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => void onPick(e.target.files?.[0], galleryRef.current)}
      />

      {photos.length === 0 ? (
        <p className="muted" style={{ margin: '8px 0 0', fontSize: '0.88rem' }}>
          아직 올린 사진이 없습니다.
        </p>
      ) : (
        <div className="album-grid">
          {photos.map((p) => (
            <div key={p.id} className="album-cell">
              <button
                type="button"
                className="album-thumb"
                onClick={() => setLightbox(p.dataUrl)}
                aria-label="사진 크게 보기"
              >
                <img src={p.dataUrl} alt="" />
              </button>
              {isTreasurer && (
                <button
                  type="button"
                  className="album-del"
                  aria-label="삭제"
                  onClick={() => {
                    if (window.confirm('이 사진을 삭제할까요?')) removeAlbumPhoto(p.id)
                  }}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {lightbox && (
        <PhotoLightbox
          src={lightbox}
          title={`${chargeTitle} 사진`}
          onClose={() => setLightbox(null)}
        />
      )}

      {paywall && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (adSec === null) {
              setPaywall(false)
              setPending(null)
            }
          }}
        >
          <div className="card modal-card" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">사진 추가</p>
            <h2 style={{ margin: '6px 0 8px', fontFamily: 'var(--font-display)' }}>
              사진을 더 올리려면
            </h2>
            <p className="muted" style={{ margin: '0 0 12px' }}>
              광고를 보면 1장 추가 · 또는 {PHOTO_YEAR_PRICE_LABEL}으로 무제한
            </p>

            {adSec !== null ? (
              <div className="ad-stage">
                {adSec === 0 ? (
                  <p style={{ margin: 0, fontWeight: 700 }}>시청 완료</p>
                ) : (
                  <>
                    <p style={{ margin: 0 }}>데모 광고 재생 중…</p>
                    <p className="ad-count">{adSec}</p>
                  </>
                )}
              </div>
            ) : null}

            {adSec === 0 ? (
              <button type="button" className="btn btn-primary btn-block" onClick={afterAdDone}>
                1장 추가 받기
              </button>
            ) : adSec === null ? (
              <div className="stack" style={{ gap: 8 }}>
                <button type="button" className="btn btn-primary btn-block" onClick={startAd}>
                  광고 보고 1장 추가
                </button>
                <button type="button" className="btn btn-accent btn-block" onClick={onBuyYear}>
                  {PHOTO_YEAR_PRICE_LABEL} · 사진 무제한
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-block"
                  onClick={() => {
                    setPaywall(false)
                    setPending(null)
                  }}
                >
                  닫기
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-ghost btn-block"
                onClick={() => setAdSec(null)}
              >
                닫기 (보상 없음)
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
