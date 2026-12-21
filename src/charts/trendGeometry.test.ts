import { describe, expect, it } from 'vitest'
import { trendGeometry, TREND_H, TREND_W } from './trendGeometry'

const finite = (n: number) => Number.isFinite(n)

describe('trendGeometry', () => {
  it('returns null with no games (the production crash)', () => {
    expect(trendGeometry([], null)).toBeNull()
    expect(trendGeometry([], 200)).toBeNull()
  })

  it('returns null with one game, since one point is not a trend', () => {
    expect(trendGeometry([212], 212)).toBeNull()
  })

  it('spans the full width from the first game to the last', () => {
    const g = trendGeometry([180, 220, 200], 200)!
    expect(g.points.map((p) => p.x)).toEqual([0, TREND_W / 2, TREND_W])
    expect(g.line.startsWith('M0,')).toBe(true)
  })

  it('puts the highest score above the lowest (SVG y grows downward)', () => {
    const g = trendGeometry([180, 220], null)!
    expect(g.points[1].y).toBeLessThan(g.points[0].y)
  })

  it('draws no NaN when every score is the same', () => {
    const g = trendGeometry([200, 200, 200], 200)!
    expect(g.points.every((p) => finite(p.x) && finite(p.y))).toBe(true)
    expect(g.line).not.toContain('NaN')
    expect(finite(g.avgY!)).toBe(true)
  })

  it('keeps an average outside the scores inside the chart', () => {
    const g = trendGeometry([200, 210], 150)!
    expect(g.avgY).toBeGreaterThan(0)
    expect(g.avgY).toBeLessThan(TREND_H)
  })

  it('has no average line when there is no average', () => {
    expect(trendGeometry([200, 210], null)!.avgY).toBeNull()
  })

  it('closes the area along the bottom edge', () => {
    const g = trendGeometry([180, 220], null)!
    expect(g.area.endsWith(`L${TREND_W},${TREND_H} L0,${TREND_H} Z`)).toBe(true)
  })
})
