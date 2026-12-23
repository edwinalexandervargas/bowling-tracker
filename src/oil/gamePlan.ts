import type { Pick, Picks } from './ballPicks'
import { coverOf, gritOf } from './ballPicks'
import { ballStrength, type Shape } from '../arsenal/strength'

// What the ball can be doing wrong, and which ball in the bag answers it. Worked out from
// the ball in hand, so it still holds after a change.
// - Hooking early asks for a weaker ball: USBC.
// - Running out before the pins looks like too little ball but is too much: go cleaner, not
//   stronger (National Bowling Academy).
// - A jumpy or uneven reaction asks for a smoother shape rather than less hook alone.
export type Sign = 'early' | 'sharp' | 'uneven' | 'quits' | 'slides'
export const SIGNS: Sign[] = ['early', 'sharp', 'uneven', 'quits', 'slides']
export type Answer = { sign: Sign; to: Pick | null; way: 'down' | 'up' | null }

const SHARPNESS: Record<Shape, number> = { smooth: 0, medium: 1, sharp: 2 }
const sharpness = (p: Pick) => SHARPNESS[ballStrength(p.bag.ball, p.bag.spec)?.shape ?? 'medium']

export const broughtBalls = (p: Picks): Pick[] => [...(p.start ? [p.start] : []), ...p.weaker, ...p.stronger, ...p.extra]

export function answersFor(inHand: Pick, brought: Pick[]): Answer[] {
  const others = brought.filter((p) => p.bag.ball.id !== inHand.bag.ball.id)
  const milder = others.filter((p) => p.hook < inHand.hook)
  const stronger = others.filter((p) => p.hook > inHand.hook)
  // The smallest step that does it: a bigger one skips a ball that might have been right
  const nearest = (balls: Pick[]): Pick | null =>
    [...balls].sort((a, b) => Math.abs(a.hook - inHand.hook) - Math.abs(b.hook - inHand.hook))[0] ?? null

  const smoother = nearest(milder.filter((p) => sharpness(p) <= Math.min(sharpness(inHand), SHARPNESS.smooth)))
  // Urethane that quits needs a ball that saves something for the end, so that one goes up
  // Clean through the front: not a solid, and not sanded rough either
  const isClean = (p: Pick) => ['pearl', 'hybrid'].includes(coverOf(p.bag) ?? '') && (gritOf(p.bag.ball.surface) ?? 3000) >= 2000
  const cleaner = coverOf(inHand.bag) === 'urethane' ? nearest(stronger.filter(isClean)) : nearest(milder.filter(isClean))

  const to: Record<Sign, Pick | null> = {
    early: nearest(milder),
    sharp: smoother ?? nearest(milder),
    uneven: smoother,
    quits: cleaner,
    slides: nearest(stronger),
  }
  return SIGNS.map((sign) => {
    const pick = to[sign]
    return { sign, to: pick, way: pick && (pick.hook < inHand.hook ? 'down' : 'up') }
  })
}
