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

export type LaneArea = { left: number; right: number; near: number; far: number; strength: number }

// Loads per foot that count as the strongest shade: about what goes down at the foul line.
const FULL_STRENGTH = 0.8

// What to paint, back to front: the thin film the buffer drags along, then every pass that
// carries oil. Overlapping areas add up, like the oil does. strength is 0 (film) to 1.
export function laneAreas(sheet: OilSheet): LaneArea[] {
  const all = passes(sheet)
  if (all.length === 0) return []
  const film: LaneArea = {
    left: Math.min(...all.map((l) => l.left)),
    right: Math.max(...all.map((l) => l.right)),
    near: 0,
    far: oilLength(sheet),
    strength: 0,
  }
  const oiled = all
    .filter((l) => l.loads > 0)
    .map((l) => {
      const near = Math.min(l.from, l.to)
      const far = Math.max(l.from, l.to)
      return { left: l.left, right: l.right, near, far, strength: Math.min(1, l.loads / (far - near) / FULL_STRENGTH) }
    })
  return [film, ...oiled]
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
