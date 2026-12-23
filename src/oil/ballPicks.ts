import type { Ball, BallSpec, Hand, Level, OilSheet } from '../types'
import { SHORT_FEET, type Bowler, type Stage } from './lines'
import { findCoverstock } from '../arsenal/coverstocks'
import { layoutKind, layoutStrength, type LayoutKind } from './layoutStrength'
import { oilLength, oilTotals, outsideRatio } from './oil'

// Which balls suit a pattern, in two steps: sort every ball into a category from its cover
// and core numbers, then match the categories to what the oil calls for.
//
// Where the numbers come from:
// - RG and differential ranges: BowlersMart, "The effects of RG and differential".
// - Cover and core for each length and volume: Storm's oil pattern guide.
// - Layouts: Storm's 2LS drilling sheet, in layoutStrength.ts.
// - The length says where to play and the volume says which ball: USBC coaching guide. So
//   volume counts twice as much as length here.
// - Low RG and high differential for heavy oil, the opposite for light: Bowlers Review.
// - Less oil, or mostly forward oil, breaks down faster: Bowlio, Nick the Bowling Coach.
// - Short oil wants low differential: Kegel, "The long and the short of it".
// - No two balls that do the same thing in a bag: National Bowling Academy.
// - Burnt lanes want lower differential, pearls and a finer surface: Storm's strategies page.
// How ties are settled, and how much the bowler counts, is this app's own judgement.
export type BagBall = { ball: Ball; spec?: BallSpec }
export type Cover = 'solid' | 'hybrid' | 'pearl' | 'urethane'
export type Strength = 'weak' | 'medium' | 'strong'
export type Category = {
  rg: Level
  differential: Level
  asymmetrical: boolean
  cover: Strength
  core: Strength          // with the layout counted in
  coreValue: number       // the same on a finer scale, 1 weak to 3 strong
  layout: LayoutKind
}

const STRENGTHS: Strength[] = ['weak', 'medium', 'strong']
const rank = (s: Strength) => STRENGTHS.indexOf(s) + 1          // 1 to 3
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const strength = (n: number) => STRENGTHS[clamp(n, 1, 3) - 1]

// "Solid Urethane" is urethane, so that is looked for first. Many balls carry their cover
// in the name ("Phaze II Pearl"), which helps when the coverstock is blank.
export function coverOf({ spec }: BagBall): Cover | null {
  for (const text of [spec?.coverstock, spec?.name]) {
    const found = (['urethane', 'hybrid', 'pearl', 'solid'] as const).find((c) => text?.toLowerCase().includes(c))
    if (found) return found
  }
  return null
}

export const isPolished = (surface: string) => /polish|power edge|gloss|compound/i.test(surface)
export const gritOf = (surface: string) => Number(/\d{3,5}/.exec(surface)?.[0]) || null

const rgLevel = (rg: number): Level => (rg <= 2.51 ? 'low' : rg <= 2.56 ? 'medium' : 'high')
const diffLevel = (diff: number): Level => (diff <= 0.025 ? 'low' : diff <= 0.046 ? 'medium' : 'high')

// Null when the cover type, RG or differential is missing: sorting would be a guess.
export function categorize(bag: BagBall): Category | null {
  const cover = coverOf(bag)
  const { rg, differential, massBiasDiff = 0 } = bag.spec ?? {}
  if (!cover || rg === undefined || differential === undefined) return null

  // The type sets the cover, then the surface on this very ball moves it a step
  const grit = gritOf(bag.ball.surface)
  const bySurface = isPolished(bag.ball.surface) ? -1 : grit !== null && grit <= 2000 ? 1 : 0
  const byType = { solid: 3, hybrid: 2, pearl: 1, urethane: 1 }[cover]
  // and the material a step at either end of the maker's range: ARC is a pearl, but the
  // strongest cover Storm makes, and Savvy Hook a solid made for control
  const grade = findCoverstock(bag.spec?.coverstock)?.grade ?? 4
  const byMaterial = grade >= 5 ? 1 : grade <= 3 ? -1 : 0

  // Differential is how much the core flares; a high RG spins up later and tames it
  const byDiff = { low: 1, medium: 2, high: 3 }[diffLevel(differential)]
  const undrilled = clamp(byDiff - (rgLevel(rg) === 'high' ? 1 : 0), 1, 3)
  const coreValue = clamp(undrilled + layoutStrength(bag.ball.layout), 1, 3)
  const layout = layoutKind(bag.ball.layout)
  return {
    rg: rgLevel(rg),
    differential: diffLevel(differential),
    asymmetrical: massBiasDiff > 0,
    cover: cover === 'urethane' ? 'weak' : strength(clamp(byType + bySurface, 1, 3) + byMaterial),
    core: strength(undrilled + { mild: -1, benchmark: 0, strong: 1 }[layout]),
    coreValue,
    layout,
  }
}

export type PatternPlay = {
  length: 'short' | 'medium' | 'long'
  volume: 'light' | 'medium' | 'heavy'
  shape: 'flat' | 'some help' | 'forgiving'
  feet: number
  ml: number
  ratio: number | null   // null: dry outside
  pace: 'slow' | 'steady' | 'fast'   // how soon it breaks down
}

export function patternPlay(sheet: OilSheet, hand: Hand): PatternPlay {
  const feet = oilLength(sheet)
  const { total: ml, forward } = oilTotals(sheet)
  const ratio = outsideRatio(sheet, hand)
  const length = feet <= 37 ? 'short' : feet <= 42 ? 'medium' : 'long'
  const volume = ml < 22 ? 'light' : ml <= 26 ? 'medium' : 'heavy'
  const quick = length === 'short' || forward > ml * 0.6 ? 1 : 0
  const pace = (['slow', 'steady', 'fast'] as const)[Math.min(2, { heavy: 0, medium: 1, light: 2 }[volume] + quick)]
  return {
    feet, ml, ratio, length, volume, pace,
    shape: ratio === null || ratio > 8 ? 'forgiving' : ratio < 4 ? 'flat' : 'some help',
  }
}

// What the charts call for, 1 weak to 3 strong
const BY_LENGTH = { short: { cover: 2, core: 1 }, medium: { cover: 2, core: 2 }, long: { cover: 3, core: 3 } }
// A sliding scale through the middle of each range (light 20 mL, medium 24, heavy 28), so
// that one mL either side of a limit doesn't change the ball. It runs past 3 up to 30 mL:
// that much oil needs the strongest ball there is, whatever the length or the bowler
const volumeLevel = (ml: number) => clamp(1 + (ml - 20) / 4, 1, 3.5)
// How much of that is gone once the lanes are burnt: a rule of thumb
const BURNT = 0.75
type Need = { cover: number; core: number }

function needOf(play: PatternPlay, { revRate = 'medium', ballSpeed = 'medium' }: Bowler, stage: Stage): Need {
  // More hand or less speed already hooks the ball, so it needs a little less core
  const bowler = { low: 0.2, medium: 0, high: -0.2 }[revRate] + { low: -0.2, medium: 0, high: 0.2 }[ballSpeed]
  const byLength = BY_LENGTH[play.length]
  // In transition the need stays: the first answer is to move, not to change balls
  const volume = volumeLevel(play.ml) - (stage === 'burnt' ? BURNT : 0)
  return {
    cover: clamp((byLength.cover + 2 * volume) / 3, 1, 3),
    core: clamp((byLength.core + 2 * volume) / 3 + bowler, 1, 3),
  }
}

const LEVELS: Level[] = ['low', 'medium', 'high']
// Heavy oil needs a core that revs up early, light oil one that waits
const rgFor = (ml: number): Level => LEVELS[3 - Math.min(3, Math.round(volumeLevel(ml)))]
// Urethane is made for short patterns, and works on any light oil that isn't long
const takesUrethane = (play: PatternPlay) => play.length === 'short' || (play.volume === 'light' && play.length === 'medium')
const isStrongOil = (play: PatternPlay) => play.length === 'long' || play.volume === 'heavy'

// The needs in the words and numbers printed on a ball
export type IdealSpecs = {
  cover: Strength
  covers: Strength[]        // every one close enough: a pattern can fall between two
  urethane: boolean
  rg: Level
  differential: Level
  differentials: Level[]
  asymmetrical: boolean
}
const CLOSE = 0.6

export function idealSpecs(play: PatternPlay, bowler: Bowler): IdealSpecs {
  const need = needOf(play, bowler, 'fresh')
  return {
    cover: strength(Math.round(need.cover)),
    covers: STRENGTHS.filter((_, i) => Math.abs(i + 1 - need.cover) <= CLOSE),
    urethane: play.length === 'short',
    rg: rgFor(play.ml),
    differential: LEVELS[Math.round(need.core) - 1],
    differentials: LEVELS.filter((_, i) => Math.abs(i + 1 - need.core) <= CLOSE),
    asymmetrical: isStrongOil(play),
  }
}

// Each of a ball's specs against what the pattern asks for: missing it isn't bad, it means
// more or less hook than ideal. Null when the ball can't be sorted.
export type Fit = 'fits' | 'stronger' | 'milder'
export type Fits = { cover: Fit; rg: Fit; differential: Fit; core: Fit }

export function matches(bag: BagBall, ideal: IdealSpecs): Fits | null {
  const category = categorize(bag)
  if (!category) return null
  const compare = <T>(order: T[], own: T, wanted: T[]): Fit =>
    wanted.includes(own) ? 'fits' : order.indexOf(own) > order.indexOf(wanted[wanted.length - 1]) ? 'stronger' : 'milder'
  return {
    cover: ideal.urethane ? (coverOf(bag) === 'urethane' ? 'fits' : 'stronger') : compare(STRENGTHS, category.cover, ideal.covers),
    // A low RG hooks sooner, so it is the strong end. Medium oil suits a low one too.
    rg: compare<Level>(['high', 'medium', 'low'], category.rg, ideal.rg === 'medium' ? ['medium', 'low'] : [ideal.rg]),
    differential: compare(LEVELS, category.differential, ideal.differentials),
    core: category.asymmetrical === ideal.asymmetrical ? 'fits' : category.asymmetrical ? 'stronger' : 'milder',
  }
}

// One order from least to most hook. The cover counts more than the core.
const hookOrder = ({ cover, core }: Need) => cover * 1.5 + core
const needMet = (c: Category): Need => ({ cover: rank(c.cover), core: c.coreValue })

export type Pick = { bag: BagBall; category: Category; hook: number }   // hook: over or under what the pattern calls for
export type Picks = {
  start: Pick | null
  switched: boolean      // start is a different ball from the one that starts on fresh oil
  weaker: Pick[]
  stronger: Pick[]
  extra: Pick[]          // fills the last slots: hooks like another pick, or urethane on longer oil
  rest: Pick[]           // stays home
  unknown: BagBall[]     // no cover type, so it can't be sorted
}

export const DEFAULT_SLOTS = 5

const isUrethane = (p: Pick) => coverOf(p.bag) === 'urethane'

// How far a ball is from what the oil calls for: 0 is a perfect match
function scorer(play: PatternPlay, need: Need, stage: Stage) {
  const burnt = stage === 'burnt'
  // Settles ties between balls of the same strength
  const tie = (p: Pick) => {
    const cover = coverOf(p.bag)
    // A flat pattern punishes a sudden move, so smooth covers come before pearls. On burnt
    // lanes it is the other way round: a solid grabs too soon on the dry front part.
    const sudden = burnt ? (cover === 'solid' ? 0.3 : 0) : play.shape === 'flat' ? (cover === 'pearl' ? 0.3 : cover === 'hybrid' ? 0.15 : 0) : 0
    // Long or heavy oil: an asymmetrical core and a rougher surface. Otherwise symmetrical.
    const strongOil = !burnt && isStrongOil(play)
    const core = p.category.asymmetrical === strongOil ? 0 : 0.1
    const surface = strongOil ? ((isPolished(p.bag.ball.surface) ? 5000 : (gritOf(p.bag.ball.surface) ?? 3000)) / 1000) * 0.01 : 0
    // An early core for heavy oil, a late one for light
    const rg = Math.abs(LEVELS.indexOf(p.category.rg) - LEVELS.indexOf(burnt ? 'high' : rgFor(play.ml))) * 0.05
    return sudden + core + surface + rg
  }
  const misfit = (p: Pick) =>
    play.length === 'short' && !burnt && isUrethane(p)
      ? 0
      : Math.abs(rank(p.category.cover) - need.cover) + Math.abs(p.category.coreValue - need.core) + tie(p)
  return { tie, misfit }
}

// Later in the night: the bag was packed for the fresh oil and stays packed. The stage only
// decides which of those balls to throw now, and which are a step either side of it.
function pickForStage(sheet: OilSheet, hand: Hand, bowler: Bowler, bag: BagBall[], slots: number, stage: Stage): Picks {
  const packed = pickBalls(sheet, hand, bowler, bag, slots)
  if (!packed.start) return packed
  const play = patternPlay(sheet, hand)
  const need = needOf(play, bowler, stage)
  const { misfit } = scorer(play, need, stage)
  const now = (p: Pick): Pick => ({ ...p, hook: hookOrder(needMet(p.category)) - hookOrder(need) })

  const kinds = [packed.start, ...packed.weaker, ...packed.stronger].map(now)
  // Transition: on short oil a step weaker, as pros do, otherwise the same ball
  const next = play.feet <= SHORT_FEET && packed.weaker.length > 0 ? kinds[1] : kinds[0]
  const start = stage === 'burnt' ? kinds.filter((p) => p.hook <= kinds[0].hook).sort((a, b) => misfit(a) - misfit(b))[0] : next
  const byStep = (a: Pick, b: Pick) => Math.abs(a.hook - start.hook) - Math.abs(b.hook - start.hook)
  const others = kinds.filter((p) => p !== start)
  return {
    start,
    switched: start !== kinds[0],
    weaker: others.filter((p) => p.hook < start.hook).sort(byStep),
    stronger: others.filter((p) => p.hook > start.hook).sort(byStep),
    extra: [...others.filter((p) => p.hook === start.hook), ...packed.extra.map(now)],
    rest: packed.rest.map(now),
    unknown: packed.unknown,
  }
}

// The best set of balls to bring when only some fit: the best match first, then in turn a
// step weaker (the oil thins out through the night) and a step stronger, each a different
// category from the others so that every slot adds a reaction.
export function pickBalls(sheet: OilSheet, hand: Hand, bowler: Bowler, bag: BagBall[], slots = DEFAULT_SLOTS, stage: Stage = 'fresh'): Picks {
  if (stage !== 'fresh') return pickForStage(sheet, hand, bowler, bag, slots, stage)
  const play = patternPlay(sheet, hand)
  const need = needOf(play, bowler, 'fresh')
  const unknown = bag.filter((b) => categorize(b) === null)
  const known = bag.flatMap((b): Pick[] => {
    const category = categorize(b)
    return category ? [{ bag: b, category, hook: hookOrder(needMet(category)) - hookOrder(need) }] : []
  })

  const suits = (p: Pick) => takesUrethane(play) || !isUrethane(p)
  const { tie, misfit } = scorer(play, need, 'fresh')
  // The weaker balls are for later in the night, so they are judged for thin oil first, and
  // for this pattern where that leaves two alike
  const thin = scorer(play, need, 'burnt').tie
  const later = (p: Pick) => thin(p) + tie(p) / 2

  const best = known.filter(suits).sort((a, b) => misfit(a) - misfit(b))
  const start = best[0] ?? null
  if (!start) return { start, switched: false, weaker: [], stronger: [], extra: [], rest: known, unknown }

  const same = (a: Pick, b: Pick) => a.category.cover === b.category.cover && a.category.core === b.category.core && isUrethane(a) === isUrethane(b)
  const step = (p: Pick) => Math.abs(p.hook - start.hook)
  const taken = [start]
  const next = (side: -1 | 1) => {
    const settle = side === -1 ? later : tie
    return best
      .filter((p) => (p.hook - start.hook) * side > 0 && !taken.some((t) => same(p, t)))
      .sort((a, b) => step(a) + settle(a) - step(b) - settle(b))[0]
  }

  // A pattern that goes fast gets two weaker balls for every stronger one
  const turns: (-1 | 1)[] = play.pace === 'fast' ? [-1, -1, 1] : [-1, 1]
  for (let turn = 0; taken.length < slots; turn++) {
    const side = turns[turn % turns.length]
    const pick = next(side) ?? next(side === -1 ? 1 : -1)
    if (!pick) break
    taken.push(pick)
  }

  // Slots left over once every different category is in
  const others = [...best, ...known.filter((p) => !suits(p))].filter((p) => !taken.includes(p))
  const extra = others.slice(0, Math.max(0, slots - taken.length))
  const byStep = (a: Pick, b: Pick) => step(a) - step(b)
  return {
    start,
    switched: false,
    weaker: taken.filter((p) => p.hook < start.hook).sort(byStep),
    stronger: taken.filter((p) => p.hook > start.hook).sort(byStep),
    extra,
    rest: others.filter((p) => !extra.includes(p)).sort((a, b) => b.hook - a.hook),
    unknown,
  }
}
