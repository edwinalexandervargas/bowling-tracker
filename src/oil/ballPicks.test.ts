import { describe, expect, it } from 'vitest'
import type { Ball, BallSpec, OilSheet } from '../types'
import { categorize, coverOf, idealSpecs, matches, patternPlay, pickBalls, type BagBall } from './ballPicks'
import { roundThree } from './fixtures'
import type { Stage } from './lines'

let n = 0
const ball = (name: string, coverstock: string | undefined, surface: string, rg?: number, differential?: number, massBiasDiff?: number): BagBall => {
  const id = `b${n++}`
  const spec: BallSpec = { id: `s-${id}`, name, brand: 'Storm', rg, differential, massBiasDiff, coverstock }
  const own: Ball = { id, specId: spec.id, surface, layout: { system: '2ls', pinToPap: 5, psaToPap: 4, pinBuffer: 3 } }
  return { ball: own, spec }
}

// A real ten-ball bag, 15 lb specs
const ionMax = ball('Ion Max', 'NRG Solid', '2000 Abralon', 2.47, 0.055, 0.014)
const phaze = ball('Phaze II', 'TX-16 Solid', '3000 Abralon', 2.48, 0.051)
const ionProSolid = ball('Ion Pro Solid', 'TX-16 Solid', '1000 Abralon', 2.47, 0.035, 0.014)
const alert = ball('Alert', 'HK22 Savvy Hook Solid', '1500 Abralon', 2.478, 0.037)
const bionic = ball('Bionic', 'NRG Hybrid', '4000', 2.47, 0.05)
const ionMaxPearl = ball('Ion Max Pearl', 'NRG Pearl', '2000 Abralon', 2.47, 0.055, 0.014)
const phazePearl = ball('Phaze II Pearl', 'TX-25 Pearl', '2000 Abralon', 2.48, 0.051)
const ionProPearl = ball('Ion Pro Pearl', 'NRG Pearl', '2000 Abralon', 2.47, 0.035, 0.014)
const concept = ball('Concept', 'ARC Pearl', '1000', 2.61, 0.02)
const urethane = ball('Pitch Black 78', 'Stabilyze Solid Urethane', '1000 Abralon', 2.57, 0.022)
const bag = [concept, bionic, alert, urethane, phaze, ionProSolid, ionProPearl, ionMaxPearl, ionMax, phazePearl]

const sheet = (length: number, outside: number, inside = 0): OilSheet => ({
  perBoard: 50,
  forward: [{ left: 2, right: 38, loads: outside, from: 0, to: length }, { left: 10, right: 30, loads: inside, from: 0, to: length - 10 }],
  reverse: [],
})
const names = (balls: { bag: BagBall }[]) => balls.map((b) => b.bag.spec!.name)
const taken = (p: ReturnType<typeof pickBalls>) => [p.start!, ...p.weaker, ...p.stronger, ...p.extra]
const pick = (s: OilSheet, slots = 5, bowler = {}) => pickBalls(s, 'left', bowler, bag, slots)

describe('coverOf', () => {
  it('reads the cover type, and urethane beats solid', () => {
    expect([ionMax, bionic, ionProPearl, urethane].map(coverOf)).toEqual(['solid', 'hybrid', 'pearl', 'urethane'])
  })
  it('falls back to the name of the ball, then gives up', () => {
    expect(coverOf(ball('Phaze II Pearl', undefined, '2000'))).toBe('pearl')
    expect(coverOf(ball('Bionic', undefined, '4000'))).toBeNull()
  })
})

describe('categorize', () => {
  const rg = (value: number) => categorize(ball('Ball', 'Solid', '2000', value, 0.04))!.rg
  const diff = (value: number) => categorize(ball('Ball', 'Solid', '2000', 2.5, value))!.differential
  const cover = (type: string, surface: string) => categorize(ball('Ball', type, surface, 2.5, 0.04))!.cover

  it('RG: low to 2.51, medium to 2.56, high above', () => {
    expect([2.46, 2.51, 2.52, 2.56, 2.57, 2.7].map(rg)).toEqual(['low', 'low', 'medium', 'medium', 'high', 'high'])
  })
  it('differential: low to .025, medium to .046, high above', () => {
    expect([0.01, 0.025, 0.026, 0.046, 0.047, 0.06].map(diff)).toEqual(['low', 'low', 'medium', 'medium', 'high', 'high'])
  })
  it('core: high differential is strong, and a high RG takes it down a step', () => {
    const core = (r: number, d: number) => categorize(ball('Ball', 'Solid', '2000', r, d))!.core
    expect([core(2.47, 0.055), core(2.47, 0.035), core(2.5, 0.02)]).toEqual(['strong', 'medium', 'weak'])
    expect([core(2.58, 0.05), core(2.6, 0.03), core(2.61, 0.02)]).toEqual(['medium', 'weak', 'weak'])
  })
  it('cover: the type first, then the surface on the actual ball', () => {
    expect([cover('Solid', '3000'), cover('Hybrid', '4000'), cover('Pearl', '4000')]).toEqual(['strong', 'medium', 'weak'])
    expect([cover('Solid', '500 Polished'), cover('Hybrid', '1500'), cover('Pearl', '2000'), cover('Pearl', 'Power Edge')]).toEqual(['medium', 'strong', 'medium', 'weak'])
  })
  it('sorts a real bag', () => {
    const kinds = bag.map((b) => { const c = categorize(b)!; return `${b.spec!.name}: ${c.cover}/${c.core}` })
    expect(kinds).toEqual([
      'Concept: strong/weak', 'Bionic: medium/strong', 'Alert: medium/medium', 'Pitch Black 78: weak/weak', 'Phaze II: strong/strong',
      'Ion Pro Solid: strong/medium', 'Ion Pro Pearl: medium/medium', 'Ion Max Pearl: medium/strong', 'Ion Max: strong/strong', 'Phaze II Pearl: medium/strong',
    ])
  })
  it('gives up without a cover type, an RG or a differential, rather than guess', () => {
    expect(categorize(ball('Bionic', undefined, '4000', 2.47, 0.05))).toBeNull()
    expect(categorize(ball('Bionic', 'Hybrid', '4000', undefined, 0.05))).toBeNull()
    expect(categorize(ball('Bionic', 'Hybrid', '4000', 2.47, undefined))).toBeNull()
  })
})

describe('the layout', () => {
  const drilled = (b: BagBall, layout: Ball['layout']): BagBall => ({ ...b, ball: { ...b.ball, layout } })
  const mild = drilled(phaze, { system: '2ls', pinToPap: 5.5, psaToPap: 5, pinBuffer: 2 })
  const strong = drilled(alert, { system: '2ls', pinToPap: 3.5, psaToPap: 4, pinBuffer: 6.5 })

  it('a far-from-benchmark layout moves the core a step', () => {
    expect([categorize(phaze)!.core, categorize(mild)!.core]).toEqual(['strong', 'medium'])
    expect([categorize(alert)!.core, categorize(strong)!.core]).toEqual(['medium', 'strong'])
  })
  it('a small one only settles which of two alike balls hooks more', () => {
    const a = drilled(alert, { system: '2ls', pinToPap: 5, psaToPap: 4, pinBuffer: 3 })
    const b = drilled(alert, { system: '2ls', pinToPap: 5, psaToPap: 4, pinBuffer: 4 })
    expect(categorize(a)!.core).toBe(categorize(b)!.core)
    expect(categorize(b)!.coreValue).toBeGreaterThan(categorize(a)!.coreValue)
  })
})

describe('patternPlay', () => {
  it('names the pattern in plain words', () => {
    expect(patternPlay(roundThree, 'left')).toMatchObject({ length: 'long', volume: 'medium', shape: 'flat' })
    expect(patternPlay(sheet(35, 10), 'left')).toMatchObject({ length: 'short', volume: 'light', shape: 'flat' })
    expect(patternPlay(sheet(40, 2, 19), 'left')).toMatchObject({ length: 'medium', volume: 'medium', shape: 'forgiving' })
  })
})

describe('what starts, by the published charts', () => {
  it('short oil: urethane', () => {
    expect(coverOf(pick(sheet(34, 8, 6)).start!.bag)).toBe('urethane')
  })
  it('medium oil, medium volume: a benchmark, medium on both counts', () => {
    expect(categorize(pick(sheet(40, 2, 19)).start!.bag)).toMatchObject({ cover: 'medium', core: 'medium' })
  })
  it('long and heavy: strong cover, strong asymmetrical core', () => {
    const b = pick(sheet(45, 8, 17)).start!.bag
    expect(categorize(b)).toMatchObject({ cover: 'strong', core: 'strong', asymmetrical: true })
  })
  it('long and flat: a strong cover that is not a pearl', () => {
    const b = pick(roundThree).start!.bag
    expect(coverOf(b)).toBe('solid')
    expect(categorize(b)!.core).not.toBe('weak')
  })
  it('more hand and less speed never asks for a stronger core', () => {
    const rank = { weak: 1, medium: 2, strong: 3 }
    const core = (bowler: object) => rank[categorize(pick(roundThree, 5, bowler).start!.bag)!.core]
    expect(core({ revRate: 'high', ballSpeed: 'low' })).toBeLessThanOrEqual(core({ revRate: 'low', ballSpeed: 'high' }))
  })
})

describe('filling the slots', () => {
  it('five slots, five different kinds of ball', () => {
    const kinds = taken(pick(roundThree)).map((p) => { const c = categorize(p.bag)!; return `${c.cover}/${c.core}` })
    expect(new Set(kinds).size).toBe(5)
  })
  it('takes exactly that many, and never more than there are', () => {
    for (let slots = 1; slots <= bag.length; slots++) {
      expect(taken(pick(roundThree, slots))).toHaveLength(slots)
      expect(pick(roundThree, slots).rest).toHaveLength(bag.length - slots)
    }
    expect(taken(pick(roundThree, 20))).toHaveLength(bag.length)
  })
  it('one more slot adds a ball without swapping any out', () => {
    for (let slots = 1; slots < bag.length; slots++) {
      expect(names(taken(pick(roundThree, slots + 1)))).toEqual(expect.arrayContaining(names(taken(pick(roundThree, slots)))))
    }
  })
  it('with three, one step down and one step up', () => {
    const p = pick(roundThree, 3, { revRate: 'high', ballSpeed: 'low' })
    expect([p.weaker.length, p.stronger.length]).toEqual([1, 1])
  })
  it('urethane goes in last on long oil', () => {
    expect(names(pick(roundThree, bag.length - 1).rest)).toEqual(['Pitch Black 78'])
  })
  it('a ball missing a spec is set aside', () => {
    const mystery = ball('Mystery', undefined, '2000')
    expect(pickBalls(roundThree, 'left', {}, [...bag, mystery]).unknown).toEqual([mystery])
  })
  it('an empty bag has nothing to start with', () => {
    expect(pickBalls(roundThree, 'left', {}, [])).toEqual({ start: null, switched: false, weaker: [], stronger: [], extra: [], rest: [], unknown: [] })
  })
})

describe('as the oil breaks down', () => {
  const bowler = { revRate: 'high', ballSpeed: 'low' } as const
  const at = (stage: Stage, slots = 5, s = roundThree) => pickBalls(s, 'left', bowler, bag, slots, stage)

  it('never repacks: the balls that came along and stayed home are the same all night', () => {
    for (const slots of [1, 3, 5, 7, 10]) {
      const fresh = at('fresh', slots)
      for (const stage of ['transition', 'burnt'] as const) {
        expect(names(taken(at(stage, slots))).sort()).toEqual(names(taken(fresh)).sort())
        expect(names(at(stage, slots).rest)).toEqual(names(fresh.rest))
      }
    }
  })
  it('transition keeps the ball: the first answer is to move', () => {
    expect(at('transition').start!.bag).toBe(at('fresh').start!.bag)
  })
  it('on short oil, transition goes a step weaker, if there is one', () => {
    const short = sheet(35, 6)
    const noUrethane = bag.filter((b) => b !== urethane)
    const at = (stage: Stage, balls: BagBall[]) => pickBalls(short, 'left', bowler, balls, 5, stage)
    const fresh = at('fresh', noUrethane)
    expect(at('transition', noUrethane).start!.bag).toBe((fresh.weaker[0] ?? fresh.start!).bag)
    expect(at('transition', bag).start!.bag).toBe(at('fresh', bag).start!.bag) // urethane is already the weakest
  })
  it('burnt goes to a weaker, cleaner one', () => {
    const { start } = at('burnt')
    expect(names([start!])).toEqual(['Ion Pro Pearl'])
    expect(names(at('burnt').stronger)).toContain('Ion Pro Solid')
  })
  it('every ball is still weaker or stronger than the one in hand', () => {
    const { start, weaker, stronger } = at('burnt')
    expect(weaker.every((p) => p.hook < start!.hook) && stronger.every((p) => p.hook > start!.hook)).toBe(true)
  })
  it('says when it is time to change balls, and when there is nothing to change to', () => {
    expect([at('fresh'), at('transition'), at('burnt'), at('burnt', 1)].map((p) => p.switched)).toEqual([false, false, true, false])
  })
  it('burnt never goes to a stronger ball', () => {
    for (const s of [sheet(40, 5, 4), sheet(40, 8, 9), sheet(40, 10, 13), sheet(45, 8, 9), roundThree]) {
      const hook = (stage: Stage) => { const c = categorize(at(stage, 5, s).start!.bag)!; return { weak: 1, medium: 2, strong: 3 }[c.cover] * 1.5 + c.coreValue }
      expect(hook('burnt')).toBeLessThanOrEqual(hook('fresh'))
    }
  })
  it('with one ball there is nothing to change to', () => {
    expect(at('burnt', 1).start!.bag).toBe(at('fresh', 1).start!.bag)
  })
  it('an empty bag has nothing at any stage', () => {
    expect(pickBalls(roundThree, 'left', {}, [], 5, 'burnt').start).toBeNull()
  })
})

describe('against what the 2026 Tour threw', () => {
  it('medium oil at 40 ft: the Alert, the control ball reviewers call a benchmark', () => {
    expect(names([pick(sheet(40, 8, 9)).start!])).toEqual(['Alert'])
  })
  it('37 ft and under: urethane', () => {
    for (const ft of [35, 37]) expect(names([pick(sheet(ft, 8)).start!]), String(ft)).toEqual(['Pitch Black 78'])
  })
  it('50 ft: an asymmetrical solid first, with the Bionic next', () => {
    const { start, weaker } = pick(roundThree, 5, { revRate: 'high', ballSpeed: 'low' })
    expect([coverOf(start!.bag), start!.category.asymmetrical]).toEqual(['solid', true])
    expect(names(weaker)[0]).toBe('Bionic')
  })
})

describe('the specs a pattern calls for', () => {
  // The same 42 ft pattern with more and more oil: about 16, 24 and 31 mL
  const light = sheet(42, 6, 5), medium = sheet(42, 8, 9), heavy = sheet(42, 10, 12)
  const ideal = (s: OilSheet, bowler = {}) => idealSpecs(patternPlay(s, 'left'), bowler)

  it('more oil calls for more hook: stronger cover, lower RG, higher differential', () => {
    expect([light, medium, heavy].map((s) => ideal(s).cover)).toEqual(['weak', 'medium', 'strong'])
    expect([light, medium, heavy].map((s) => ideal(s).differential)).toEqual(['low', 'medium', 'high'])
    expect([light, medium, heavy].map((s) => ideal(s).rg)).toEqual(['high', 'medium', 'low'])
  })
  it('and the ball it starts with gets stronger too', () => {
    const hook = (s: OilSheet) => { const c = categorize(pick(s).start!.bag)!; return { weak: 1, medium: 2, strong: 3 }[c.cover] * 1.5 + c.coreValue }
    expect(hook(medium)).toBeGreaterThan(hook(light))
    expect(hook(heavy)).toBeGreaterThan(hook(medium))
  })
  it('light oil on a medium length can take urethane too, long oil never', () => {
    expect(names([pick(light).start!])).toEqual(['Pitch Black 78'])
    expect(coverOf(pick(sheet(46, 6, 5)).start!.bag)).not.toBe('urethane')
  })
  it('30 mL and up asks for the strongest, even with a lot of hand', () => {
    const bowler = { revRate: 'high', ballSpeed: 'low' } as const
    expect(ideal(heavy, bowler)).toMatchObject({ cover: 'strong', rg: 'low', differential: 'high' })
    expect(names([pick(heavy, 5, bowler).start!])).toEqual(['Ion Max'])
  })
  it('short oil asks for urethane, whatever the volume', () => {
    expect([ideal(sheet(35, 5)).urethane, ideal(sheet(35, 16)).urethane, ideal(medium).urethane]).toEqual([true, true, false])
  })
  it('one mL more never flips the ideal by more than a step', () => {
    const level = { weak: 1, medium: 2, strong: 3 }
    for (let loads = 1; loads < 20; loads++) {
      expect(Math.abs(level[ideal(sheet(42, loads + 1)).cover] - level[ideal(sheet(42, loads)).cover])).toBeLessThanOrEqual(1)
    }
  })
  it('a pattern between two strengths accepts both', () => {
    const ideal3 = ideal(roundThree, { revRate: 'high', ballSpeed: 'low' })
    expect(ideal3.covers).toEqual(['medium', 'strong'])
    expect(matches(ionProSolid, ideal3)).toEqual({ cover: 'fits', rg: 'fits', differential: 'fits', core: 'fits' })
  })
  it('says which way a ball misses', () => {
    const ideal3 = ideal(roundThree, { revRate: 'high', ballSpeed: 'low' })
    expect(matches(ionMax, ideal3)).toEqual({ cover: 'fits', rg: 'fits', differential: 'stronger', core: 'fits' })
    expect(matches(ionMax, ideal(sheet(35, 5)))).toEqual({ cover: 'stronger', rg: 'stronger', differential: 'stronger', core: 'stronger' })
  })
  it('checks a ball against it, spec by spec', () => {
    expect(matches(ionMax, ideal(heavy))).toEqual({ cover: 'fits', rg: 'fits', differential: 'fits', core: 'fits' })
    expect(matches(concept, ideal(heavy))).toEqual({ cover: 'fits', rg: 'milder', differential: 'milder', core: 'milder' })
    expect(matches(urethane, ideal(sheet(35, 5)))).toMatchObject({ cover: 'fits', rg: 'fits', differential: 'fits' })
  })
})

describe('how fast it breaks down', () => {
  const pace = (s: OilSheet) => patternPlay(s, 'left').pace
  it('less oil goes faster, and so does a short pattern', () => {
    expect([sheet(42, 6, 5), sheet(42, 8, 9), sheet(42, 10, 12)].map((s) => pace({ ...s, reverse: s.forward, perBoard: 25 }))).toEqual(['fast', 'steady', 'slow'])
    expect(pace({ ...sheet(35, 9, 7), reverse: sheet(35, 9, 7).forward, perBoard: 25 })).toBe('fast')
  })
  it('mostly forward oil goes faster', () => {
    expect(pace(sheet(42, 8, 9))).toBe('fast')
  })
  it('a fast one packs more weaker balls', () => {
    const bagFor = (s: OilSheet) => pick(s, 4)
    const even = { ...sheet(42, 8, 9), perBoard: 25, reverse: sheet(42, 8, 9).forward }
    expect(bagFor(sheet(42, 8, 9)).weaker.length).toBeGreaterThanOrEqual(bagFor(even).weaker.length)
  })
})
