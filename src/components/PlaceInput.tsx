import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { formatPlaceChoice, searchPlaces, type PlaceSuggestion } from '../data/placeSearch'

type DaumAddress = {
  roadAddress?: string
  jibunAddress?: string
  buildingName?: string
  address?: string
}

declare global {
  interface Window {
    daum?: {
      Postcode: new (opts: {
        oncomplete: (data: DaumAddress) => void
        width?: string | number
        height?: string | number
      }) => { open: () => void }
    }
  }
}

let daumScriptPromise: Promise<void> | null = null

function loadDaumPostcode(): Promise<void> {
  if (window.daum?.Postcode) return Promise.resolve()
  if (daumScriptPromise) return daumScriptPromise
  daumScriptPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      daumScriptPromise = null
      reject(new Error('주소 찾기 스크립트 로드 실패'))
    }
    document.head.appendChild(s)
  })
  return daumScriptPromise
}

type Props = {
  id?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export function PlaceInput({ id, value, onChange, placeholder }: Props) {
  const autoId = useId()
  const inputId = id ?? autoId
  const wrapRef = useRef<HTMLDivElement>(null)
  const searchSeq = useRef(0)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [composing, setComposing] = useState(false)
  const [items, setItems] = useState<PlaceSuggestion[]>([])
  const [err, setErr] = useState('')
  const [resolvedQuery, setResolvedQuery] = useState('')

  const trimmed = value.trim()
  const showEmpty =
    open &&
    !loading &&
    !composing &&
    trimmed.length >= 2 &&
    !err &&
    resolvedQuery === trimmed &&
    items.length === 0

  const runSearch = useCallback(async (q: string, seq: number) => {
    if (q.length < 2) {
      setItems([])
      setResolvedQuery('')
      setErr('두 글자 이상 입력해 주세요.')
      return
    }

    setLoading(true)
    setErr('')
    setResolvedQuery('')

    try {
      const list = await searchPlaces(q)
      if (seq !== searchSeq.current) return
      setItems(list)
      setResolvedQuery(q)
      setOpen(true)
    } catch (e: unknown) {
      if (seq !== searchSeq.current) return
      setItems([])
      setResolvedQuery(q)
      if (e instanceof Error && e.message === 'KAKAO_LOCAL_DISABLED') {
        setErr(
          '카카오 「지도/로컬」 API가 꺼져 있어요. developers.kakao.com → 총무야 앱 → 제품 설정에서 켜 주세요.',
        )
        return
      }
      if (e instanceof Error && e.message === 'KAKAO_NOT_CONFIGURED') {
        setErr('장소 검색 서버 설정이 필요합니다. (배포 시 KAKAO_REST_KEY)')
        return
      }
      setErr('검색을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')
    } finally {
      if (seq === searchSeq.current) setLoading(false)
    }
  }, [])

  function triggerSearch() {
    searchSeq.current += 1
    const seq = searchSeq.current
    void runSearch(trimmed, seq)
  }

  useEffect(() => {
    if (composing) return

    if (trimmed.length < 2) {
      searchSeq.current += 1
      setItems([])
      setLoading(false)
      setErr('')
      setResolvedQuery('')
      return
    }

    let cancelled = false
    const seq = ++searchSeq.current

    const t = window.setTimeout(() => {
      if (cancelled) return
      void runSearch(trimmed, seq)
    }, 450)

    return () => {
      cancelled = true
      window.clearTimeout(t)
    }
  }, [trimmed, composing, runSearch])

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  async function openPostcode() {
    try {
      await loadDaumPostcode()
      new window.daum!.Postcode({
        oncomplete: (data) => {
          const base = data.roadAddress || data.jibunAddress || data.address || ''
          const building = data.buildingName?.trim()
          const next = building && !base.includes(building) ? `${base} (${building})` : base
          onChange(next.trim())
          setOpen(false)
          setItems([])
          setResolvedQuery('')
        },
      }).open()
    } catch {
      window.alert('주소 찾기를 열 수 없습니다. 네트워크를 확인해 주세요.')
    }
  }

  return (
    <div className="place-input" ref={wrapRef}>
      <div className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
        <div className="field" style={{ flex: 1, marginBottom: 0 }}>
          <label htmlFor={inputId}>장소</label>
          <input
            id={inputId}
            value={value}
            autoComplete="off"
            placeholder={placeholder}
            onChange={(e) => {
              onChange(e.target.value)
              setOpen(true)
            }}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={(e) => {
              setComposing(false)
              onChange(e.currentTarget.value)
              setOpen(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                triggerSearch()
              }
            }}
            onFocus={() => {
              if (items.length) setOpen(true)
            }}
          />
        </div>
        <button
          type="button"
          className="btn btn-primary"
          style={{ minHeight: 48, flexShrink: 0, minWidth: 64 }}
          onClick={triggerSearch}
          disabled={loading}
        >
          검색
        </button>
      </div>
      {loading && (
        <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.82rem' }}>
          장소 검색 중…
        </p>
      )}
      {err && (
        <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.82rem' }}>
          {err}
        </p>
      )}
      {showEmpty && (
        <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.82rem' }}>
          검색 결과가 없습니다. 「산성동 맛집」처럼 지역+키워드로 써 보세요.
        </p>
      )}
      {open && items.length > 0 && (
        <ul className="place-suggest" role="listbox">
          {items.map((it) => (
            <li key={it.id}>
              <button
                type="button"
                className="place-suggest-item"
                onClick={() => {
                  onChange(formatPlaceChoice(it))
                  setOpen(false)
                  setItems([])
                  setResolvedQuery('')
                }}
              >
                <span className="place-suggest-name">{it.name}</span>
                {(it.address || it.category) && (
                  <span className="place-suggest-meta">
                    {[it.address, it.category].filter(Boolean).join(' · ')}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.82rem' }}>
        「○○동 맛집」·상호 입력 후 검색 → 아래에서 선택.{' '}
        <button
          type="button"
          className="info-cta"
          style={{ border: 0, background: 'transparent', cursor: 'pointer', fontSize: 'inherit' }}
          onClick={() => void openPostcode()}
        >
          도로명·지번 찾기
        </button>
      </p>
    </div>
  )
}
