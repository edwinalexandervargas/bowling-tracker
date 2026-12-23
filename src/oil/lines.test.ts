import { describe, expect, it } from 'vitest'
import { boardAt, lineZones, oilEdge, shapeName, suggestLine, type Line, type Stage } from './lines'
import { roundThree } from './fixtures'
import type { OilSheet } from '../types'

describe('the breakpoint', () => {
  it('follows the rule of 31 on normal lengths', () => {
    expect([36, 40, 43].map((ft) => suggestLine(ft, {}).breakpoint)).toEqual([5, 9, 12])
  })
  it('never reaches the pocket on long oil, where the rule stops working', () => {
    for (const ft of [48, 50, 55]) expect(suggestLine(ft, {}).breakpoint).toBe(16)
  })
  it('stays off the gutter on very short oil', () => {
    expect(suggestLine(32, {}).breakpoint).toBe(3)
  })
})

describe('the bowler', () => {
  const laydown = (bowler: Parameters<typeof suggestLine>[1]) => suggestLine(40, bowler).laydown
  it('more revs or less speed hooks more, so plays further inside', () => {
    expect(laydown({ revRate: 'low' })).toBeLessThan(laydown({ revRate: 'medium' }))
    expect(laydown({ revRate: 'medium' })).toBeLessThan(laydown({ revRate: 'high' }))
    expect(laydown({ ballSpeed: 'high' })).toBeLessThan(laydown({ ballSpeed: 'low' }))
  })
  it('counts as medium for whatever is not filled in', () => {
    expect(suggestLine(40, {})).toEqual(suggestLine(40, { revRate: 'medium', ballSpeed: 'medium' }))
  })
})

describe('the ball', () => {
  it('a stronger one plays inside of a weaker one, at any length', () => {
    for (const ft of [35, 41, 50]) {
      expect(suggestLine(ft, {}, 3).laydown).toBeGreaterThan(suggestLine(ft, {}, 0).laydown)
      expect(suggestLine(ft, {}, -3).laydown).toBeLessThan(suggestLine(ft, {}, 0).laydown)
    }
  })
})

describe('the stage of the night', () => {
  const at = (ft: number, stage: Stage) => suggestLine(ft, { revRate: 'high' }, 0, stage)
  it('fresh is the line without a stage', () => {
    expect(at(40, 'fresh')).toEqual(suggestLine(40, { revRate: 'high' }))
  })
  it('the same ball moves further in at each stage, to the same breakpoint', () => {
    for (const ft of [35, 40, 44, 50]) {
      const [fresh, transition, burnt] = (['fresh', 'transition', 'burnt'] as const).map((s) => at(ft, s))
      expect(transition.laydown).toBeGreaterThan(fresh.laydown)
      expect(burnt.laydown).toBeGreaterThan(transition.laydown)
      expect(burnt.arrows).toBeGreaterThan(transition.arrows)
      expect(burnt.breakpoint).toBe(fresh.breakpoint)
    }
  })
  it('long oil has less room to move in', () => {
    const move = (ft: number) => at(ft, 'burnt').arrows - at(ft, 'fresh').arrows
    expect(move(50)).toBeLessThan(move(40))
  })
})

it('never aims in toward the pocket: at the most it is straight, and the hook does the rest', () => {
  for (let ft = 26; ft <= 55; ft++) {
    for (const revRate of ['low', 'medium', 'high'] as const) {
      for (const ballSpeed of ['low', 'medium', 'high'] as const) {
        for (const hook of [-6, -4, -2, -1, 0, 1, 2, 4, 6]) {
          for (const stage of ['fresh', 'transition', 'burnt'] as const) {
            const line = suggestLine(ft, { revRate, ballSpeed }, hook, stage)
            expect(line.laydown).toBeGreaterThanOrEqual(line.arrows)
            expect(line.arrows).toBeGreaterThanOrEqual(line.breakpoint)
          }
        }
      }
    }
  }
})

it('every line and zone stays on the lane and outside the pocket', () => {
  for (let ft = 30; ft <= 55; ft++) {
    for (const revRate of ['low', 'medium', 'high'] as const) {
      for (const ballSpeed of ['low', 'medium', 'high'] as const) {
        for (const [hook, stage] of [-6, -2, 0, 2, 6].flatMap((h) => (['fresh', 'transition', 'burnt'] as const).map((s) => [h, s] as const))) {
          const zones = lineZones(suggestLine(ft, { revRate, ballSpeed }, hook, stage))
          for (const z of Object.values(zones)) {
            expect(z.from).toBeGreaterThanOrEqual(1)
            expect(z.to).toBeLessThanOrEqual(39)
            expect(z.from).toBeLessThan(z.to)
          }
          expect(zones.breakpoint.to).toBeLessThanOrEqual(17)
        }
      }
    }
  }
})

it('a zone is a few boards around the line, not one exact board', () => {
  const line: Line = { laydown: 18, arrows: 14, breakpoint: 9, breakpointFeet: 40 }
  expect(lineZones(line)).toEqual({ laydown: { from: 16, to: 20 }, arrows: { from: 12, to: 16 }, breakpoint: { from: 7, to: 11 } })
})

describe('boardAt', () => {
  it('counts from the bowler, and draws from the left', () => {
    expect([boardAt(16, 'left'), boardAt(16, 'right'), boardAt(20, 'right')]).toEqual([16, 24, 20])
  })
})

describe('shapeName', () => {
  const line = (arrows: number, breakpoint: number): Line => ({ laydown: 16, arrows, breakpoint, breakpointFeet: 40 })
  it('by how far the ball travels out from the arrows', () => {
    expect([line(16, 16), line(12, 9), line(17, 9)].map(shapeName)).toEqual(['Nearly straight', 'Some angle', 'Swing it out'])
  })
})

describe('oilEdge', () => {
  it('finds where the oil drops off outside', () => {
    expect(oilEdge(roundThree, 'left')).toEqual({ board: 6, inside: 650, outside: 150 })
    expect(oilEdge(roundThree, 'right')).toEqual({ board: 6, inside: 650, outside: 150 })
  })
  it('none when it is even from gutter to gutter', () => {
    const flat: OilSheet = { perBoard: 50, forward: [{ left: 1, right: 39, loads: 4, from: 0, to: 40 }], reverse: [] }
    expect(oilEdge(flat, 'left')).toBeNull()
  })
})
