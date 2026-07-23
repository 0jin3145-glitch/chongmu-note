export function PrivacyNote({ compact }: { compact?: boolean }) {
  return (
    <p className={`privacy-note${compact ? ' privacy-note-sm' : ''}`}>
      입금증·영수증·미납 안내는 이 기기(브라우저)에만 저장됩니다. 미납 안내는 본인 전달용이며
      전체 공개하지 않습니다.{' '}
      <a href="/privacy.html" target="_blank" rel="noopener noreferrer">
        개인정보 처리방침
      </a>
    </p>
  )
}
