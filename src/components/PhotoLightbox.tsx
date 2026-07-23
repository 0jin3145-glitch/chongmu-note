export function PhotoLightbox({
  src,
  title,
  onClose,
}: {
  src: string
  title?: string
  onClose: () => void
}) {
  return (
    <div className="modal-backdrop" role="dialog" onClick={onClose}>
      <div className="modal-card card" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <strong>{title ?? '사진'}</strong>
          <button type="button" className="btn btn-ghost" style={{ minHeight: 40 }} onClick={onClose}>
            닫기
          </button>
        </div>
        <img src={src} alt={title ?? '첨부 사진'} className="lightbox-img" />
      </div>
    </div>
  )
}

/** 이미지 파일을 data URL로 (긴 변 maxEdge로 압축) */
export function readImageAsDataUrl(file: File, maxEdge = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('이미지만 가능'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => {
      const raw = String(reader.result)
      const img = new Image()
      img.onerror = () => reject(new Error('이미지 로드 실패'))
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height))
        const w = Math.round(img.width * scale)
        const h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(raw)
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.src = raw
    }
    reader.readAsDataURL(file)
  })
}
