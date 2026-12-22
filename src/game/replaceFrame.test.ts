import { describe, it, expect } from 'vitest'
import type { Game } from '../types'
import { sampleFrame } from '../guest/sampleData'
import { score } from '../scoring/scorer'
import { addFoul, addShot } from './game'
import { gameToRolls } from './gameToRolls'
import { canFixFrame, clearFrame, replaceFrame } from './replaceFrame'

// 'X' strike, '10,/' ten pin then spare, '10,-' ten pin missed (see sampleFrame)
const game = (frames: string): Game => ({ id: 'g', frames: frames.split(' ').map(sampleFrame) })
const shots = (token: string) => sampleFrame(token).shots
const total = (g: Game) => score(gameToRolls(g))

const ALL_SPARES = '10,/ 10,/ 10,/ 10,/ 10,/ 10,/ 10,/ 10,/ 10,/ 10,/,10' // 190

describe('replaceFrame', () => {
  it('spare to strike: the second ball goes, it is not left behind', () => {
    const fixed = replaceFrame(game(ALL_SPARES), 2, shots('X'))
    expect(fixed.frames[2].shots).toEqual([{ pinsBefore: 1023, pinsAfter: 0 }])
  })

  it('strike to open: the frame gains its second ball', () => {
    const fixed = replaceFrame(game('X X X'), 1, shots('7,-'))
    expect(fixed.frames[1].shots).toHaveLength(2)
  })

  it('leaves every other frame alone and never changes the game passed in', () => {
    const before = game(ALL_SPARES)
    const fixed = replaceFrame(before, 2, shots('X'))
    expect(fixed.frames).toHaveLength(10)
    fixed.frames.forEach((f, i) => { if (i !== 2) expect(f).toBe(before.frames[i]) })
    expect(before.frames[2].shots).toHaveLength(2)
  })

  it('the score follows, including the bonus of the frame before', () => {
    // Frame 2's spare bonus goes 9 to 10, frame 3 goes 19 to 20
    expect(total(game(ALL_SPARES))).toBe(190)
    expect(total(replaceFrame(game(ALL_SPARES), 2, shots('X')))).toBe(192)
  })

  it('10th frame: open to spare with a fill ball, and three strikes to open', () => {
    const open = game(ALL_SPARES.replace('10,/,10', '10,-'))
    expect(replaceFrame(open, 9, shots('10,/,X')).frames[9].shots).toHaveLength(3)
    const strikes = game(ALL_SPARES.replace('10,/,10', 'X,X,X'))
    expect(replaceFrame(strikes, 9, shots('10,-')).frames[9].shots).toHaveLength(2)
  })

  it('refuses a half-entered frame', () => {
    expect(() => replaceFrame(game('X X'), 0, shots('7'))).toThrow()
    expect(() => replaceFrame(game(ALL_SPARES), 9, shots('X,X'))).toThrow()
    expect(() => replaceFrame(game('X X'), 0, [])).toThrow()
  })

  it('refuses a frame that is still being bowled, or not reached yet', () => {
    expect(() => replaceFrame(game('X 7'), 1, shots('X'))).toThrow()
    expect(() => replaceFrame(game('X'), 5, shots('X'))).toThrow()
  })
})

describe('canFixFrame', () => {
  it('only finished frames', () => {
    const g = game('X 7,/ 7')
    expect([0, 1, 2, 3].map((i) => canFixFrame(g, i))).toEqual([true, true, false, false])
  })
})

describe('clearFrame', () => {
  it('empties one frame so it can be entered again with the normal shot rules', () => {
    const before = game('X 7,/ X')
    let draft = clearFrame(before, 1)
    expect(draft.frames[1].shots).toEqual([])
    draft = addShot(addFoul(draft, 1), 1, 0) // foul, then all ten: a spare
    const fixed = replaceFrame(before, 1, draft.frames[1].shots)
    expect(fixed.frames[1].shots.map((s) => s.foul)).toEqual([true, undefined])
    expect(before.frames[1].shots).toHaveLength(2)
  })
})
