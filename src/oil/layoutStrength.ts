import type { Layout } from '../types'

// How much a drilling adds to or takes from the core, from Storm's 2LS drilling sheet:
// - Pin to PAP sets the flare: the most at 3 3/8", less either way.
// - PSA to PAP sets the response: strongest around 4", calmer either way.
// - Pin to center of grip sets the differential left after drilling: longer is stronger.
// 0 is Storm's benchmark, 5 x 4 x 3 1/2; -1 and 1 are about a full core strength away. How
// much each number counts is this app's own judgement, set so that Storm's six layouts
// come out in Storm's order.
export type LayoutKind = 'mild' | 'benchmark' | 'strong'

const MOST_FLARE = 3.375
const BENCHMARK = { pinToPap: 5, psaToPap: 4, pinToGrip: 3.5 }

const TOLERANCE = 0.25   // inches: a difference this small shouldn't pick the ball

const clamp = (n: number) => Math.max(-1, Math.min(1, n))
const beyondTolerance = (inches: number) => Math.sign(inches) * Math.max(0, Math.abs(inches) - TOLERANCE)

export function layoutStrength(layout: Layout): number {
  const offFlare = (pinToPap: number) => Math.abs(pinToPap - MOST_FLARE)
  const flare = clamp(beyondTolerance(offFlare(BENCHMARK.pinToPap) - offFlare(layout.pinToPap)) / 1.25) / 2
  // Dual angle has no matching second and third number, so only the pin counts
  if (layout.system === 'dual-angle') return flare

  // The third 2LS number is saved as pinBuffer; on Storm's sheet it is pin to center of grip
  const differential = clamp(beyondTolerance(layout.pinBuffer - BENCHMARK.pinToGrip) / 1.25) / 2
  const response = -0.4 * Math.abs(beyondTolerance(layout.psaToPap - BENCHMARK.psaToPap))
  return clamp(flare + differential + response)
}

export function layoutKind(layout: Layout): LayoutKind {
  const strength = layoutStrength(layout)
  return strength <= -0.5 ? 'mild' : strength >= 0.5 ? 'strong' : 'benchmark'
}
