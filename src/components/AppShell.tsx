import { NavLink, Outlet } from 'react-router-dom'
import { useEffect, type ReactNode } from 'react'
import { eulReul } from '../data/josa'
import { useStore } from '../data/store'
import { EntitlementBar } from './EntitlementBar'
import { SceneBackdrop } from './SceneBackdrop'

function IconHome() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 3.4 3.8 10.2c-.3.3-.3.8 0 1.1.3.3.8.3 1.1 0L6 10.4V19c0 .6.4 1 1 1h3.2v-5.2h3.6V20H17c.6 0 1-.4 1-1v-8.6l1.1.9c.3.3.8.3 1.1 0 .3-.3.3-.8 0-1.1L12 3.4Z"
      />
    </svg>
  )
}

function IconDues() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2.5c-4.7 0-8.5 3-8.5 6.7 0 2.4 1.5 4.5 3.8 5.7L6.2 20c-.1.4.3.8.7.6l4.2-2.2c.3.1.6.1.9.1 4.7 0 8.5-3 8.5-6.7S16.7 2.5 12 2.5Zm-.2 3.8h1.6c.4 0 .7.3.7.7v.4h.5c.9 0 1.7.5 2.1 1.3.2.4 0 .9-.4 1.1-.4.2-.9 0-1.1-.4-.1-.3-.4-.5-.7-.5h-2.7c-.3 0-.5.2-.5.5s.2.5.5.5h1.8c1.2 0 2.1.9 2.1 2.1 0 1-.7 1.9-1.6 2.1v.4c0 .4-.3.7-.7.7h-1.6c-.4 0-.7-.3-.7-.7v-.4h-.5c-.9 0-1.7-.5-2.1-1.3-.2-.4 0-.9.4-1.1.4-.2.9 0 1.1.4.1.3.4.5.7.5h2.7c.3 0 .5-.2.5-.5s-.2-.5-.5-.5h-1.8c-1.2 0-2.1-.9-2.1-2.1 0-1 .7-1.9 1.6-2.1v-.4c0-.4.3-.7.7-.7Z"
      />
    </svg>
  )
}

function IconAttend() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8.2 4.2h7.6c.6 0 1 .4 1 1v1.1h1.4c1 0 1.8.8 1.8 1.8v9.9c0 1-.8 1.8-1.8 1.8H5.8c-1 0-1.8-.8-1.8-1.8V8.1c0-1 .8-1.8 1.8-1.8h1.4V5.2c0-.6.4-1 1-1Zm0 2.1v1h7.6v-1H8.2Zm7.4 5.3-4.2 4.2c-.3.3-.8.3-1.1 0l-2-2c-.3-.3-.3-.8 0-1.1.3-.3.8-.3 1.1 0l1.4 1.4 3.7-3.7c.3-.3.8-.3 1.1 0 .3.3.3.8 0 1.2Z"
      />
    </svg>
  )
}

function IconSettle() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M5.5 4.2h13c.7 0 1.3.6 1.3 1.3v13c0 .7-.6 1.3-1.3 1.3h-13c-.7 0-1.3-.6-1.3-1.3v-13c0-.7.6-1.3 1.3-1.3Zm2 3.3c-.4 0-.7.3-.7.7v1.1c0 .4.3.7.7.7h9c.4 0 .7-.3.7-.7V8.2c0-.4-.3-.7-.7-.7h-9Zm0 4.3c-.4 0-.7.3-.7.7v1.1c0 .4.3.7.7.7h6.2c.4 0 .7-.3.7-.7v-1.1c0-.4-.3-.7-.7-.7H7.5Zm0 4.3c-.4 0-.7.3-.7.7v1.1c0 .4.3.7.7.7h8c.4 0 .7-.3.7-.7v-1.1c0-.4-.3-.7-.7-.7h-8Z"
      />
    </svg>
  )
}

const items: {
  to: string
  label: string
  end?: boolean
  icon: ReactNode
  tone: 'home' | 'dues' | 'attend' | 'settle'
}[] = [
  { to: '/', label: '홈', end: true, icon: <IconHome />, tone: 'home' },
  { to: '/dues', label: '회비', icon: <IconDues />, tone: 'dues' },
  { to: '/attend', label: '출석', icon: <IconAttend />, tone: 'attend' },
  { to: '/settle', label: '결산', icon: <IconSettle />, tone: 'settle' },
]

export function AppShell() {
  const { club } = useStore()
  const themeId = club?.shareThemeId ?? 'forest'
  const clubName = club?.name ?? '우리 모임'

  useEffect(() => {
    document.documentElement.dataset.theme = themeId
    document.body.dataset.theme = themeId
  }, [themeId])

  return (
    <div className={`app-shell theme-${themeId}`} data-theme={themeId}>
      <SceneBackdrop themeId={themeId} />
      <div className="app-shell-inner">
        <header className="brand-cheer">
          <img className="brand-cheer-icon" src="/app-icon.png" alt="" width={40} height={40} />
          <p className="brand-cheer-text">
            <strong>{clubName}</strong>
            {eulReul(clubName)} 응원합니다.
          </p>
        </header>
        <Outlet />
        <div className="app-foot">
          <nav className="nav" aria-label="하단 메뉴">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `nav-item nav-item--${item.tone}${isActive ? ' active' : ''}`
                }
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="entitle-foot">
            <EntitlementBar />
          </div>
        </div>
      </div>
    </div>
  )
}
