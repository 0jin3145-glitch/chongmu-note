import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const kakaoRestKey = env.VITE_KAKAO_REST_KEY || env.KAKAO_REST_KEY

  return {
    plugins: [react()],
    server: {
      host: true,
      port: 5173,
      strictPort: false,
      proxy: kakaoRestKey
        ? {
            '/api/kakao-local': {
              target: 'https://dapi.kakao.com',
              changeOrigin: true,
              rewrite: (path) => path.replace(/^\/api\/kakao-local/, ''),
              headers: {
                Authorization: `KakaoAK ${kakaoRestKey}`,
              },
            },
          }
        : undefined,
    },
  }
})
