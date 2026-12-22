import type { Shot } from '../types'
import { pinsKnockedDown } from '../pins/pins'
import { isFreshRackShot } from '../stats/firstBalls'

// Display mark for one shot, like an alley scoresheet:
// X = strike, / = spare, F = foul, - = gutter/miss, otherwise the count
export function shotMark(shots: Shot[], i: number): string {
  const shot = shots[i]
  if (shot.foul) return 'F'
  const freshRack = isFreshRackShot(shots, i)
  if (shot.pinsAfter === 0) return freshRack ? 'X' : '/'
  const count = pinsKnockedDown(shot.pinsBefore, shot.pinsAfter)
  return count === 0 ? '-' : String(count)
}

// Every ball of a frame: "9 /", "X", "X 9 /"
export const frameMarks = (shots: Shot[]): string => shots.map((_, i) => shotMark(shots, i)).join(' ')
