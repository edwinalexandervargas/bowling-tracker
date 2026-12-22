import { describe, expect, it } from 'vitest'
import type { Layout } from '../types'
import { layoutKind, layoutStrength } from './layoutStrength'

const twoLs = (pinToPap: number, psaToPap: number, pinBuffer: number): Layout => ({ system: '2ls', pinToPap, psaToPap, pinBuffer })

// Storm's 2LS drilling sheet, "ranked from weakest to strongest"
const LADDER = [twoLs(5.5, 5, 2), twoLs(2, 6, 5), twoLs(5, 4, 3.5), twoLs(4.5, 3, 4.5), twoLs(4, 4, 5), twoLs(3.5, 4, 6.5)]

describe('layoutStrength', () => {
  it("puts Storm's six layouts in Storm's order", () => {
    const strengths = LADDER.map(layoutStrength)
    strengths.slice(1).forEach((s, i) => expect(s).toBeGreaterThan(strengths[i]))
  })
  it("counts from Storm's benchmark, 5 x 4 x 3 1/2", () => {
    expect(layoutStrength(twoLs(5, 4, 3.5))).toBeCloseTo(0)
  })
  it('never moves a core by more than about one step', () => {
    for (const p of [0, 1, 3.375, 5, 6.75]) for (const s of [0, 4, 6.75]) for (const g of [0, 3.375, 6.75]) {
      expect(Math.abs(layoutStrength(twoLs(p, s, g)))).toBeLessThanOrEqual(1)
    }
  })
  it('a quarter inch is drilling tolerance, not a different ball', () => {
    for (const layout of [twoLs(5.25, 4, 3.5), twoLs(5, 4.25, 3.5), twoLs(5, 4, 3.25)]) expect(layoutStrength(layout)).toBeCloseTo(0)
  })
  it('a dual angle layout counts by its pin to PAP', () => {
    const dual = (pinToPap: number): Layout => ({ system: 'dual-angle', drillingAngle: 50, pinToPap, valAngle: 40 })
    expect(layoutStrength(dual(3.5))).toBeGreaterThan(layoutStrength(dual(5)))
    expect(layoutStrength(dual(5))).toBeCloseTo(0)
  })
})

describe('layoutKind', () => {
  it('names the ladder: mild ends, benchmarks in the middle, strong at the top', () => {
    expect(LADDER.map(layoutKind)).toEqual(['mild', 'benchmark', 'benchmark', 'benchmark', 'strong', 'strong'])
  })
  it('small changes around the benchmark are still the benchmark', () => {
    expect([twoLs(5, 4, 3), twoLs(5, 4.25, 3.5), twoLs(5.25, 4, 4)].map(layoutKind)).toEqual(Array(3).fill('benchmark'))
  })
})
