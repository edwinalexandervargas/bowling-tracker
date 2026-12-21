export const TREND_W = 320
export const TREND_H = 120
const PAD = 8

export type TrendPoint = { x: number; y: number; v: number }
export type TrendGeometry = { points: TrendPoint[]; line: string; area: string; avgY: number | null }

// SVG geometry for the trend chart, in a TREND_W x TREND_H box.
// Null with fewer than two games: there is no line to draw, and an empty list
// used to crash the chart by reading pts[0].x.
export function trendGeometry(values: number[], average: number | null): TrendGeometry | null {
  if (values.length < 2) return null

  const lo = Math.min(...values, average ?? Infinity)
  const hi = Math.max(...values, average ?? -Infinity)
  const range = hi - lo || 1 // all-equal scores would divide by zero
  const x = (i: number) => (i / (values.length - 1)) * TREND_W
  const y = (v: number) => PAD + (1 - (v - lo) / range) * (TREND_H - PAD * 2)
  const pts = values.map((v, i) => ({ x: x(i), y: y(v), v }))

  // Catmull-Rom → cubic Bézier for a smooth curve through every point
  let d = `M${pts[0].x},${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2
    d += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`
  }

  return {
    points: pts,
    line: d,
    area: `${d} L${pts[pts.length - 1].x},${TREND_H} L${pts[0].x},${TREND_H} Z`,
    avgY: average === null ? null : y(average),
  }
}
