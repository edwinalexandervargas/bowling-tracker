import type { Session } from '../types'

export type Period = 'week' | 'month' | 'year'

const DAYS: Record<Period, number> = { week: 7, month: 30, year: 365 }

// "last 7 days": shown next to the numbers so it's clear what they cover.
export const periodLabel = (period: Period): string => `last ${DAYS[period]} days`

// The nights from the last 7, 30 or 365 days, counted back from this moment
// rather than from midnight. That way a weekly league's last night stays on show
// through league day, until about the time tonight's starts.
export function sessionsInPeriod(sessions: Session[], period: Period, now: Date = new Date()): Session[] {
  const start = new Date(now)
  start.setDate(start.getDate() - DAYS[period]) // same clock time, also across a daylight saving change
  return sessions.filter((s) => new Date(s.date) >= start)
}
