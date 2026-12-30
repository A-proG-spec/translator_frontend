import { Outlet } from 'react-router-dom'
import Header from './Header'

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-bg font-body text-text">
      <Header />
      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-10 pb-16 max-[900px]:px-6">
        <Outlet />
      </main>
    </div>
  )
}

export default AppShell