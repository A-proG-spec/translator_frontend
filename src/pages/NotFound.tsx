import { Link } from 'react-router-dom'
import { linkClass } from '../lib/constants'

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 font-body text-text">
      <p className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent">
        Not Found
      </p>
      <p className="mt-4 font-display text-4xl font-semibold tracking-[-0.02em] text-text">
        404
      </p>
      <p className="mt-4 text-sm text-muted">The page you requested does not exist.</p>
      <Link to="/" className={`mt-8 ${linkClass}`}>
        Back to home
      </Link>
    </div>
  )
}

export default NotFound