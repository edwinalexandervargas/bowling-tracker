import type { Game, Shot } from '../types'
import { isFrameComplete } from '../scoring/frame'

// Fixing a wrong tap in an earlier frame: enter the whole frame again, then swap it in.
// Each ball depends on the one before it, so changing a single ball could leave the
// next one impossible. A whole frame built with addShot never can.

// Only finished frames. The one being bowled is what "Undo last shot" is for.
export const canFixFrame = (game: Game, frameIndex: number): boolean =>
  isFrameComplete(game.frames[frameIndex]?.shots ?? [], frameIndex)

const withShots = (game: Game, frameIndex: number, shots: Shot[]): Game => ({
  ...game,
  frames: game.frames.map((f, i) => (i === frameIndex ? { ...f, shots } : f)),
})

// A copy with one frame empty, to enter it again with addShot / addFoul.
// Don't score it: the rolls after the gap would count toward the wrong frames.
export const clearFrame = (game: Game, frameIndex: number): Game => withShots(game, frameIndex, [])

// Swaps in the new frame. A finished frame replaces a finished frame, so which
// frame and ball come next in the game never changes.
export function replaceFrame(game: Game, frameIndex: number, shots: Shot[]): Game {
  if (!canFixFrame(game, frameIndex)) throw new Error(`Frame ${frameIndex + 1} isn't finished yet`)
  if (!isFrameComplete(shots, frameIndex)) throw new Error(`Frame ${frameIndex + 1} needs every ball entered`)
  return withShots(game, frameIndex, shots)
}
