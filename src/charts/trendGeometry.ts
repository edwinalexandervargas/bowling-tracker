export const TREND_W = 320
export const TREND_H = 120
const PAD = 8

export type TrendPoint = { x: number; y: number; v: number }
export type Tick = { v: number; y: number }
export type TrendGeometry = { points: TrendPoint[]; ticks: Tick[]; line: string; area: string; avgY: number | null }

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
  const pts = values.map((v, i) => ({ x: x(i), y: y(v), v }))

  // Catmull-Rom → cubic Bézier for a smooth curve through every point
  let d = `M${pts[0].x},${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2
    d += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`
  }

  return {
    points: pts,
    ticks: ticks.map((v) => ({ v, y: y(v) })),
    line: d,
    area: `${d} L${pts[pts.length - 1].x},${TREND_H} L${pts[0].x},${TREND_H} Z`,
    avgY: average === null ? null : y(average),
  }
}
