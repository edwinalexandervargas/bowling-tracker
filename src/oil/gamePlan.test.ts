import { describe, expect, it } from 'vitest'
import type { Ball, BallSpec } from '../types'
import type { BagBall } from './ballPicks'
import { roundThree, roundTwo } from './fixtures'
import { gamePlan, sameOilAround } from './gamePlan'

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
const bowler = { revRate: 'high', ballSpeed: 'low' } as const
const plan = (sheet: typeof roundThree, balls = bag) => gamePlan(sheet, 'left', bowler, balls, 5)!
const told = (p: ReturnType<typeof plan>) => p.steps.map((s) => `${s.kind}: ${s.pick.bag.ball.id}`)

describe('the plan for a long pattern', () => {
  it('start, move, ball down, burnt, and what to do if it never hooks', () => {
    expect(told(plan(roundThree))).toEqual(['start: Ion Pro Solid', 'move: Ion Pro Solid', 'change: Bionic', 'burnt: Ion Pro Pearl', 'stronger: Ion Max'])
  })
  it('the first move is in, with the same ball', () => {
    const [start, move] = plan(roundThree).steps
    expect(move.sameBall).toBe(true)
    expect(move.line.laydown).toBeGreaterThan(start.line.laydown)
  })
})

describe('the plan for a short one', () => {
  it('skips steps that change nothing: the urethane stays in the same spot', () => {
    expect(told(plan(roundTwo))).toEqual(['start: Pitch Black 78', 'burnt: Pitch Black 78', 'stronger: Alert'])
  })
})

describe('any bag', () => {
  it('only uses balls that came along, and never repeats a step', () => {
    for (const sheet of [roundTwo, roundThree]) {
      for (let n = 1; n <= bag.length; n++) {
        const p = plan(sheet, bag.slice(0, n))
        expect(p.steps[0].kind).toBe('start')
        const keys = p.steps.map((s) => `${s.pick.bag.ball.id}/${s.line.laydown}/${s.line.arrows}`)
        keys.slice(1).forEach((k, i) => expect(k).not.toBe(keys[i]))
      }
    }
  })
  it('no plan without a ball that can be sorted', () => {
    expect(gamePlan(roundThree, 'left', bowler, [], 5)).toBeNull()
  })
})

describe('sameOilAround', () => {
  it('finds the boards that play like the target', () => {
    expect(sameOilAround(roundThree, 19, 'left')).toEqual({ from: 11, to: 29 })
    expect(sameOilAround(roundThree, 8, 'right')).toEqual({ from: 6, to: 10 })
    expect(sameOilAround(roundTwo, 4, 'left')).toEqual({ from: 4, to: 4 })
  })
})
