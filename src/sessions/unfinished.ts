import type { Game, Session } from '../types'
import { isFrameComplete } from '../scoring/frame'

// A game is done once its 10th frame is complete (fill balls included).
export function isGameComplete(game: Game): boolean {
  return isFrameComplete(game.frames[9]?.shots ?? [], 9)
}

// A night left behind partway: a game that was never finished, or no games at all.
// Entry can't be resumed once the night is no longer the live one, so the screen
// offers to delete it.
export function isUnfinishedNight(session: Session): boolean {
  return session.games.length === 0 || session.games.some((g) => !isGameComplete(g))
}
