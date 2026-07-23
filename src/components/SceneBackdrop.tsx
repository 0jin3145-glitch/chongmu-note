/** 전역 풍경 배경 — 테마별 산/꽃/달/구름/들판 */
export function SceneBackdrop({ themeId }: { themeId: string }) {
  return (
    <div className={`scene-backdrop scene-${themeId}`} aria-hidden>
      <div className="scene-sky" />
      <div className="scene-mid" />
      <div className="scene-fore" />
      <div className="scene-drift a" />
      <div className="scene-drift b" />
    </div>
  )
}
