import { describe, expect, it } from 'vitest'
import type { Frame, Game, Session } from '../types'
import { resumePoint, resumableSession } from './resume'

const FULL = 1023
const strike: Frame = { shots: [{ pinsBefore: FULL, pinsAfter: 0 }] }
const tenth: Frame = { shots: [0, 1, 2].map(() => ({ pinsBefore: FULL, pinsAfter: 0 })) }
const done: Game = { id: 'd', frames: [...Array(9).fill(strike), tenth] }
const partway = (frames: number): Game => ({ id: 'p', frames: Array(frames).fill(strike) })
const night = (id: string, date: string, games: Game[]): Session => ({ id, date, type: 'league', eventName: 'Mega Vegas', games })

describe('resumePoint', () => {
  it('picks up the first unfinished game at its first unfinished frame', () => {
    expect(resumePoint(night('n', '2026-12-21', [done, partway(4)]))).toEqual({ gameIndex: 1, frameIndex: 4 })
  })

  it('mid-frame: stays on that frame for the second ball', () => {
    const open: Game = { id: 'o', frames: [{ shots: [{ pinsBefore: FULL, pinsAfter: 512 }] }] }
    expect(resumePoint(night('n', '2026-12-21', [open]))).toEqual({ gameIndex: 0, frameIndex: 0 })
  })

  it('10th frame waiting on fill balls: stays on the 10th', () => {
    const fill: Game = { id: 'f', frames: [...Array(9).fill(strike), strike] }
    expect(resumePoint(night('n', '2026-12-21', [fill]))).toEqual({ gameIndex: 0, frameIndex: 9 })
  })

  it('a game created but never bowled starts at frame 1', () => {
    expect(resumePoint(night('n', '2026-12-21', [done, { id: 'e', frames: [] }]))).toEqual({ gameIndex: 1, frameIndex: 0 })
  })

  it('every game finished: null (the next game is a new one)', () => {
    expect(resumePoint(night('n', '2026-12-21', [done, done]))).toBeNull()
  })
})

describe('resumableSession', () => {
  const now = new Date('2026-12-21T21:40:00')

  it('no nights: nothing to resume', () => {
    expect(resumableSession([], now)).toBeNull()
  })

  it('the newest night with an unfinished game, even from an earlier day', () => {
    const old = night('old', '2026-12-14T19:00:00', [partway(3)])
    expect(resumableSession([old], now)?.id).toBe('old')
  })

  it('a night bowled today with every game done can still continue (series not closed)', () => {
    const today = night('today', '2026-12-21T19:00:00', [done, done])
    expect(resumableSession([today], now)?.id).toBe('today')
  })

  it('a finished night from another day is not offered', () => {
    expect(resumableSession([night('old', '2026-12-14T19:00:00', [done, done, done])], now)).toBeNull()
  })

  it('only the newest night is offered, whatever order they are stored in', () => {
    const older = night('older', '2026-12-10T19:00:00', [partway(2)])
    const newer = night('newer', '2026-12-21T19:00:00', [partway(5)])
    expect(resumableSession([newer, older], now)?.id).toBe('newer')
    expect(resumableSession([older, newer], now)?.id).toBe('newer')
  })
})
