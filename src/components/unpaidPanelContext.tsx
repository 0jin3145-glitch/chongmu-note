import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

type Panel = 'total' | 'count' | null

type UnpaidPanelCtx = {
  panel: Panel
  openTotal: () => void
  openCount: () => void
  closePanel: () => void
  selectedMemberId: string | null
  setSelectedMemberId: (id: string | null) => void
}

const Ctx = createContext<UnpaidPanelCtx | null>(null)

export function UnpaidPanelProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null)
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)

  const value = useMemo(
    () => ({
      panel,
      openTotal: () => {
        setSelectedMemberId(null)
        setPanel((p) => (p === 'total' ? null : 'total'))
      },
      openCount: () => {
        setSelectedMemberId(null)
        setPanel((p) => (p === 'count' ? null : 'count'))
      },
      closePanel: () => {
        setPanel(null)
        setSelectedMemberId(null)
      },
      selectedMemberId,
      setSelectedMemberId,
    }),
    [panel, selectedMemberId],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useUnpaidPanel() {
  const ctx = useContext(Ctx)
  if (!ctx) {
    return {
      panel: null as Panel,
      openTotal: undefined,
      openCount: undefined,
      closePanel: undefined,
      selectedMemberId: null,
      setSelectedMemberId: undefined,
      linked: false,
    }
  }
  return { ...ctx, linked: true }
}

export function UnpaidPanelDetail({
  open,
  children,
}: {
  open: boolean
  children: ReactNode
}) {
  if (!open) return null
  return <div className="unpaid-panel-detail">{children}</div>
}
