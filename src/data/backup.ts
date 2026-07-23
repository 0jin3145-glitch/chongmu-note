import type { AppState, Club } from '../types'
import { normalizeClub } from './seed'

export const BACKUP_MIME = 'application/json'

type BackupFile = {
  v: number
  kind: 'chongmuya-full' | 'chongmuya-club'
  exportedAt: string
  state?: AppState
  club?: Club
}

export function buildFullBackup(state: AppState): BackupFile {
  return {
    v: 4,
    kind: 'chongmuya-full',
    exportedAt: new Date().toISOString(),
    state,
  }
}

export function buildClubBackup(club: Club): BackupFile {
  return {
    v: 4,
    kind: 'chongmuya-club',
    exportedAt: new Date().toISOString(),
    club,
  }
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: BACKUP_MIME })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function downloadFullBackup(state: AppState) {
  const name = `총무야-백업-${new Date().toISOString().slice(0, 10)}.json`
  downloadJson(name, buildFullBackup(state))
}

export function downloadClubBackup(club: Club) {
  const safe = club.name.replace(/[\\/:*?"<>|]/g, '_').slice(0, 24)
  downloadJson(`총무야-${safe}-초대용.json`, buildClubBackup(club))
}

export function parseBackupJson(raw: string): BackupFile {
  const data = JSON.parse(raw) as BackupFile
  if (!data || (data.kind !== 'chongmuya-full' && data.kind !== 'chongmuya-club')) {
    throw new Error('총무야 백업 파일이 아닙니다.')
  }
  return data
}

export async function readBackupFile(file: File): Promise<BackupFile> {
  const text = await file.text()
  return parseBackupJson(text)
}

export function clubFromBackup(file: BackupFile): Club | null {
  if (file.kind === 'chongmuya-club' && file.club) return normalizeClub(file.club)
  if (file.kind === 'chongmuya-full' && file.state?.clubs?.[0]) {
    return normalizeClub(file.state.clubs[0])
  }
  return null
}
