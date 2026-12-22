import { Icon } from './Icon'
import { inputClass, inputErrorClass, textButton } from './styles'
import { LANE_FEET } from '../oil/oil'
import { mirrorBoard, nextRow, type OilDraft, type OilErrors, type RowDraft } from '../oil/oilDraft'

type Pass = 'forward' | 'reverse'
const PASSES: { key: Pass; label: string }[] = [
  { key: 'forward', label: 'Forward oil' },
  { key: 'reverse', label: 'Reverse oil' },
]
const COLUMNS: { key: keyof RowDraft; label: string; placeholder: string; decimal?: true }[] = [
  { key: 'start', label: 'Start', placeholder: '2L' },
  { key: 'stop', label: 'Stop', placeholder: '2R' },
  { key: 'loads', label: 'Loads', placeholder: '3', decimal: true },
  { key: 'from', label: 'From ft', placeholder: '0', decimal: true },
  { key: 'to', label: 'To ft', placeholder: '3.9', decimal: true },
]
const GRID = 'grid grid-cols-[repeat(5,minmax(0,1fr))_1.75rem] gap-1.5'

// The two load tables from a pattern sheet, in the sheet's own order.
export function OilForm({ draft, errors, onChange }: {
  draft: OilDraft
  errors: OilErrors | null
  onChange: (draft: OilDraft) => void
}) {
  const setRows = (pass: Pass, rows: RowDraft[]) => onChange({ ...draft, [pass]: rows })
  const setCell = (pass: Pass, index: number, key: keyof RowDraft, value: string) =>
    setRows(pass, draft[pass].map((r, i) => (i === index ? { ...r, [key]: value } : r)))
  // Leaving Start fills in the matching Stop, if it's still empty
  const fillStop = (pass: Pass, index: number) => {
    const row = draft[pass][index]
    if (!row.stop.trim()) setCell(pass, index, 'stop', mirrorBoard(row.start))
  }
  // The first reverse row starts where the forward oil ended
  const addRow = (pass: Pass) =>
    setRows(pass, [...draft[pass], nextRow(draft[pass], pass === 'forward' ? '0' : (draft.forward.at(-1)?.to ?? ''))])

  return (
    <div className="space-y-5">
      <label className="block max-w-40">
        <span className="text-sm text-muted">Oil per board (µL)</span>
        <input value={draft.perBoard} onChange={(e) => onChange({ ...draft, perBoard: e.target.value })} inputMode="decimal"
          className={`${inputClass} ${errors?.perBoard ? inputErrorClass : ''}`} />
        {errors?.perBoard && <span role="alert" className="text-xs text-danger">{errors.perBoard}</span>}
      </label>

      {PASSES.map(({ key: pass, label }) => (
        <fieldset key={pass} className="space-y-1.5">
          <legend className="mb-1 font-medium">{label}</legend>
          {draft[pass].length > 0 && (
            <div aria-hidden="true" className={`${GRID} text-xs text-muted`}>
              {COLUMNS.map((c) => <span key={c.key}>{c.label}</span>)}
            </div>
          )}
          {draft[pass].map((row, i) => {
            const error = errors?.[pass][i]
            return (
              <div key={i}>
                <div className={GRID}>
                  {COLUMNS.map((c) => (
                    <input
                      key={c.key}
                      value={row[c.key]}
                      onChange={(e) => setCell(pass, i, c.key, e.target.value)}
                      onBlur={c.key === 'start' ? () => fillStop(pass, i) : undefined}
                      placeholder={c.placeholder}
                      inputMode={c.decimal && 'decimal'}
                      autoCapitalize="characters"
                      autoComplete="off"
                      aria-label={`${label}, row ${i + 1}, ${c.label}`}
                      aria-invalid={!!error}
                      className={`${inputClass} num px-2! ${error ? inputErrorClass : ''}`}
                    />
                  ))}
                  <button type="button" onClick={() => setRows(pass, draft[pass].filter((_, at) => at !== i))}
                    aria-label={`Remove ${label.toLowerCase()} row ${i + 1}`}
                    className="mt-1 flex min-h-tap items-center justify-center text-muted hover:text-ink">
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                </div>
                {error && <p role="alert" className="mt-1 text-xs text-danger">{error}</p>}
              </div>
            )
          })}
          <button type="button" onClick={() => addRow(pass)} className={`${textButton} -ml-2`}>
            Add a {pass} row
          </button>
        </fieldset>
      ))}
      <p className="text-xs text-muted">
        Copy the two tables from the sheet, buffing rows (0 loads) included. Distances run from 0 to {LANE_FEET} ft.
      </p>
    </div>
  )
}
