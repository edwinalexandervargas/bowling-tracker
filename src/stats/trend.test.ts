import { describe, expect, it } from 'vitest'
import type { Frame, Game, Session } from '../types'
import { trend } from './trend'

const FULL = 1023
const strike = (): Frame => ({ shots: [{ pinsBefore: FULL, pinsAfter: 0 }] })
const nine = (): Frame => ({ shots: [{ pinsBefore: FULL, pinsAfter: 512 }, { pinsBefore: 512, pinsAfter: 512 }] })
const game = (frames: Frame[]): Game => ({ id: crypto.randomUUID(), frames })

const ninety = () => game(Array.from({ length: 10 }, nine))
const perfect = () => game([...Array.from({ length: 9 }, strike), { shots: [...strike().shots, ...strike().shots, ...strike().shots] }])
const unfinished = () => game([strike()])

const night = (date: string, games: Game[]): Session => ({ id: date, date, type: 'league', eventName: 'Thu', games })
const values = (t: ReturnType<typeof trend>) => t.dots.map((d) => d.value)

describe('trend by game', () => {
  it('one dot per finished game, oldest night first, numbered within its night', () => {
    const t = trend([night('2026-12-14', [perfect()]), night('2026-12-07', [ninety(), unfinished(), perfect()])], 'game')
    expect(t.by).toBe('game')
    expect(values(t)).toEqual([90, 300, 300])
    expect(t.dots.map((d) => [d.date, d.gameNumber])).toEqual([['2026-12-07', 1], ['2026-12-07', 3], ['2026-12-14', 1]])
  })
})

describe('trend by night', () => {
  it("one dot per night at that night's average, rounded down like league averages", () => {
    const t = trend([night('2026-12-14', [perfect(), perfect(), ninety()]), night('2026-12-07', [ninety(), ninety(), ninety()])], 'night')
    expect(t.by).toBe('night')
    expect(values(t)).toEqual([90, 230])
    expect(t.dots[1].scores).toEqual([300, 300, 90])
    expect(trend([night('1', [ninety(), ninety()]), night('2', [ninety(), ninety(), game([...Array.from({ length: 9 }, nine), { shots: [{ pinsBefore: FULL, pinsAfter: 1 }, { pinsBefore: 1, pinsAfter: 0 }, { pinsBefore: FULL, pinsAfter: 512 }] }])])], 'night').dots[1].value).toBe(93)
  })

  it('leaves out unfinished games, and nights with nothing finished', () => {
    const t = trend([night('1', [ninety(), unfinished()]), night('2', [unfinished()]), night('3', []), night('4', [perfect()])], 'night')
    expect(values(t)).toEqual([90, 300])
  })

  // One night is one dot, which is no trend: its games still say something.
  it('falls back to games when only one night has been bowled', () => {
    const t = trend([night('1', [ninety(), perfect(), ninety()]), night('2', [unfinished()])], 'night')
    expect(t.by).toBe('game')
    expect(values(t)).toEqual([90, 300, 90])
  })
})

it('nothing bowled: no dots', () => {
  expect(trend([], 'game').dots).toEqual([])
  expect(trend([], 'night').dots).toEqual([])
})
