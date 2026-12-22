import type { Session } from '../types'
import { isFrameComplete } from '../scoring/frame'
import { isGameComplete, isUnfinishedNight } from './unfinished'

export type ResumePoint = { gameIndex: number; frameIndex: number }

// Where entry picks up on a night: the first unfinished game, at its first
// unfinished frame. Null when every game is finished (continuing starts a new game).
export function resumePoint(session: Session): ResumePoint | null {
  const gameIndex = session.games.findIndex((g) => !isGameComplete(g))
  if (gameIndex === -1) return null
  const frames = session.games[gameIndex].frames
  let frameIndex = 0
  while (frameIndex < 9 && isFrameComplete(frames[frameIndex]?.shots ?? [], frameIndex)) frameIndex++
  return { gameIndex, frameIndex }
}

// The night the Score tab offers to continue when nothing is being entered:
// the newest night, if it has an unfinished game or was bowled today (a series
// that was never ended). Which night is "live" isn't synced, so after signing
// out and back in this is how a night in progress is found again.
export function resumableSession(sessions: Session[], now: Date): Session | null {
  const newest = sessions.reduce<Session | null>(
    (best, s) => (!best || new Date(s.date).getTime() > new Date(best.date).getTime() ? s : best),
    null,
  )
  if (!newest) return null
  const today = new Date(newest.date).toDateString() === now.toDateString()
  return isUnfinishedNight(newest) || today ? newest : null
}
