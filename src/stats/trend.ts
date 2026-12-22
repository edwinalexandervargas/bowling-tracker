import type { Session } from '../types'
import { gameScore } from './stats'

export type TrendBy = 'game' | 'night'
export type TrendDot = {
  value: number        // the game's score, or the night's average
  date: string
  scores: number[]     // the finished games behind it
  gameNumber?: number  // which game of the night, when it is a single game
}
export type Trend = { by: TrendBy; dots: TrendDot[] }

// What the trend chart plots, oldest first. By game suits a week; over a month or
// more the games crowd together, and a night's average shows the direction better.
export function trend(sessions: Session[], by: TrendBy): Trend {
  const oldestFirst = [...sessions].sort((a, b) => a.date.localeCompare(b.date))

  const games = oldestFirst.map((s) =>
    s.games.flatMap((g, i): TrendDot[] => {
      const score = gameScore(g)
      return score === null ? [] : [{ value: score, date: s.date, scores: [score], gameNumber: i + 1 }]
    }),
  )
  const played = games.filter((night) => night.length > 0)
  // A single night is a single dot, which is no trend, so show its games instead
  if (by === 'game' || played.length < 2) return { by: 'game', dots: played.flat() }

  return {
    by: 'night',
    dots: played.map((night) => {
      const scores = night.map((g) => g.value)
      return { value: Math.floor(scores.reduce((a, b) => a + b, 0) / scores.length), date: night[0].date, scores }
    }),
  }
}
