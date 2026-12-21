import type { Frame, Game } from '../types'

// One entry per first ball thrown at a fresh rack. This includes 10th-frame
// fill balls after a strike or spare, so a perfect game has 12 entries.
export type FirstBall = {
  frameIndex: number
  leave: number           // pins standing after the shot (0 = strike)
  converted?: boolean     // leave picked up? undefined for strikes, or if the second ball isn't thrown yet
}

// Is shots[i] thrown at a fresh rack? True for the frame's first shot, or a
// 10th-frame shot after the deck was cleared. "All ten standing" isn't enough:
// after a gutter ball the next shot also starts at a full rack, but it's a spare attempt.
export function isFreshRackShot(shots: Frame['shots'], i: number): boolean {
  return i === 0 || shots[i - 1]?.pinsAfter === 0
}

// First balls of a single frame (more than one only in the 10th).
export function frameFirstBalls(frame: Frame, frameIndex: number): FirstBall[] {
  const result: FirstBall[] = []
  frame.shots.forEach((shot, i) => {
    if (!isFreshRackShot(frame.shots, i)) return // a spare attempt

    const entry: FirstBall = { frameIndex, leave: shot.pinsAfter }
    const next = frame.shots[i + 1]
    // A spare attempt is the next shot in the same frame at this leave.
    if (shot.pinsAfter !== 0 && next) entry.converted = next.pinsAfter === 0
    result.push(entry)
  })
  return result
}

export function firstBalls(game: Game): FirstBall[] {
  return game.frames.flatMap((frame, i) => frameFirstBalls(frame, i))
}
