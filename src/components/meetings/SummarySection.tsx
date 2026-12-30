import { SectionLabel } from '../ui/SectionLabel'
import type { Meeting } from '../../types/meeting'

interface SummarySectionProps {
  meeting: Meeting
}

export function SummarySection({ meeting }: SummarySectionProps) {
  const { summary, status } = meeting

  if (!summary) {
    if (status !== 'completed') return null
    return (
      <section className="mt-10" aria-labelledby="summary-heading">
        <SectionLabel id="summary-heading">Summary</SectionLabel>
        <p className="mt-4 text-sm text-muted">No summary available.</p>
      </section>
    )
  }

  return (
    <section className="mt-10" aria-labelledby="summary-heading">
      <SectionLabel id="summary-heading">Summary</SectionLabel>
      <div className="mt-4 bg-surface p-6">
        <p className="text-base leading-relaxed text-text">{summary.tldr}</p>

        {summary.keyPoints.length > 0 && (
          <div className="mt-6">
            <SectionLabel muted>Key points</SectionLabel>
            <ul className="mt-3 space-y-2">
              {summary.keyPoints.map((point, index) => (
                <li
                  key={`${index}-${point}`}
                  className="flex gap-3 text-sm leading-relaxed text-text"
                >
                  <span className="shrink-0 text-muted">—</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {summary.keywords.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {summary.keywords.map((keyword) => (
              <span
                key={keyword}
                className="bg-card px-2 py-1 font-body text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted"
              >
                {keyword}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default SummarySection