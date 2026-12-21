import { describe, expect, it } from 'vitest'
import type { Frame, Game, Session } from '../types'
import { isGameComplete, isUnfinishedNight } from './unfinished'

const FULL = 1023
const strike: Frame = { shots: [{ pinsBefore: FULL, pinsAfter: 0 }] }
const tenthStrikes: Frame = { shots: [0, 1, 2].map(() => ({ pinsBefore: FULL, pinsAfter: 0 })) }
const perfect: Game = { id: 'p', frames: [...Array(9).fill(strike), tenthStrikes] }
const partial: Game = { id: 'x', frames: [strike, strike] }
const night = (games: Game[]): Session => ({ id: 'n', date: '2026-12-21', type: 'practice', games })

describe('isGameComplete', () => {
  it('a game with a finished 10th frame is complete', () => {
    expect(isGameComplete(perfect)).toBe(true)
  })

  it('a game stopped partway is not complete', () => {
    expect(isGameComplete(partial)).toBe(false)
  })

  it('a 10th frame still waiting on fill balls is not complete', () => {
    const waiting: Game = { id: 'w', frames: [...Array(9).fill(strike), strike] }
    expect(isGameComplete(waiting)).toBe(false)
  })

  it('a game with no shots is not complete', () => {
    expect(isGameComplete({ id: 'e', frames: [] })).toBe(false)
  })
})

describe('isUnfinishedNight', () => {
  it('every game finished: not unfinished', () => {
    expect(isUnfinishedNight(night([perfect, perfect, perfect]))).toBe(false)
  })

  it('any game left partway: unfinished', () => {
    expect(isUnfinishedNight(night([perfect, partial]))).toBe(true)
  })

  it('a night with no games bowled: unfinished', () => {
    expect(isUnfinishedNight(night([]))).toBe(true)
  })
})
