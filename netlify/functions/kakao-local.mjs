/** 카카오 로컬 API 프록시 (REST 키는 서버/Netlify 환경변수만 사용) */
export const handler = async (event) => {
  const key = process.env.KAKAO_REST_KEY || process.env.VITE_KAKAO_REST_KEY
  if (!key) {
    return {
      statusCode: 503,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Kakao REST key not configured' }),
    }
  }

  const query = event.queryStringParameters?.query?.trim()
  if (!query) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'query required' }),
    }
  }

  const params = new URLSearchParams(event.queryStringParameters)
  const url = `https://dapi.kakao.com/v2/local/search/keyword.json?${params.toString()}`

  try {
    const res = await fetch(url, {
      headers: { Authorization: `KakaoAK ${key}` },
    })
    const body = await res.text()
    return {
      statusCode: res.status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
      body,
    }
  } catch {
    return {
      statusCode: 502,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'upstream failed' }),
    }
  }
}
