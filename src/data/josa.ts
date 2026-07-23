/** 한국어 조사 을/를 */
export function eulReul(word: string) {
  const ch = word.trim().slice(-1)
  if (!ch) return '를'
  const code = ch.charCodeAt(0)
  if (code < 0xac00 || code > 0xd7a3) return '를'
  return (code - 0xac00) % 28 === 0 ? '를' : '을'
}
