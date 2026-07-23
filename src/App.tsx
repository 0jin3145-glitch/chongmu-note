import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { useStore } from './data/store'
import { AttendPage } from './pages/AttendPage'
import { DuesPage } from './pages/DuesPage'
import { HomePage } from './pages/HomePage'
import { MembersPage } from './pages/MembersPage'
import { SettlePage } from './pages/SettlePage'
import { WelcomePage } from './pages/WelcomePage'

function NeedClub({ children }: { children: React.ReactNode }) {
  const { club, ready } = useStore()
  if (!ready) {
    return (
      <div className="app-shell">
        <div className="page">불러오는 중…</div>
      </div>
    )
  }
  if (!club) return <Navigate to="/welcome" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/welcome" element={<WelcomePage />} />
      <Route
        element={
          <NeedClub>
            <AppShell />
          </NeedClub>
        }
      >
        <Route path="/" element={<HomePage />} />
        <Route path="/members" element={<MembersPage />} />
        <Route path="/dues" element={<DuesPage />} />
        <Route path="/attend" element={<AttendPage />} />
        <Route path="/settle" element={<SettlePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
