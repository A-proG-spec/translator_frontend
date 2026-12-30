import { Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import ProtectedRoute from './components/ProtectedRoute'
import ForgotPassword from './pages/auth/ForgotPassword'
import Landing from './pages/Landing'
import Login from './pages/auth/Login'
import MeetingDetail from './pages/meetings/MeetingDetail'
import Meetings from './pages/meetings/Meetings'
import NotFound from './pages/NotFound'
import Register from './pages/auth/Register'
import ResetPassword from './pages/auth/ResetPassword'
import Search from './pages/Search'
import VerifyOtp from './pages/auth/VerifyOtp'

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
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App