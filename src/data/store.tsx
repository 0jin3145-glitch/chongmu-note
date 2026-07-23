import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  AppState,
  AttendStatus,
  Club,
  ClubPatch,
  PayStatus,
  RewardId,
  ShareThemeId,
} from '../types'
import { normalizeClub, uid, initialState, demoClub } from './seed'
import { ensureMeetingInClub } from './meeting'
import {
  afterWatchExtendAd,
  afterPhotoAd,
  consumePhotoCredit,
  FREE_PHOTOS_PER_CHARGE,
  freshEntitlement,
  isExpired,
  maybeExpiryLocalPush,
  normalizeEntitlement,
  photosUnlimited,
  withPhotoYear,
  withSubscription,
} from './entitlement'

const STORAGE_KEY = 'chongmuya-v4'

type Store = {
  state: AppState
  ready: boolean
  club: Club | null
  isTreasurer: boolean
  meName: string
  createClub: (
    name: string,
    treasurerName: string,
    extra?: {
      scheduleLabel?: string
      bankName?: string
      bankAccount?: string
      accountHolder?: string
    },
  ) => void
  switchClub: (clubId: string) => void
  joinByInvite: (code: string, memberName: string) => { ok: true } | { ok: false; reason: string }
  updateClub: (patch: ClubPatch) => void
  setShareTheme: (id: ShareThemeId) => void
  addMember: (name: string) => void
  withdrawMember: (memberId: string) => void
  createCharge: (title: string, amount: number, dueDate: string, place?: string) => void
  setPayStatus: (chargeId: string, memberId: string, status: PayStatus) => void
  claimPaid: (chargeId: string, proofDataUrl?: string) => void
  setAttend: (eventId: string, memberId: string, status: AttendStatus) => void
  confirmMeeting: (date: string, title?: string) => void
  addEvent: (title: string, date: string) => void
  addExpense: (
    title: string,
    amount: number,
    opts?: { chargeId?: string; receiptDataUrl?: string },
  ) => void
  addIncome: (
    title: string,
    amount: number,
    opts?: { chargeId?: string },
  ) => void
  addCarryUnpaid: (memberId: string, title: string, amount: number) => void
  payCarryUnpaid: (id: string, paidAmount: number) => void
  removeCarryUnpaid: (id: string) => void
  addAlbumPhoto: (chargeId: string, dataUrl: string) => { ok: true } | { ok: false; reason: 'limit' }
  removeAlbumPhoto: (id: string) => void
  watchPhotoAd: () => void
  buyPhotoYear: () => void
  unlockReward: (id: RewardId) => void
  hasReward: (id: RewardId) => boolean
  setRemindersEnabled: (on: boolean) => void
  watchExtendAd: () => void
  setSubscribed: (on: boolean) => void
  wipeExpiredData: () => void
  switchRoleDemo: () => void
  resetDemo: () => void
  replaceState: (next: AppState) => void
  importClubPack: (
    club: Club,
    memberName: string,
  ) => { ok: true } | { ok: false; reason: string }
}

const Ctx = createContext<Store | null>(null)

function migrate(raw: unknown): AppState {
  const base = initialState()
  if (!raw || typeof raw !== 'object') return base
  const parsed = raw as Partial<AppState> & { club?: Club | null }
  let clubs: Club[] = []
  if (Array.isArray(parsed.clubs) && parsed.clubs.length) {
    clubs = parsed.clubs.map((c) => normalizeClub(c))
  } else if (parsed.club) {
    clubs = [normalizeClub(parsed.club)]
  } else {
    return base
  }
  const activeClubId =
    parsed.activeClubId && clubs.some((c) => c.id === parsed.activeClubId)
      ? parsed.activeClubId
      : clubs[0]?.id ?? null
  return {
    meId: parsed.meId ?? base.meId,
    clubs,
    activeClubId,
    unlockedRewards: parsed.unlockedRewards ?? [],
    remindersEnabled: Boolean(parsed.remindersEnabled),
    entitlement: normalizeEntitlement(parsed.entitlement),
  }
}

function load(): AppState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem('chongmuya-v3') ??
      localStorage.getItem('chongmuya-v2')
    if (!raw) return initialState()
    return migrate(JSON.parse(raw))
  } catch {
    return initialState()
  }
}

function patchActive(
  s: AppState,
  fn: (club: Club) => Club,
): AppState {
  if (!s.activeClubId) return s
  return {
    ...s,
    clubs: s.clubs.map((c) => (c.id === s.activeClubId ? normalizeClub(fn(c)) : c)),
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initialState)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setState(load())
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state, ready])

  useEffect(() => {
    if (!ready) return
    maybeExpiryLocalPush(state.entitlement)
  }, [ready, state.entitlement])

  const club = state.clubs.find((c) => c.id === state.activeClubId) ?? null
  const me = club?.members.find((m) => m.id === state.meId)
  const isTreasurer = me?.role === 'treasurer'

  const createClub = useCallback(
    (
      name: string,
      treasurerName: string,
      extra?: {
        scheduleLabel?: string
        bankName?: string
        bankAccount?: string
        accountHolder?: string
      },
    ) => {
      const meId = uid('m')
      const newClub = normalizeClub({
        id: uid('club'),
        name: name.trim(),
        description: '',
        inviteCode: uid('INV').slice(-6).toUpperCase(),
        scheduleLabel: extra?.scheduleLabel?.trim() ?? '',
        bankName: extra?.bankName?.trim() ?? '',
        bankAccount: extra?.bankAccount?.trim() ?? '',
        accountHolder: extra?.accountHolder?.trim() ?? '',
        openingBalance: 0,
        carryUnpaids: [],
        albumPhotos: [],
        shareThemeId: 'forest',
        members: [{ id: meId, name: treasurerName.trim() || '총무', role: 'treasurer' }],
        incomes: [],
      })
      setState((s) => ({
        ...s,
        meId,
        clubs: [...s.clubs, newClub],
        activeClubId: newClub.id,
      }))
    },
    [],
  )

  const switchClub = useCallback((clubId: string) => {
    setState((s) => {
      const target = s.clubs.find((c) => c.id === clubId)
      if (!target) return s
      const meStill = target.members.find((m) => m.id === s.meId)
      const meId = meStill?.id ?? target.members[0]?.id ?? s.meId
      return { ...s, activeClubId: clubId, meId }
    })
  }, [])

  const joinByInvite = useCallback((code: string, memberName: string) => {
    const cleaned = code.trim().toUpperCase()
    if (!cleaned) return { ok: false as const, reason: '초대코드를 입력해 주세요.' }
    if (!memberName.trim()) return { ok: false as const, reason: '이름을 입력해 주세요.' }

    const target = state.clubs.find((c) => c.inviteCode.toUpperCase() === cleaned)
    if (!target) {
      return {
        ok: false as const,
        reason:
          '초대코드를 찾을 수 없습니다. (같은 기기 데모: 총무가 만든 모임 코드만 가능)',
      }
    }

    const existing = target.members.find(
      (m) => m.name === memberName.trim() && m.role === 'member',
    )
    if (existing) {
      setState((s) => ({ ...s, activeClubId: target.id, meId: existing.id }))
      return { ok: true as const }
    }

    const id = uid('m')
    const member = { id, name: memberName.trim(), role: 'member' as const }
    const updated = normalizeClub({
      ...target,
      members: [...target.members, member],
      payments: [
        ...target.payments,
        ...target.charges.map((c) => ({
          chargeId: c.id,
          memberId: id,
          status: 'unpaid' as const,
        })),
      ],
      attendance: [
        ...target.attendance,
        ...target.events.map((e) => ({
          eventId: e.id,
          memberId: id,
          status: 'unknown' as const,
        })),
      ],
    })
    setState((s) => ({
      ...s,
      meId: id,
      activeClubId: target.id,
      clubs: s.clubs.map((c) => (c.id === target.id ? updated : c)),
    }))
    return { ok: true as const }
  }, [state.clubs])

  const updateClub = useCallback((patch: ClubPatch) => {
    setState((s) => patchActive(s, (c) => ({ ...c, ...patch })))
  }, [])

  const setShareTheme = useCallback((id: ShareThemeId) => {
    setState((s) => patchActive(s, (c) => ({ ...c, shareThemeId: id })))
  }, [])

  const addMember = useCallback((name: string) => {
    setState((s) =>
      patchActive(s, (c) => {
        const id = uid('m')
        const member = { id, name: name.trim(), role: 'member' as const }
        return {
          ...c,
          members: [...c.members, member],
          payments: [
            ...c.payments,
            ...c.charges.map((ch) => ({
              chargeId: ch.id,
              memberId: id,
              status: 'unpaid' as const,
            })),
          ],
          attendance: [
            ...c.attendance,
            ...c.events.map((e) => ({
              eventId: e.id,
              memberId: id,
              status: 'unknown' as const,
            })),
          ],
        }
      }),
    )
  }, [])

  const withdrawMember = useCallback((memberId: string) => {
    setState((s) =>
      patchActive(s, (c) => {
        const target = c.members.find((m) => m.id === memberId)
        if (!target || target.withdrawn) return c
        if (target.role === 'treasurer') return c
        return {
          ...c,
          members: c.members.map((m) =>
            m.id === memberId ? { ...m, withdrawn: true } : m,
          ),
        }
      }),
    )
  }, [])

  const createCharge = useCallback((title: string, amount: number, dueDate: string, place = '') => {
    setState((s) =>
      patchActive(s, (c) => {
        const id = uid('c')
        const charge = {
          id,
          title: title.trim(),
          amount,
          dueDate,
          createdAt: new Date().toISOString(),
          place: place.trim(),
        }
        const withCharge = {
          ...c,
          charges: [charge, ...c.charges],
          payments: [
            ...c.payments,
            ...c.members
              .filter((m) => !m.withdrawn)
              .map((m) => ({
                chargeId: id,
                memberId: m.id,
                status: 'unpaid' as const,
              })),
          ],
        }
        const meetTitle = title.trim().replace(/\s*회비\s*$/u, '').trim() || title.trim()
        return ensureMeetingInClub(withCharge, dueDate, meetTitle).club
      }),
    )
  }, [])

  const setPayStatus = useCallback(
    (chargeId: string, memberId: string, status: PayStatus) => {
      setState((s) =>
        patchActive(s, (c) => ({
          ...c,
          payments: c.payments.map((p) =>
            p.chargeId === chargeId && p.memberId === memberId ? { ...p, status } : p,
          ),
        })),
      )
    },
    [],
  )

  const claimPaid = useCallback((chargeId: string, proofDataUrl?: string) => {
    setState((s) =>
      patchActive(s, (c) => ({
        ...c,
        payments: c.payments.map((p) =>
          p.chargeId === chargeId && p.memberId === s.meId
            ? { ...p, status: 'pending' as const, proofDataUrl: proofDataUrl ?? p.proofDataUrl }
            : p,
        ),
      })),
    )
  }, [])

  const setAttend = useCallback(
    (eventId: string, memberId: string, status: AttendStatus) => {
      setState((s) =>
        patchActive(s, (c) => {
          const exists = c.attendance.some(
            (a) => a.eventId === eventId && a.memberId === memberId,
          )
          if (exists) {
            return {
              ...c,
              attendance: c.attendance.map((a) =>
                a.eventId === eventId && a.memberId === memberId ? { ...a, status } : a,
              ),
            }
          }
          return {
            ...c,
            attendance: [...c.attendance, { eventId, memberId, status }],
          }
        }),
      )
    },
    [],
  )

  const confirmMeeting = useCallback((date: string, title?: string) => {
    setState((s) => patchActive(s, (c) => ensureMeetingInClub(c, date, title).club))
  }, [])

  const addEvent = useCallback((title: string, date: string) => {
    setState((s) =>
      patchActive(s, (c) => {
        const id = uid('e')
        return {
          ...c,
          events: [{ id, title: title.trim(), date }, ...c.events],
          attendance: [
            ...c.attendance,
            ...c.members
              .filter((m) => !m.withdrawn)
              .map((m) => ({
              eventId: id,
              memberId: m.id,
              status: 'unknown' as const,
            })),
          ],
        }
      }),
    )
  }, [])

  const addExpense = useCallback(
    (
      title: string,
      amount: number,
      opts?: { chargeId?: string; receiptDataUrl?: string },
    ) => {
      setState((s) =>
        patchActive(s, (c) => ({
          ...c,
          expenses: [
            {
              id: uid('x'),
              title: title.trim(),
              amount,
              date: new Date().toISOString().slice(0, 10),
              chargeId: opts?.chargeId,
              receiptDataUrl: opts?.receiptDataUrl,
            },
            ...c.expenses,
          ],
        })),
      )
    },
    [],
  )

  const addIncome = useCallback(
    (title: string, amount: number, opts?: { chargeId?: string }) => {
      setState((s) =>
        patchActive(s, (c) => ({
          ...c,
          incomes: [
            {
              id: uid('in'),
              title: title.trim(),
              amount,
              date: new Date().toISOString().slice(0, 10),
              chargeId: opts?.chargeId,
            },
            ...c.incomes,
          ],
        })),
      )
    },
    [],
  )

  const addCarryUnpaid = useCallback((memberId: string, title: string, amount: number) => {
    setState((s) =>
      patchActive(s, (c) => ({
        ...c,
        carryUnpaids: [
          {
            id: uid('cu'),
            memberId,
            title: title.trim(),
            amount,
          },
          ...c.carryUnpaids,
        ],
      })),
    )
  }, [])

  const payCarryUnpaid = useCallback((id: string, paidAmount: number) => {
    const paid = Math.max(0, Math.floor(paidAmount))
    if (!paid) return
    setState((s) =>
      patchActive(s, (c) => {
        const target = c.carryUnpaids.find((x) => x.id === id)
        if (!target) return c
        const apply = Math.min(paid, target.amount)
        const remain = target.amount - apply
        return {
          ...c,
          carryUnpaids:
            remain <= 0
              ? c.carryUnpaids.filter((x) => x.id !== id)
              : c.carryUnpaids.map((x) => (x.id === id ? { ...x, amount: remain } : x)),
          incomes: [
            {
              id: uid('in'),
              title: `${target.title} 납부`,
              amount: apply,
              date: new Date().toISOString().slice(0, 10),
            },
            ...c.incomes,
          ],
        }
      }),
    )
  }, [])

  const removeCarryUnpaid = useCallback((id: string) => {
    setState((s) =>
      patchActive(s, (c) => ({
        ...c,
        carryUnpaids: c.carryUnpaids.filter((x) => x.id !== id),
      })),
    )
  }, [])

  const addAlbumPhoto = useCallback((chargeId: string, dataUrl: string) => {
    let result: { ok: true } | { ok: false; reason: 'limit' } = { ok: true }
    setState((s) => {
      const c = s.clubs.find((x) => x.id === s.activeClubId)
      if (!c) {
        result = { ok: false, reason: 'limit' }
        return s
      }
      const count = c.albumPhotos.filter((p) => p.chargeId === chargeId).length
      const unlimited = photosUnlimited(s.entitlement)
      let ent = s.entitlement
      if (!unlimited && count >= FREE_PHOTOS_PER_CHARGE) {
        if (ent.photoAdCredits <= 0) {
          result = { ok: false, reason: 'limit' }
          return s
        }
        ent = consumePhotoCredit(ent)
      }
      result = { ok: true }
      return {
        ...s,
        entitlement: ent,
        clubs: s.clubs.map((club) =>
          club.id === c.id
            ? {
                ...club,
                albumPhotos: [
                  {
                    id: uid('ph'),
                    chargeId,
                    dataUrl,
                    createdAt: new Date().toISOString(),
                  },
                  ...club.albumPhotos,
                ],
              }
            : club,
        ),
      }
    })
    return result
  }, [])

  const removeAlbumPhoto = useCallback((id: string) => {
    setState((s) =>
      patchActive(s, (c) => ({
        ...c,
        albumPhotos: c.albumPhotos.filter((p) => p.id !== id),
      })),
    )
  }, [])

  const watchPhotoAd = useCallback(() => {
    setState((s) => ({ ...s, entitlement: afterPhotoAd(s.entitlement) }))
  }, [])

  const buyPhotoYear = useCallback(() => {
    setState((s) => ({ ...s, entitlement: withPhotoYear(s.entitlement) }))
  }, [])

  const unlockReward = useCallback((id: RewardId) => {
    setState((s) =>
      s.unlockedRewards.includes(id)
        ? s
        : { ...s, unlockedRewards: [...s.unlockedRewards, id] },
    )
  }, [])

  const hasReward = useCallback(
    (id: RewardId) => state.unlockedRewards.includes(id),
    [state.unlockedRewards],
  )

  const setRemindersEnabled = useCallback((on: boolean) => {
    setState((s) => ({ ...s, remindersEnabled: on }))
  }, [])

  const watchExtendAd = useCallback(() => {
    setState((s) => ({
      ...s,
      entitlement: afterWatchExtendAd(s.entitlement),
    }))
  }, [])

  const setSubscribed = useCallback((on: boolean) => {
    setState((s) => ({
      ...s,
      entitlement: withSubscription(s.entitlement, on),
    }))
  }, [])

  const wipeExpiredData = useCallback(() => {
    setState((s) => {
      if (!isExpired(s.entitlement)) return s
      return {
        ...s,
        clubs: [],
        activeClubId: null,
        unlockedRewards: [],
        entitlement: freshEntitlement(),
      }
    })
  }, [])

  const switchRoleDemo = useCallback(() => {
    setState((s) => {
      const c = s.clubs.find((x) => x.id === s.activeClubId)
      if (!c) return s
      const other = c.members.find((m) => m.id !== s.meId)
      return other ? { ...s, meId: other.id } : s
    })
  }, [])

  const resetDemo = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem('chongmuya-v3')
    localStorage.removeItem('chongmuya-v2')
    const club = demoClub()
    setState({
      meId: 'm_me',
      clubs: [club],
      activeClubId: club.id,
      unlockedRewards: [],
      remindersEnabled: false,
      entitlement: freshEntitlement(),
    })
  }, [])

  const replaceState = useCallback((next: AppState) => {
    const migrated = migrate(next)
    setState(migrated)
  }, [])

  const importClubPack = useCallback((rawClub: Club, memberName: string) => {
    const name = memberName.trim()
    if (!name) return { ok: false as const, reason: '이름을 입력해 주세요.' }
    const base = normalizeClub(rawClub)
    setState((s) => {
      const existing = s.clubs.find((c) => c.id === base.id)
      const club = existing
        ? normalizeClub({
            ...existing,
            ...base,
            members: existing.members,
            payments: existing.payments,
            attendance: existing.attendance,
          })
        : base

      let meId = club.members.find((m) => m.name === name)?.id
      let members = club.members
      let payments = club.payments
      if (!meId) {
        meId = uid('m')
        members = [...club.members, { id: meId, name, role: 'member' as const }]
        payments = [
          ...club.payments,
          ...club.charges.map((ch) => ({
            chargeId: ch.id,
            memberId: meId!,
            status: 'unpaid' as const,
          })),
        ]
      }

      const nextClub = { ...club, members, payments }
      const clubs = existing
        ? s.clubs.map((c) => (c.id === nextClub.id ? nextClub : c))
        : [...s.clubs, nextClub]

      return {
        ...s,
        meId,
        clubs,
        activeClubId: nextClub.id,
      }
    })
    return { ok: true as const }
  }, [])

  const value = useMemo(
    () => ({
      state,
      ready,
      club,
      isTreasurer: Boolean(isTreasurer),
      meName: me?.name ?? '',
      createClub,
      switchClub,
      joinByInvite,
      updateClub,
      setShareTheme,
      addMember,
      withdrawMember,
      createCharge,
      setPayStatus,
      claimPaid,
      setAttend,
      confirmMeeting,
      addEvent,
      addExpense,
      addIncome,
      addCarryUnpaid,
      payCarryUnpaid,
      removeCarryUnpaid,
      addAlbumPhoto,
      removeAlbumPhoto,
      watchPhotoAd,
      buyPhotoYear,
      unlockReward,
      hasReward,
      setRemindersEnabled,
      watchExtendAd,
      setSubscribed,
      wipeExpiredData,
      switchRoleDemo,
      resetDemo,
      replaceState,
      importClubPack,
    }),
    [
      state,
      ready,
      club,
      isTreasurer,
      me?.name,
      createClub,
      switchClub,
      joinByInvite,
      updateClub,
      setShareTheme,
      addMember,
      withdrawMember,
      createCharge,
      setPayStatus,
      claimPaid,
      setAttend,
      confirmMeeting,
      addEvent,
      addExpense,
      addIncome,
      addCarryUnpaid,
      payCarryUnpaid,
      removeCarryUnpaid,
      addAlbumPhoto,
      removeAlbumPhoto,
      watchPhotoAd,
      buyPhotoYear,
      unlockReward,
      hasReward,
      setRemindersEnabled,
      watchExtendAd,
      setSubscribed,
      wipeExpiredData,
      switchRoleDemo,
      resetDemo,
      replaceState,
      importClubPack,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('Store missing')
  return ctx
}
