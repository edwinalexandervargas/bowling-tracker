import type { Ball, BallSpec } from '../types'
import { coverOf, gritOf, isPolished, type Cover } from '../oil/ballPicks'
import { findCoverstock } from './coverstocks'

// How much a ball can hook, out of 100, from its cover, surface, RG and differential.
// Meant for ranking one bag, not for comparing with ratings from anywhere else. The weights
// are set so that balls reviewers threw side by side come out in the order they reported.
//
// shape is a separate question: how the ball turns, not how much. A control ball can grip
// well and still hook smoothly.
export type Shape = 'smooth' | 'medium' | 'sharp'
export type BallStrength = { cover: number; core: number; total: number; shape: Shape; estimated: boolean }

const COVER_SHARE = 0.5
const TYPE = { solid: 0.5, hybrid: 0, pearl: -0.5, urethane: 0 }
const PLAIN_GRADE = 3        // a cover that isn't in the list

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const outOf100 = (grade: number) => Math.round(grade * 20)

function surfaceStep(surface: string): number {
  if (isPolished(surface)) return -0.25
  const grit = gritOf(surface) ?? 3000
  return grit <= 1000 ? 0.25 : grit <= 2000 ? 0.125 : grit < 4000 ? 0 : -0.125
}

// A pearl or a shiny surface saves its move for the end; a dull solid or a core with little
// flare spreads it out.
function shapeOf(type: Cover, surface: string, differential: number): Shape {
  const grit = gritOf(surface) ?? 3000
  const sharp =
    { urethane: -1, solid: 0, hybrid: 1, pearl: 2 }[type] +
    (isPolished(surface) ? 1 : grit <= 1000 ? -0.5 : grit >= 4000 ? 0.5 : 0) +
    (differential <= 0.025 ? -1 : differential >= 0.047 ? 0.5 : 0)
  return sharp <= 0.5 ? 'smooth' : sharp <= 2 ? 'medium' : 'sharp'
}

// Null when the cover type, RG or differential is missing.
export function ballStrength(ball: Ball, spec: BallSpec | undefined): BallStrength | null {
  const type = coverOf({ ball, spec })
  if (!type || spec?.rg === undefined || spec.differential === undefined) return null
  const stock = findCoverstock(spec.coverstock)
  const cover = clamp((type === 'urethane' ? 1 : (stock?.grade ?? PLAIN_GRADE)) + TYPE[type] + surfaceStep(ball.surface), 0, 5)
  // Within USBC's limits: differential up to .060, RG from 2.46 to 2.80. Differential is how
  // much it can hook, RG only how soon, so differential counts three times as much.
  const flare = clamp((spec.differential - 0.01) / 0.05, 0, 1)
  const early = clamp((2.65 - spec.rg) / 0.19, 0, 1)
  const core = clamp(1 + 4 * (0.75 * flare + 0.25 * early) + (spec.massBiasDiff ? 0.25 : 0), 0, 5)
  return {
    cover: outOf100(cover),
    core: outOf100(core),
    total: outOf100(cover * COVER_SHARE + core * (1 - COVER_SHARE)),
    shape: shapeOf(type, ball.surface, spec.differential),
    estimated: !stock || !!stock.estimated,
  }
}

// Smooth alone isn't control: a big solid is smooth too, with far more hook to manage
export const isControl = ({ shape, total }: BallStrength) => shape === 'smooth' && total < 75

export type RankedBall = { ball: Ball; spec?: BallSpec; strength: BallStrength | null }

// Strongest first; balls missing a spec go last, in the order they were added.
export function rankBalls(balls: Ball[], specs: BallSpec[]): RankedBall[] {
  return balls
    .map((ball) => {
      const spec = specs.find((s) => s.id === ball.specId)
      return { ball, spec, strength: ballStrength(ball, spec) }
    })
    .sort((a, b) => (b.strength?.total ?? -1) - (a.strength?.total ?? -1))
}
