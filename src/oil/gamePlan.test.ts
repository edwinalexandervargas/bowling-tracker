import { describe, expect, it } from 'vitest'
import type { Ball, BallSpec, OilSheet } from '../types'
import { pickBalls, type BagBall } from './ballPicks'
import { roundThree, roundTwo } from './fixtures'
import { answersFor, broughtBalls } from './gamePlan'

const ball = (name: string, coverstock: string, surface: string, rg: number, differential: number, massBiasDiff?: number): BagBall => {
  const spec: BallSpec = { id: `s-${name}`, name, brand: 'Storm', coverstock, rg, differential, massBiasDiff }
  const own: Ball = { id: name, specId: spec.id, surface, layout: { system: '2ls', pinToPap: 5, psaToPap: 4, pinBuffer: 3.5 } }
  return { ball: own, spec }
}
const bag = [
  ball('Concept', 'ARC Pearl', '1000', 2.61, 0.02),
  ball('Bionic', 'NRG Hybrid', '4000', 2.47, 0.05),
  ball('Alert', 'HK22 Savvy Hook Solid', '1500', 2.478, 0.037),
  ball('Pitch Black 78', 'Stabilyze Solid Urethane', '1000', 2.57, 0.022),
  ball('Ion Pro Solid', 'TX-16 Solid', '1000', 2.47, 0.035, 0.014),
  ball('Ion Pro Pearl', 'NRG Pearl', '2000', 2.47, 0.035, 0.014),
  ball('Ion Max', 'NRG Solid', '2000', 2.47, 0.055, 0.014),
]
const answers = (sheet: OilSheet, inHand: string, slots = 5) => {
  const brought = broughtBalls(pickBalls(sheet, 'left', { revRate: 'high', ballSpeed: 'low' }, bag, slots))
  const hand = brought.find((p) => p.bag.ball.id === inHand)!
  return Object.fromEntries(answersFor(hand, brought).map((a) => [a.sign, a.to && `${a.way} to ${a.to.bag.ball.id}`]))
}

describe('on long oil', () => {
  it('from the starting ball: down when it hooks too much, up when it slides', () => {
    expect(answers(roundThree, 'Ion Pro Solid')).toEqual({
      early: 'down to Bionic', sharp: 'down to Concept', uneven: 'down to Concept', quits: 'down to Bionic', slides: 'up to Ion Max',
    })
  })
  it('follows the ball in hand after a change', () => {
    expect(answers(roundThree, 'Bionic')).toEqual({
      early: 'down to Concept', sharp: 'down to Concept', uneven: 'down to Concept', quits: 'down to Ion Pro Pearl', slides: 'up to Ion Pro Solid',
    })
  })
  it('the strongest has nothing above it, the mildest nothing below', () => {
    expect(answers(roundThree, 'Ion Max').slides).toBeNull()
    expect(answers(roundThree, 'Ion Pro Pearl')).toMatchObject({ early: null, sharp: null, uneven: null, quits: null })
  })
})

describe('on short oil', () => {
  it('urethane that slides goes up a step, and one that quits goes to a cleaner reactive', () => {
    expect(answers(roundTwo, 'Pitch Black 78')).toEqual({ early: null, sharp: null, uneven: null, slides: 'up to Alert', quits: 'up to Bionic' })
  })
})

it('never sends anyone to the ball in hand or to one left at home', () => {
  for (const sheet of [roundTwo, roundThree]) {
    for (const slots of [1, 3, 5, 7]) {
      const brought = broughtBalls(pickBalls(sheet, 'left', {}, bag, slots))
      for (const hand of brought) for (const { to } of answersFor(hand, brought)) {
        if (to) { expect(to.bag).not.toBe(hand.bag); expect(brought).toContain(to) }
      }
    }
  }
})
