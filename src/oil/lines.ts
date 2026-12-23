import type { Hand, Level, OilSheet } from '../types'
import { boardVolumes, BOARDS } from './oil'

// Where to play a pattern: general guidance from rules of thumb, not a simulation.
// Every board here is counted from the bowler's own side (left for a lefty).
export type Line = {
  laydown: number        // where the ball touches down
  arrows: number         // the target, 15 ft down
  breakpoint: number     // the furthest out it gets
  breakpointFeet: number
}
export type Bowler = { revRate?: Level; ballSpeed?: Level }

export const POCKET = 17.5
export const ARROW_FEET = 15
// The rule of 31 says the ball leaves the oil at (length - 31). Past about 47 ft that is
// at or inside the pocket, where nothing can hook back, so it stops just short of it.
const MAX_BREAKPOINT = 16
const MIN_BREAKPOINT = 3

// How many boards the ball can be sent out and still come back.
const REV_BOARDS: Record<Level, number> = { low: 2, medium: 4, high: 6 }
const SPEED_BOARDS: Record<Level, number> = { low: 1, medium: 0, high: -1 }

// How far the oil has gone. The bowler says so: nothing here can know how many people are
// on the pair, where they play or what they throw.
export type Stage = 'fresh' | 'transition' | 'burnt'

// As the track dries out, move in to where the oil still is. How many boards is a rule of
// thumb: the target moves this many per stage, and the feet more to reach the same breakpoint.
const STAGE_MOVES: Record<Stage, number> = { fresh: 0, transition: 1, burnt: 2 }
const LONG_FEET = 42
export const SHORT_FEET = 36

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

// hook: how much stronger (+) or weaker (-) the ball is than the pattern asks for,
// from ballPicks. A stronger ball is played further inside, a weaker one further out.
export function suggestLine(length: number, { revRate = 'medium', ballSpeed = 'medium' }: Bowler, hook = 0, stage: Stage = 'fresh'): Line {
  const breakpoint = clamp(Math.round(length - 31), MIN_BREAKPOINT, MAX_BREAKPOINT)
  const breakpointFeet = clamp(length, 36, 48)

  // How much of that the pattern allows. Short oil is played up the gutter. Long oil is
  // played from inside with a shallow angle. Checked against the pros in proPlays.ts.
  const room = Math.min(1, 1 - ((breakpoint - 10) / 6) * 0.7, (breakpoint - 2) / 5)
  // On short oil pros go weaker in the same spot first, and only move in after that
  const staying = length <= SHORT_FEET && stage === 'transition'
  const moveIn = staying ? 0 : STAGE_MOVES[stage] * (length > LONG_FEET ? 1 : 2)
  const arrows = breakpoint + Math.round((REV_BOARDS[revRate] + SPEED_BOARDS[ballSpeed]) * room) + moveIn
  const laydown = Math.round(arrows + ((arrows - breakpoint) * ARROW_FEET) / (breakpointFeet - ARROW_FEET))

  // The usual 2-and-1 move for the ball: two boards at the foul line, one at the arrows.
  // The breakpoint shifts by as much as the new angle moves it.
  const moves = clamp(Math.round(hook / 1.5), -2, 2)
  const drift = moves * (2 - breakpointFeet / ARROW_FEET)
  const target = Math.max(MIN_BREAKPOINT, arrows + moves)
  return {
    // A weak ball on long oil would end up aimed in at the pocket, and hook past it.
    // Straight is the limit, so the whole line moves out with the ball instead.
    laydown: Math.max(target, laydown + 2 * moves),
    arrows: target,
    breakpoint: Math.min(target, clamp(Math.round(breakpoint + drift), MIN_BREAKPOINT, MAX_BREAKPOINT)),
    breakpointFeet,
  }
}

export type Zone = { from: number; to: number }
export type Zones = { laydown: Zone; arrows: Zone; breakpoint: Zone }

// An exact board would promise more than a rule of thumb can, so the line is shown as
// an area this many boards to each side.
const SPREAD = 2

export function lineZones(line: Line): Zones {
  const zone = (board: number, max = 39): Zone => ({ from: Math.max(1, board - SPREAD), to: Math.min(max, board + SPREAD) })
  return { laydown: zone(line.laydown), arrows: zone(line.arrows), breakpoint: zone(line.breakpoint, Math.floor(POCKET)) }
}

export function shapeName(line: Line): 'Nearly straight' | 'Some angle' | 'Swing it out' {
  const out = line.arrows - line.breakpoint
  return out <= 2 ? 'Nearly straight' : out <= 5 ? 'Some angle' : 'Swing it out'
}

// A board counted from the bowler's side, as 1-39 from the left for drawing.
export const boardAt = (board: number, hand: Hand) => (hand === 'left' ? board : BOARDS + 1 - board)

// Where the oil falls away on the bowler's side: the first board with at least half of
// what the middle gets. Null when there is no drop to warn about.
export function oilEdge(sheet: OilSheet, hand: Hand): { board: number; inside: number; outside: number } | null {
  const volumes = boardVolumes(sheet)
  const mine = hand === 'left' ? volumes : [...volumes].reverse()
  const first = mine.slice(0, 20).findIndex((v) => v > 0 && v >= mine[19] / 2)
  if (first <= 0) return null
  return { board: first + 1, inside: mine[first], outside: mine[first - 1] }
}
