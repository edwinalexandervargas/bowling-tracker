import type { OilLoad, OilSheet } from '../types'
import { formatBoard, LANE_FEET, parseBoard } from './oil'

// One row of the form, exactly as typed. Columns in the order a sheet prints them.
export type RowDraft = { start: string; stop: string; loads: string; from: string; to: string }
export type OilDraft = { perBoard: string; forward: RowDraft[]; reverse: RowDraft[] }
// Row errors sit at the index of their row.
export type OilErrors = { perBoard?: string; forward: (string | undefined)[]; reverse: (string | undefined)[] }

export type OilResult = { ok: true; value: OilSheet } | { ok: false; errors: OilErrors }

export const emptyRow = (): RowDraft => ({ start: '', stop: '', loads: '', from: '', to: '' })
export const emptyDraft = (): OilDraft => ({ perBoard: '50', forward: [{ ...emptyRow(), from: '0' }], reverse: [] })

// The machine never jumps: each row starts where the last one ended.
export const nextRow = (rows: RowDraft[], firstFrom: string): RowDraft => ({ ...emptyRow(), from: rows.at(-1)?.to ?? firstFrom })

// Nearly every load is even on both sides, so "2L" suggests "2R".
export function mirrorBoard(text: string): string {
  const board = parseBoard(text)
  return board === null ? '' : formatBoard(40 - board)
}

// A row nobody has filled in; a suggested "from" doesn't count as filling it in.
const isBlank = (r: RowDraft) => [r.start, r.stop, r.loads, r.to].every((v) => v.trim() === '')
// A comma is a slip for the point next to it (no number here is big enough to need one)
const toNumber = (text: string) => (text.trim() === '' ? NaN : Number(text.replace(',', '.')))

function readRow(row: RowDraft): OilLoad | string {
  const left = parseBoard(row.start)
  const right = parseBoard(row.stop)
  if (left === null || right === null) return 'Boards look like 2L and 2R.'
  if (left > right) return 'Start is the left board, stop is the right one.'
  const loads = toNumber(row.loads)
  if (!Number.isInteger(loads) || loads < 0) return 'Loads is a whole number, 0 for buffing only.'
  const from = toNumber(row.from)
  const to = toNumber(row.to)
  if (Number.isNaN(from) || Number.isNaN(to)) return 'From and To are numbers of feet, like 9.1.'
  if (!(from >= 0 && from <= LANE_FEET && to >= 0 && to <= LANE_FEET)) return `Distances are 0 to ${LANE_FEET} ft.`
  // Oil can go down at the foul line before the machine moves; a sheet prints that as 0 to 0
  if (from === to && !(from === 0 && loads > 0)) return 'Start and end distance are the same.'
  return { left, right, loads, from, to }
}

export function validateOilDraft(draft: OilDraft): OilResult {
  const errors: OilErrors = { forward: [], reverse: [] }
  const perBoard = toNumber(draft.perBoard)
  if (!(perBoard > 0)) errors.perBoard = 'Oil per board is in microliters, above 0.'

  const read = (pass: 'forward' | 'reverse') =>
    draft[pass].flatMap((row, i) => {
      if (isBlank(row)) return []
      const load = readRow(row)
      if (typeof load !== 'string') return [load]
      errors[pass][i] = load
      return []
    })
  const forward = read('forward')
  const reverse = read('reverse')
  if (draft.forward.every(isBlank)) errors.forward = ['Add at least one forward load.']

  if (errors.perBoard || errors.forward.some(Boolean) || errors.reverse.some(Boolean)) return { ok: false, errors }
  return { ok: true, value: { perBoard, forward, reverse } }
}

export function oilToDraft(sheet: OilSheet): OilDraft {
  const rows = (loads: OilLoad[]) =>
    loads.map((l) => ({
      start: formatBoard(l.left), stop: formatBoard(l.right), loads: String(l.loads), from: String(l.from), to: String(l.to),
    }))
  return { perBoard: String(sheet.perBoard), forward: rows(sheet.forward), reverse: rows(sheet.reverse) }
}
