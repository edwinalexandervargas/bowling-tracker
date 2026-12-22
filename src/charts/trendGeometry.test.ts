import { describe, expect, it } from 'vitest'
import { scoreTicks, trendGeometry, TREND_H, TREND_W } from './trendGeometry'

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

describe('scoreTicks', () => {
  it('uses round numbers that cover every score', () => {
    expect(scoreTicks(182, 204)).toEqual([180, 190, 200, 210])
    expect(scoreTicks(175, 237)).toEqual([160, 180, 200, 220, 240])
  })

  it('never more than five labels, from a tight week to the widest range there is', () => {
    for (const [lo, hi] of [[199, 201], [150, 200], [121, 279], [0, 300]]) {
      const ticks = scoreTicks(lo, hi)
      expect(ticks.length).toBeGreaterThanOrEqual(2)
      expect(ticks.length).toBeLessThanOrEqual(5)
      expect(ticks[0]).toBeLessThanOrEqual(lo)
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(hi)
    }
  })

  it('every score the same: room above and below, but never past 0 or 300', () => {
    expect(scoreTicks(200, 200)).toEqual([195, 200, 205])
    expect(scoreTicks(300, 300)).toEqual([295, 300])
    expect(scoreTicks(0, 0)).toEqual([0, 5])
  })
})

describe('axis', () => {
  it('a score sits exactly at the height of its label', () => {
    const g = trendGeometry([180, 200, 210], null)!
    expect(g.ticks.find((t) => t.v === 200)!.y).toBe(g.points[1].y)
  })

  it('runs from the lowest label at the bottom to the highest at the top', () => {
    const ys = trendGeometry([182, 204], 193)!.ticks.map((t) => t.y)
    expect(ys).toEqual([...ys].sort((a, b) => b - a))
  })

  it('makes room for an average below every score', () => {
    expect(trendGeometry([200, 210], 150)!.ticks[0].v).toBeLessThanOrEqual(150)
  })
})
