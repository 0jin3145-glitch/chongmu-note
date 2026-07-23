export type PlaceSuggestion = {
  id: string
  /** 상호명 — 목록에 크게 표시 */
  name: string
  /** 도로명·지번 */
  address?: string
  /** 음식점 카테고리 등 */
  category?: string
}

type KakaoLocalDoc = {
  id?: string
  place_name?: string
  address_name?: string
  road_address_name?: string
  category_name?: string
  category_group_name?: string
}

const KAKAO_PROXY = '/api/kakao-local/v2/local/search/keyword.json'

/** 카카오 로컬 API (브라우저 → 우리 프록시 → 카카오) */
async function searchPlacesKakao(query: string): Promise<PlaceSuggestion[]> {
  const q = query.trim()
  if (q.length < 2) return []

  const url = new URL(KAKAO_PROXY, window.location.origin)
  url.searchParams.set('query', q)
  url.searchParams.set('size', '15')
  url.searchParams.set('sort', 'accuracy')

  const res = await fetch(url.toString())
  if (res.status === 503) throw new Error('KAKAO_NOT_CONFIGURED')
  if (!res.ok) {
    const errBody = (await res.json().catch(() => null)) as
      | { errorType?: string; message?: string }
      | null
    if (errBody?.errorType === 'NotAuthorizedError') {
      throw new Error('KAKAO_LOCAL_DISABLED')
    }
    throw new Error('카카오 장소 검색 실패')
  }

  const data = (await res.json()) as { documents?: KakaoLocalDoc[] }
  const seen = new Set<string>()
  const out: PlaceSuggestion[] = []

  for (const doc of data.documents ?? []) {
    const name = doc.place_name?.trim()
    if (!name) continue
    if (seen.has(name)) continue
    seen.add(name)

    const addr = doc.road_address_name || doc.address_name || undefined
    const category =
      doc.category_group_name ||
      doc.category_name?.split('>').pop()?.trim() ||
      undefined

    out.push({
      id: doc.id ?? name,
      name,
      address: addr,
      category,
    })
  }
  return out
}

type PhotonFeature = {
  properties?: {
    osm_id?: number | string
    name?: string
    street?: string
    housenumber?: string
    district?: string
    city?: string
    county?: string
    state?: string
    country?: string
  }
}

async function searchPlacesPhoton(query: string): Promise<PlaceSuggestion[]> {
  const q = query.trim()
  if (q.length < 2) return []

  const url = new URL('https://photon.komoot.io/api/')
  url.searchParams.set('q', q)
  url.searchParams.set('limit', '7')
  url.searchParams.set('lat', '37.5665')
  url.searchParams.set('lon', '126.9780')

  const res = await fetch(url.toString())
  if (!res.ok) throw new Error('장소 검색 실패')

  const data = (await res.json()) as { features?: PhotonFeature[] }
  const seen = new Set<string>()
  const out: PlaceSuggestion[] = []

  for (const f of data.features ?? []) {
    const p = f.properties ?? {}
    const name = p.name?.trim()
    if (!name) continue
    if (seen.has(name)) continue
    seen.add(name)

    const address = [p.district, p.city ?? p.county, p.state]
      .filter((x) => x && String(x).trim())
      .join(' ')

    out.push({
      id: String(p.osm_id ?? name),
      name,
      address: address || undefined,
    })
  }
  return out
}

/** 카카오 로컬(프록시) → 실패 시 Photon 폴백 */
export async function searchPlaces(query: string): Promise<PlaceSuggestion[]> {
  let kakaoDisabled = false
  try {
    const list = await searchPlacesKakao(query)
    if (list.length) return list
  } catch (e) {
    if (e instanceof Error && e.message === 'KAKAO_LOCAL_DISABLED') {
      kakaoDisabled = true
    }
    if (e instanceof Error && e.message === 'KAKAO_NOT_CONFIGURED') {
      throw e
    }
  }
  const fallback = await searchPlacesPhoton(query)
  if (fallback.length) return fallback
  if (kakaoDisabled) {
    throw new Error('KAKAO_LOCAL_DISABLED')
  }
  return []
}

/** 선택 시 장소 필드에 넣을 문자열 — 상호 우선 */
export function formatPlaceChoice(item: PlaceSuggestion): string {
  if (!item.address) return item.name
  return `${item.name} (${item.address})`
}
