import type { OilLoad, OilSheet } from '../types'

export const BOARDS = 39
export const LANE_FEET = 60

// "2L" is the second board from the left, "2R" the second from the right, 20 the middle one.
export function parseBoard(text: string): number | null {
  const m = /^(\d{1,2})\s*([LR]?)$/i.exec(text.trim())
  if (!m) return null
  const n = Number(m[1])
  const side = m[2].toUpperCase()
  if (n < 1 || n > 20 || (side === '' && n !== 20)) return null
  return side === 'R' ? BOARDS + 1 - n : n
}

export const formatBoard = (board: number): string =>
  board === 20 ? '20' : board < 20 ? `${board}L` : `${BOARDS + 1 - board}R`

const passes = (sheet: OilSheet) => [...sheet.forward, ...sheet.reverse]
const microliters = (load: OilLoad, perBoard: number) => (load.right - load.left + 1) * load.loads * perBoard
const round2 = (n: number) => Math.round(n * 100) / 100

// In mL. A sheet prints these three, so they double as a check on the loads.
export function oilTotals(sheet: OilSheet): { forward: number; reverse: number; total: number } {
  const sum = (loads: OilLoad[]) => loads.reduce((ml, l) => ml + microliters(l, sheet.perBoard), 0) / 1000
  const forward = sum(sheet.forward)
  const reverse = sum(sheet.reverse)
  return { forward: round2(forward), reverse: round2(reverse), total: round2(forward + reverse) }
}

// Microliters on each board over the whole length, board 1 (far left) first.
export function boardVolumes(sheet: OilSheet): number[] {
  return Array.from({ length: BOARDS }, (_, i) =>
    passes(sheet).reduce((ul, l) => ul + (l.left <= i + 1 && i + 1 <= l.right ? l.loads * sheet.perBoard : 0), 0),
  )
}

// How much more oil the middle (18L-18R) has than the outside (boards 3-7), worked out
// the way the sheet does. Null when the outside is dry.
export function outsideRatio(sheet: OilSheet, side: 'left' | 'right'): number | null {
  const boards = boardVolumes(sheet)
  const average = (first: number, last: number) =>
    boards.slice(first - 1, last).reduce((a, b) => a + b, 0) / (last - first + 1)
  const outside = side === 'left' ? average(3, 7) : average(33, 37)
  return outside === 0 ? null : round2(average(18, 22) / outside)
}

export const oilLength = (sheet: OilSheet): number => Math.max(0, ...passes(sheet).flatMap((l) => [l.from, l.to]))

export type LaneArea = { left: number; right: number; near: number; far: number; strength: number; thins: boolean }

// What to paint, back to front: a thin film over the whole pattern, then every load.
// Drawn the way a pattern sheet draws it: the brushes carry oil on past where it drops, so
// forward oil runs to the end of the pattern, thinning out, and reverse oil runs back to the
// foul line. Overlapping areas add up, like the oil does. strength is a load's share of the
// fullest board, so a light pattern can be read as easily as a heavy one.
export function laneAreas(sheet: OilSheet): LaneArea[] {
  const all = passes(sheet)
  if (all.length === 0) return []
  const length = oilLength(sheet)
  const film: LaneArea = {
    left: Math.min(...all.map((l) => l.left)),
    right: Math.max(...all.map((l) => l.right)),
    near: 0,
    far: length,
    strength: 0,
    thins: false,
  }
  const fullest = Math.max(...boardVolumes(sheet)) / sheet.perBoard
  const paint = (loads: OilLoad[], reach: (l: OilLoad) => { near: number; far: number; thins: boolean }) =>
    loads.filter((l) => l.loads > 0).map((l) => ({ left: l.left, right: l.right, strength: l.loads / fullest, ...reach(l) }))
  return [
    film,
    ...paint(sheet.forward, (l) => ({ near: l.from, far: length, thins: true })),
    ...paint(sheet.reverse, (l) => ({ near: 0, far: l.from, thins: false })),
  ]
}

// Sheets round their totals, and people round when they type them.
const VOLUME_SLACK = 0.3

// The loads against the length and volume typed on the pattern. A mismatch nearly always
// means a mistyped number, so it's worth saying, but it never blocks saving.
export function sheetWarnings(sheet: OilSheet, printed: { length?: number; volume?: number }): string[] {
  const out: string[] = []
  const { total } = oilTotals(sheet)
  if (printed.volume !== undefined && Math.abs(total - printed.volume) > VOLUME_SLACK) {
    out.push(`These loads add up to ${total} mL, but the pattern says ${printed.volume} mL. Check the boards and loads.`)
  }
  const length = oilLength(sheet)
  if (printed.length !== undefined && Math.abs(length - printed.length) >= 1) {
    out.push(`These loads reach ${length} ft, but the pattern says ${printed.length} ft.`)
  }
  return out
}
