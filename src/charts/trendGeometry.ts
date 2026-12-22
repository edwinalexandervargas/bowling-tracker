export const TREND_W = 320
export const TREND_H = 120
const PAD = 16 // room for a score over the highest dot and under the lowest
// More games than this and the scores would run into each other on a phone.
export const MAX_LABELS = 10

// label: which side of the dot its score is written on, null when there isn't room
export type TrendPoint = { x: number; y: number; v: number; label: 'above' | 'below' | null }
export type Tick = { v: number; y: number }
export type TrendGeometry = { points: TrendPoint[]; ticks: Tick[]; line: string; avgY: number | null }

const PERFECT = 300
const STEPS = [5, 10, 20, 25, 50, 100] // all divide 300, so rounding up never passes it

// Round scores for the side of the chart, lowest first: the smallest step that covers
// every score in five labels or fewer, so close scores still spread out.
export function scoreTicks(lo: number, hi: number): number[] {
  const step = STEPS.find((s) => Math.ceil(hi / s) - Math.floor(lo / s) <= 4) ?? 100
  let first = Math.floor(lo / step)
  let last = Math.ceil(hi / step)
  if (first === last) {
    // Every score is the same round number: leave room around it
    first = Math.max(0, first - 1)
    last = Math.min(PERFECT / step, last + 1)
  }
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step)
}

function labelSide(values: number[], i: number): TrendPoint['label'] {
  if (values.length > MAX_LABELS) {
    if (i === values.indexOf(Math.max(...values))) return 'above'
    return i === values.indexOf(Math.min(...values)) ? 'below' : null
  }
  // At a low point the line leaves upward, so the clear side is underneath.
  const next = [values[i - 1], values[i + 1]].filter((v) => v !== undefined)
  return next.every((v) => v > values[i]) ? 'below' : 'above'
}

// SVG geometry for the trend chart, in a TREND_W x TREND_H box.
// Null with fewer than two games: there is no line to draw, and an empty list
// used to crash the chart by reading pts[0].x.
export function trendGeometry(values: number[], average: number | null): TrendGeometry | null {
  if (values.length < 2) return null

  const lo = Math.min(...values, average ?? Infinity)
  const hi = Math.max(...values, average ?? -Infinity)
  // The chart runs from the lowest label to the highest, which are never equal
  const ticks = scoreTicks(lo, hi)
  const bottom = ticks[0]
  const range = ticks[ticks.length - 1] - bottom
  const x = (i: number) => (i / (values.length - 1)) * TREND_W
  const y = (v: number) => PAD + (1 - (v - bottom) / range) * (TREND_H - PAD * 2)
  const pts = values.map((v, i) => ({ x: x(i), y: y(v), v, label: labelSide(values, i) }))

  return {
    points: pts,
    ticks: ticks.map((v) => ({ v, y: y(v) })),
    // Straight from game to game: a curve would bulge past the real scores
    line: 'M' + pts.map((p) => `${p.x},${p.y}`).join(' L'),
    avgY: average === null ? null : y(average),
  }
}
