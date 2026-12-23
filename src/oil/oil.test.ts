import { describe, expect, it } from 'vitest'
import type { OilSheet } from '../types'
import { boardVolumes, formatBoard, laneAreas, oilLength, oilTotals, outsideRatio, parseBoard, sheetWarnings } from './oil'
import { roundThree, roundTwo } from './fixtures'

describe('boards', () => {
  it('reads boards the way a sheet prints them, as 1 to 39 from the left', () => {
    expect(['2L', '2R', '20', '20L', '20R', ' 11r '].map(parseBoard)).toEqual([2, 38, 20, 20, 20, 29])
  })

  it('refuses anything that is not a board', () => {
    expect(['', '2', '0L', '21R', 'L2', '2.5L', 'abc'].map(parseBoard)).toEqual(Array(7).fill(null))
  })

  it('prints them back', () => {
    expect([2, 38, 20].map(formatBoard)).toEqual(['2L', '2R', '20'])
  })
})

describe('totals, against what is printed on a real sheet', () => {
  it('forward, reverse and total oil in mL', () => {
    expect(oilTotals(roundThree)).toEqual({ forward: 14.25, reverse: 10.55, total: 24.8 })
  })

  it('oil on each board adds up to the same total', () => {
    const boards = boardVolumes(roundThree)
    expect(boards).toHaveLength(39)
    expect([1, 2, 5, 6, 10, 11, 20].map((b) => boards[b - 1])).toEqual([0, 150, 150, 650, 650, 900, 900])
    expect(boards.reduce((a, b) => a + b, 0)).toBe(24800)
  })

  it('outside to middle ratio, each side', () => {
    expect(outsideRatio(roundThree, 'left')).toBe(2.57)
    expect(outsideRatio(roundThree, 'right')).toBe(2.57)
  })

  it('no ratio when the outside is dry: nothing to divide by', () => {
    const dry: OilSheet = { perBoard: 50, forward: [{ left: 10, right: 30, loads: 2, from: 0, to: 40 }], reverse: [] }
    expect(outsideRatio(dry, 'left')).toBeNull()
  })

  it('length is as far as the machine went, buffing included', () => {
    expect(oilLength(roundThree)).toBe(50)
  })
})

describe('laneAreas, against the lane drawn on two real sheets', () => {
  const oiled = (sheet: OilSheet) => laneAreas(sheet).slice(1)
  // How much is drawn on one spot, thinning aside
  const drawnAt = (sheet: OilSheet, board: number, feet: number) =>
    oiled(sheet).filter((a) => a.left <= board && board <= a.right && a.near <= feet && feet < a.far).reduce((n, a) => n + a.strength, 0)

  it('starts with a film over the whole pattern', () => {
    expect(laneAreas(roundThree)[0]).toEqual({ left: 2, right: 38, near: 0, far: 50, strength: 0, thins: false })
  })
  it('forward oil is carried on to the end of the pattern, thinning out', () => {
    expect(oiled(roundThree).filter((a) => a.thins).map((a) => [a.left, a.near, a.far])).toEqual([[2, 0, 50], [6, 3.9, 50]])
  })
  it('reverse oil is carried back to the foul line', () => {
    expect(oiled(roundThree).filter((a) => !a.thins).map((a) => [a.left, a.near, a.far])).toEqual([[11, 0, 37], [6, 0, 21.5]])
  })
  it('leaves no dry gap between two loads', () => {
    for (let feet = 0; feet < 26; feet++) expect(drawnAt(roundTwo, 20, feet)).toBeGreaterThan(0)
    expect(drawnAt(roundTwo, 20, 6)).toBeGreaterThan(drawnAt(roundTwo, 20, 20))
  })
  it('draws oil dropped before the machine moved', () => {
    expect(drawnAt(roundTwo, 2, 1)).toBeGreaterThan(0)
  })
  it('the fullest board counts as full strength, whatever the volume', () => {
    for (const sheet of [roundTwo, roundThree]) expect(oiled(sheet).filter((a) => a.left <= 20 && a.right >= 20).reduce((n, a) => n + a.strength, 0)).toBeCloseTo(1)
  })
  it('a sheet with only buffing is just the film', () => {
    expect(laneAreas({ perBoard: 50, forward: [{ left: 2, right: 38, loads: 0, from: 0, to: 40 }], reverse: [] })).toHaveLength(1)
  })
})

describe('sheetWarnings', () => {
  it('quiet when the loads match the printed length and volume', () => {
    expect(sheetWarnings(roundThree, { length: 50, volume: 24.8 })).toEqual([])
    expect(sheetWarnings(roundThree, {})).toEqual([])
  })

  it('catches a mistyped load by the total', () => {
    const typo = { ...roundThree, reverse: roundThree.reverse.map((l) => (l.loads === 4 ? { ...l, loads: 1 } : l)) }
    expect(sheetWarnings(typo, { length: 50, volume: 24.8 })).toEqual([
      'These loads add up to 20.45 mL, but the pattern says 24.8 mL. Check the boards and loads.',
    ])
  })

  it('catches a length that disagrees', () => {
    expect(sheetWarnings(roundThree, { length: 41, volume: 24.8 })).toEqual([
      'These loads reach 50 ft, but the pattern says 41 ft.',
    ])
  })

  it('forgives a volume the sheet rounded', () => {
    expect(sheetWarnings(roundThree, { volume: 25 })).toEqual([])
  })
})

it('a second real sheet, whose first load covers no distance, matches its printed numbers', () => {
  const { forward, reverse, total } = oilTotals(roundTwo)
  expect(forward).toBeCloseTo(3.465, 1)
  expect(reverse).toBeCloseTo(3.535, 1)
  expect(total).toBe(7)
  expect(oilLength(roundTwo)).toBe(26)
  expect(outsideRatio(roundTwo, 'left')).toBeCloseTo(1.3, 1)
  expect(outsideRatio(roundTwo, 'right')).toBeCloseTo(1.3, 1)
  expect(laneAreas(roundTwo).every((a) => a.strength >= 0 && a.strength <= 1)).toBe(true)
})
