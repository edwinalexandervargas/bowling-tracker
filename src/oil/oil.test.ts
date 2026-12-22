import { describe, expect, it } from 'vitest'
import type { OilSheet } from '../types'
import { boardVolumes, formatBoard, laneAreas, oilLength, oilTotals, outsideRatio, parseBoard, sheetWarnings } from './oil'
import { roundThree } from './fixtures'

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

describe('laneAreas', () => {
  it('a buffed film the whole way, then each load where it went down', () => {
    const areas = laneAreas(roundThree)
    expect(areas[0]).toEqual({ left: 2, right: 38, near: 0, far: 50, strength: 0 })
    expect(areas).toHaveLength(5) // the film and the four passes that carry oil
  })

  it('a reverse pass is measured from the foul line too', () => {
    expect(laneAreas(roundThree)[3]).toMatchObject({ near: 21.5, far: 37, left: 11, right: 29 })
  })

  it('more oil in less distance is stronger, between 0 and 1', () => {
    const [, first, second] = laneAreas(roundThree)
    expect(first.strength).toBeGreaterThan(second.strength)
    expect(laneAreas(roundThree).every((a) => a.strength >= 0 && a.strength <= 1)).toBe(true)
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
