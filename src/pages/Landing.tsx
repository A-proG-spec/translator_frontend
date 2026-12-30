import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ease } from '../lib/constants'

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Docs', href: '#docs' },
]

const translations = [
  {
    source: 'The quarterly review is scheduled for Thursday.',
    target: 'La revue trimestrielle est prévue pour jeudi.',
  },
  {
    source: 'Please confirm the budget allocation.',
    target: "Veuillez confirmer l'allocation budgétaire.",
  },
  {
    source: 'We need to finalize the vendor contract.',
    target: 'Nous devons finaliser le contrat du fournisseur.',
  },
]

const features = [
  {
    index: '01',
    title: 'Real-time transcription',
    description:
      'Stream audio from any source. Lexicon transcribes and translates in parallel, segment by segment, with speaker attribution.',
  },
  {
    index: '02',
    title: 'Meeting intelligence',
    description:
      'Automatic summaries, action items, and key points — extracted from every conversation without manual effort.',
  },
  {
    index: '03',
    title: 'Full-text search',
    description:
      'Every translated segment is indexed. Search across all your meetings in any language, instantly.',
  },
]

const eyebrow =
  'font-body text-[0.7rem] font-medium uppercase tracking-[0.16em] text-accent'

function Landing() {
  const [email, setEmail] = useState('')

  return (
    <div className="min-h-screen bg-bg font-body text-text selection:bg-accent selection:text-bg">
      <header className="px-10 py-6 max-[900px]:px-6">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6">
          <Link
            to="/"
            className={`font-display text-2xl font-bold uppercase tracking-[0.12em] text-text transition-colors duration-200 ${ease} hover:text-accent`}
          >
            LEXICON
          </Link>

          <div className="flex items-center gap-8">
            <nav
              aria-label="Primary"
              className="flex items-center gap-8 max-[900px]:hidden"
            >
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className={`font-body text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted transition-colors duration-200 ${ease} hover:text-text`}
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <Link
              to="/login"
              className={`bg-accent-dim px-5 py-2.5 font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent transition-colors duration-200 ${ease} hover:bg-accent hover:text-bg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent`}
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] items-center gap-16 px-10 pt-12 pb-24 max-[900px]:grid-cols-1 max-[900px]:gap-12 max-[900px]:px-6 max-[900px]:pt-8 max-[900px]:pb-16">
          <div>
            <p className={eyebrow}>TRANSLATION INFRASTRUCTURE</p>

            <h1 className="mt-6 font-display text-[clamp(3rem,6vw,5.5rem)] leading-[0.95] font-semibold tracking-[-0.02em] text-text">
              Every word,
              <br />
              precisely placed.
            </h1>

            <p className="mt-6 max-w-[480px] text-[1rem] leading-relaxed text-muted">
              Lexicon is the translation backend for teams who treat language
              as infrastructure — not an afterthought.
            </p>

            <div className="mt-10 flex gap-2 max-[900px]:flex-col">
              <label htmlFor="access-email" className="sr-only">
                Email address
              </label>
              <input
                id="access-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Work email"
                autoComplete="email"
                className={`w-full min-w-0 bg-surface px-4 py-3 font-body text-sm text-text outline-none transition-colors duration-200 ${ease} placeholder:text-muted/60 focus:bg-card focus:ring-1 focus:ring-accent`}
              />
              <button
                type="button"
                className={`shrink-0 bg-accent px-6 py-3 font-body text-sm font-semibold text-bg transition-colors duration-200 ${ease} hover:bg-text focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent max-[900px]:w-full`}
              >
                Request Access
              </button>
            </div>

            <p className="mt-3 text-xs text-muted">
              No credit card required. SOC 2 compliant.
            </p>
          </div>

          <div className="w-full max-w-[520px] justify-self-end bg-surface p-10 max-[900px]:justify-self-stretch">
            <p className={eyebrow}>LIVE TRANSLATION</p>

            <div className="mt-8">
              {translations.map((row, index) => (
                <div
                  key={row.source}
                  className={
                    index === 0
                      ? ''
                      : 'mt-6 bg-[linear-gradient(to_bottom,transparent,var(--color-card),transparent)] bg-[length:100%_1px] bg-no-repeat bg-top pt-6'
                  }
                >
                  <p className="text-[0.9rem] leading-relaxed text-text">
                    {row.source}
                  </p>
                  <p className="mt-1.5 text-[0.85rem] leading-relaxed text-muted italic">
                    {row.target}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="features"
          className="mx-auto max-w-[1400px] px-10 pb-24 max-[900px]:px-6 max-[900px]:pb-16"
        >
          <div className="grid grid-cols-3 gap-4 max-[900px]:grid-cols-1">
            {features.map((feature) => (
              <article key={feature.index} className="bg-surface p-10">
                <p className="font-display text-[2.5rem] leading-none text-accent">
                  {feature.index}
                </p>
                <h3 className="mt-6 font-display text-[1.35rem] font-semibold tracking-[-0.02em] text-text">
                  {feature.title}
                </h3>
                <p className="mt-3 text-[0.9rem] leading-relaxed text-muted">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="bg-surface p-10">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6 max-[900px]:flex-col max-[900px]:justify-center max-[900px]:text-center">
          <Link
            to="/"
            className={`font-display text-[1.1rem] font-bold uppercase tracking-[0.12em] text-text transition-colors duration-200 ${ease} hover:text-accent`}
          >
            LEXICON
          </Link>
          <div className="text-right text-xs leading-relaxed text-muted max-[900px]:text-center">
            <p>Translation infrastructure for teams.</p>
            <p>© 2026 Lexicon</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Landing