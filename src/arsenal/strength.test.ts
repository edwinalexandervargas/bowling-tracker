import { describe, expect, it } from 'vitest'
import type { Ball, BallSpec } from '../types'
import { COVERSTOCKS, findCoverstock } from './coverstocks'
import { ballStrength, isControl, rankBalls } from './strength'

const BAG: [name: string, coverstock: string, surface: string, rg: number, diff: number, mb?: number][] = [
  ['Concept', 'ARC Pearl', '1000', 2.61, 0.02],
  ['Bionic', 'NRG Hybrid', '4000', 2.47, 0.05],
  ['Alert', 'HK22 Savvy Hook Solid', '1500', 2.478, 0.037],
  ['Pitch Black 78', 'Stabilyze Solid Urethane', '1000', 2.57, 0.022],
  ['Phaze II', 'TX-16 Solid', '3000', 2.48, 0.051],
  ['Ion Pro Solid', 'TX-16 Solid', '1000', 2.47, 0.035, 0.014],
  ['Ion Pro Pearl', 'NRG Pearl', '2000', 2.47, 0.035, 0.014],
  ['Ion Max Pearl', 'NRG Pearl', '2000', 2.47, 0.055, 0.014],
  ['Ion Max', 'NRG Solid', '2000', 2.47, 0.055, 0.014],
  ['Phaze II Pearl', 'TX-25 Pearl', '2000', 2.48, 0.051],
]
const make = ([name, coverstock, surface, rg, differential, massBiasDiff]: (typeof BAG)[number]) => {
  const spec: BallSpec = { id: `s-${name}`, name, brand: 'Storm', coverstock, rg, differential, massBiasDiff }
  const ball: Ball = { id: name, specId: spec.id, surface, layout: { system: '2ls', pinToPap: 5, psaToPap: 4, pinBuffer: 3 } }
  return { ball, spec }
}
const bag = BAG.map(make)
const of = (name: string) => { const { ball, spec } = bag.find((b) => b.ball.id === name)!; return ballStrength(ball, spec)! }

describe('findCoverstock', () => {
  it('finds every cover in a real bag', () => {
    expect(BAG.map((b) => findCoverstock(b[1])?.name)).toEqual(['ARC', 'NRG', 'HK22 Savvy Hook', 'Stabilyze', 'TX-16', 'TX-16', 'NRG', 'NRG', 'NRG', 'TX-25'])
  })
  it('tells close names apart', () => {
    const names = ['NRG Pro Solid', 'NeX+ Pearl', 'R2S Pearl', 'ReX Pearl', 'HK22C2 - Alpha Premier Solid', 'HK22C² Alpha Premier Solid', 'HK22C - EVO Pearl', 'HK22 - PowerKoil 26 Solid', 'PK-26 Hybrid', 'Savvy Hook 4.0 Solid']
    expect(names.map((n) => findCoverstock(n)?.name)).toEqual(['NRG Pro', 'NeX', 'R2S / R2X', 'ReX / RX', 'HK22C2 Alpha Premier', 'HK22C2 Alpha Premier', 'HK22C', 'HK22 PowerKoil 26 and 27', 'PowerKoil / PK', 'Savvy Hook, no HK22'])
  })
  it('gives up on one it does not know', () => {
    expect([findCoverstock('Mystery Solid'), findCoverstock(undefined)]).toEqual([null, null])
  })
  it('lists each brand strongest first', () => {
    for (const brand of ['Storm', 'Brunswick']) {
      const grades = COVERSTOCKS.filter((c) => c.brand === brand).map((c) => c.grade)
      expect(grades).toEqual([...grades].sort((a, b) => b - a))
    }
  })
})

describe('ballStrength', () => {
  it("the Concept: Storm's strongest cover on one of its weakest cores", () => {
    expect(of('Concept').cover).toBe(Math.max(...BAG.map((b) => of(b[0]).cover)))
    expect(of('Concept').core).toBe(Math.min(...BAG.map((b) => of(b[0]).core)))
  })
  it('the same core hooks less in a pearl', () => {
    expect(of('Ion Max').total).toBeGreaterThan(of('Ion Max Pearl').total)
    expect(of('Ion Pro Solid').total).toBeGreaterThan(of('Ion Pro Pearl').total)
    expect(of('Phaze II').total).toBeGreaterThan(of('Phaze II Pearl').total)
  })
  it('a duller surface is stronger, polish weaker', () => {
    const at = (surface: string) => { const { ball, spec } = make(['Ball', 'NRG Solid', surface, 2.5, 0.04]); return ballStrength(ball, spec)!.cover }
    expect([at('500'), at('2000'), at('3000'), at('4000'), at('Polished')]).toEqual([...new Set([at('500'), at('2000'), at('3000'), at('4000'), at('Polished')])].sort((a, b) => b - a))
  })
  it('stays within 0 and 100, and marks a cover nobody has compared', () => {
    for (const b of BAG) for (const n of [of(b[0]).cover, of(b[0]).core, of(b[0]).total]) { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(100) }
    expect([of('Ion Max').estimated, of('Phaze II Pearl').estimated]).toEqual([false, true])
  })
})

describe('shape', () => {
  it('control balls are smooth, big pearls sharp', () => {
    expect(['Alert', 'Concept', 'Pitch Black 78', 'Ion Pro Solid', 'Ion Max'].map((n) => of(n).shape)).toEqual(Array(5).fill('smooth'))
    expect([of('Bionic').shape, of('Ion Max Pearl').shape, of('Phaze II Pearl').shape]).toEqual(['medium', 'sharp', 'sharp'])
  })
})

it('control balls: smooth, without the big hook', () => {
  expect(BAG.map((b) => b[0]).filter((name) => isControl(of(name)))).toEqual(['Concept', 'Alert', 'Pitch Black 78'])
})

describe('rankBalls', () => {
  const ranked = rankBalls(bag.map((b) => b.ball), bag.map((b) => b.spec)).map((r) => r.ball.id)
  it('the big solid first, the urethane last', () => {
    expect([ranked[0], ranked.at(-1)]).toEqual(['Ion Max', 'Pitch Black 78'])
  })
  // Side by side reviews: Bowling This Month, bowlingballvideos.com, Bowlers Review.
  // They throw balls the way they come out of the box, so this does too.
  it('agrees with what reviewers saw side by side', () => {
    const FACTORY: Record<string, string> = { 'Ion Max': '2000', Bionic: '4000', 'Ion Pro Solid': 'Power Edge polish', 'Phaze II': '3000' }
    const total = (name: string) => { const { ball, spec } = bag.find((b) => b.ball.id === name)!; return ballStrength({ ...ball, surface: FACTORY[name] }, spec)!.total }
    expect(total('Ion Max')).toBeGreaterThan(total('Bionic'))
    expect(total('Bionic')).toBeGreaterThan(total('Ion Pro Solid'))
    expect(total('Phaze II')).toBeGreaterThan(total('Ion Pro Solid'))
  })
  it('sanding the Ion Pro Solid to 1000 brings it level with the Bionic', () => {
    expect(Math.abs(of('Ion Pro Solid').total - of('Bionic').total)).toBeLessThanOrEqual(1)
  })
  it('control balls sit low: the Alert under every big core, just over the Concept and the urethane', () => {
    expect(ranked.slice(-3)).toEqual(['Alert', 'Concept', 'Pitch Black 78'])
  })
  it('a ball missing a spec goes last', () => {
    const { ball } = make(['Mystery', 'NRG', '2000', 2.5, 0.05])
    expect(rankBalls([ball, bag[0].ball], [bag[0].spec]).map((r) => [r.ball.id, r.strength === null])).toEqual([['Concept', false], ['Mystery', true]])
  })
})
