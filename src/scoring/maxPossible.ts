import type { Game } from '../types'
import { addShot } from '../game/game'
import { gameToRolls } from '../game/gameToRolls'
import { isFrameComplete } from './frame'
import { score } from './scorer'

// The best this game can still finish with: every ball from here on knocks down
// everything standing (the spare if a frame is open, strikes after that), then
// the finished game is scored by the normal engine, so no bonus math lives here.
export function maxPossibleScore(game: Game): number {
  let best = game
  for (let frame = 0; frame < 10; frame++) {
    while (!isFrameComplete(best.frames[frame]?.shots ?? [], frame)) {
      best = addShot(best, frame, 0) // addShot never mutates, so the real game is untouched
    }
  }
  return score(gameToRolls(best))
}
