import { Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import ProtectedRoute from './components/ProtectedRoute'
import ForgotPassword from './pages/ForgotPassword'
import Landing from './pages/Landing'
import Login from './pages/Login'
import MeetingDetail from './pages/MeetingDetail'
import Meetings from './pages/Meetings'
import Search from './pages/Search'
import Register from './pages/Register'
import ResetPassword from './pages/ResetPassword'
import VerifyOtp from './pages/VerifyOtp'

function Placeholder({
  title,
  fullPage = false,
}: {
  title: string
  fullPage?: boolean
}) {
  return (
    <div
      className={`flex flex-1 items-center justify-center px-6 ${
        fullPage ? 'min-h-screen bg-bg font-body' : ''
      }`}
    >
      <p className="text-sm text-muted">{title}</p>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-otp" element={<VerifyOtp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<AppShell />}>
          <Route index element={<Meetings />} />
          <Route path="search" element={<Search />} />
          <Route path="meetings/:id" element={<MeetingDetail />} />
        </Route>
      </Route>
      <Route path="*" element={<Placeholder title="404" fullPage />} />
    </Routes>
  )
}

export default App
