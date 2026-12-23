import type { Hand, OilSheet } from '../types'
import { pickBalls, patternPlay, type BagBall, type PatternPlay, type Pick } from './ballPicks'
import { suggestLine, type Bowler, type Line, type Stage } from './lines'
import { boardVolumes, oilLength } from './oil'

// The night in order, from everything the lane screen works out: the ball and line to start
// with, then what to do about each thing the ball can start doing. Each step answers what
// the bowler sees, because nobody can tell in advance which game it will happen in.
export type StepKind = 'start' | 'move' | 'change' | 'burnt' | 'stronger'
export type PlanStep = { kind: StepKind; stage: Stage; pick: Pick; line: Line; sameBall: boolean }
export type GamePlan = {
  steps: PlanStep[]
  sameOil: { from: number; to: number }   // boards with the same oil as the target, from the bowler's side
  play: PatternPlay
}

// Boards next to each other that get about as much oil as the target: a miss inside them
// neither hooks back nor holds.
const ABOUT = 0.1
export function sameOilAround(sheet: OilSheet, board: number, hand: Hand): { from: number; to: number } {
  const volumes = hand === 'left' ? boardVolumes(sheet) : boardVolumes(sheet).reverse()
  const target = volumes[board - 1]
  const alike = (b: number) => b >= 1 && b <= volumes.length && Math.abs(volumes[b - 1] - target) <= target * ABOUT
  let from = board
  let to = board
  while (alike(from - 1)) from--
  while (alike(to + 1)) to++
  return { from, to }
}

export function gamePlan(sheet: OilSheet, hand: Hand, bowler: Bowler, bag: BagBall[], slots?: number): GamePlan | null {
  const at = (stage: Stage) => pickBalls(sheet, hand, bowler, bag, slots, stage)
  const fresh = at('fresh')
  if (!fresh.start) return null

  const step = (kind: StepKind, stage: Stage, pick: Pick): PlanStep => ({
    kind, stage, pick,
    line: suggestLine(oilLength(sheet), bowler, pick.hook, stage),
    sameBall: pick.bag === fresh.start!.bag,
  })
  const steps = [step('start', 'fresh', fresh.start)]
  // Nothing to say when a step is what the bowler is already doing
  const add = (next: PlanStep) => {
    const last = steps[steps.length - 1]
    const same = last.pick.bag === next.pick.bag && last.line.arrows === next.line.arrows && last.line.laydown === next.line.laydown
    if (!same) steps.push(next)
  }

  const transition = at('transition')
  add(step('move', 'transition', transition.start!))
  if (transition.weaker[0]) add(step('change', 'transition', transition.weaker[0]))
  add(step('burnt', 'burnt', at('burnt').start!))
  if (fresh.stronger[0]) add(step('stronger', 'fresh', fresh.stronger[0]))

  return { steps, sameOil: sameOilAround(sheet, steps[0].line.arrows, hand), play: patternPlay(sheet, hand) }
}
