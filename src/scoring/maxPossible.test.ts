import { describe, expect, it } from 'vitest'
import type { Game } from '../types'
import { addFoul, addShot } from '../game/game'
import { maxPossibleScore } from './maxPossible'

const TEN_PIN = 1 << 9
const empty = (): Game => ({ id: 'g', frames: [] })

// Throw balls in order; each frame moves on once complete, like the score screen.
function bowl(...balls: number[]): Game {
  let game = empty()
  let frame = 0
  for (const pinsAfter of balls) {
    game = addShot(game, frame, pinsAfter)
    const shots = game.frames[frame].shots
    const done = frame < 9 && (shots.length === 2 || shots[0].pinsAfter === 0)
    if (done) frame++
  }
  return game
}

describe('maxPossibleScore', () => {
  it('a game not started yet can still be 300', () => {
    expect(maxPossibleScore(empty())).toBe(300)
  })

  it('a first-frame strike keeps 300 alive', () => {
    expect(maxPossibleScore(bowl(0))).toBe(300)
  })

  it('a first ball leaving the 10 pin caps it at 290 (spare, then strikes)', () => {
    expect(maxPossibleScore(bowl(TEN_PIN))).toBe(290)
  })

  it('an open first frame: 9 + 270', () => {
    expect(maxPossibleScore(bowl(TEN_PIN, TEN_PIN))).toBe(279)
  })

  it('strike then a 9 count waiting on the spare ball: 280', () => {
    expect(maxPossibleScore(bowl(0, TEN_PIN))).toBe(280)
  })

  it('first-ball foul: the most left is a spare in that frame', () => {
    expect(maxPossibleScore(addFoul(empty(), 0))).toBe(290)
  })

  it('a finished game is just its score', () => {
    const perfect = bowl(...Array(12).fill(0))
    expect(maxPossibleScore(perfect)).toBe(300)
    const allNines = bowl(...Array(20).fill(TEN_PIN)) // 9 and a miss, every frame
    expect(maxPossibleScore(allNines)).toBe(90)
  })

  it('10th frame after a spare: only the fill ball is left to max', () => {
    // Nine strikes, then 9 and a spare in the 10th, strike fill at best:
    // frames 1-7 = 210, frame 8 = X X 9 = 29, frame 9 = X 9 1 = 20, 10th = 9 1 10 = 20
    const game = bowl(...Array(9).fill(0), TEN_PIN, 0)
    expect(maxPossibleScore(game)).toBe(279)
  })

  it('does not change the game it is given', () => {
    const game = bowl(TEN_PIN)
    const before = JSON.stringify(game)
    maxPossibleScore(game)
    expect(JSON.stringify(game)).toBe(before)
  })
})
