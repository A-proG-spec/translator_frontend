import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ease = 'ease-[cubic-bezier(0.25,0.1,0.25,1)]'

const ghostButtonClass = `inline-flex shrink-0 items-center whitespace-nowrap bg-accent-dim px-5 py-2.5 font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent transition-colors duration-200 ${ease} hover:bg-accent hover:text-bg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50 max-[900px]:px-4`

const primaryButtonClass = `inline-flex shrink-0 items-center whitespace-nowrap bg-accent px-5 py-2.5 font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-bg transition-colors duration-200 ${ease} hover:bg-text focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent max-[900px]:px-4`

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 ${ease} ${
    isActive ? 'text-text' : 'text-muted hover:text-text'
  }`

function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg font-body text-text">
      <header className="px-10 py-6 max-[900px]:px-6">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 max-[900px]:gap-3">
          <div className="flex items-center gap-10 max-[900px]:gap-5">
            <Link
              to="/"
              className={`font-display text-2xl font-bold uppercase tracking-[0.12em] text-text transition-colors duration-200 ${ease} hover:text-accent`}
            >
              LEXICON
            </Link>

            {user && (
              <nav aria-label="Primary" className="flex items-center gap-6">
                <NavLink to="/app" end className={navLinkClass}>
                  Meetings
                </NavLink>
                <NavLink to="/app/search" className={navLinkClass}>
                  Search
                </NavLink>
              </nav>
            )}
          </div>

          <nav
            aria-label="Account"
            className="flex min-w-0 items-center gap-4 max-[900px]:gap-2"
          >
            {user ? (
              <>
                <span
                  className="min-w-0 max-w-[220px] truncate text-sm text-muted max-[900px]:max-w-[100px]"
                  title={user.email}
                >
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className={ghostButtonClass}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={ghostButtonClass}>
                  Sign In
                </Link>
                <Link to="/register" className={primaryButtonClass}>
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-10 pb-16 max-[900px]:px-6">
        <Outlet />
      </main>
    </div>
  )
}

export default AppShell
