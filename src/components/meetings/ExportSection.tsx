import { useState } from 'react'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { SectionLabel } from '../ui/SectionLabel'
import { exportMeetingFile, type ExportFormat } from '../../lib/api'
import { mapMeetingApiError } from '../../lib/error'

interface ExportSectionProps {
  meetingId: string
  disabled: boolean
}

export function ExportSection({ meetingId, disabled }: ExportSectionProps) {
  const [exporting, setExporting] = useState<ExportFormat | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleExport = async (format: ExportFormat) => {
    if (exporting) return
    setExporting(format)
    setError(null)
    try {
      await exportMeetingFile(meetingId, format)
    } catch (err) {
      setError(mapMeetingApiError(err))
    } finally {
      setExporting(null)
    }
  }

  const busy = exporting !== null

  return (
    <section className="mt-10" aria-labelledby="export-heading">
      <SectionLabel id="export-heading">Export</SectionLabel>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          disabled={disabled || busy}
          onClick={() => void handleExport('markdown')}
        >
          {exporting === 'markdown' ? 'Exporting' : 'Markdown'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={disabled || busy}
          onClick={() => void handleExport('json')}
        >
          {exporting === 'json' ? 'Exporting' : 'JSON'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={disabled || busy}
          onClick={() => void handleExport('srt')}
        >
          {exporting === 'srt' ? 'Exporting' : 'SRT'}
        </Button>
      </div>
      {error && (
        <div className="mt-4">
          <Alert kind="error">{error}</Alert>
        </div>
      )}
    </section>
  )
}

export default ExportSection