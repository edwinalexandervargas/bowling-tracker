import type { Session } from '../types'
import { leagueKey } from '../stats/slices'

// League names for the New session picker: one per league (same key as the
// league pages, so "mega vegas " and "Mega Vegas" are one), spelled as last
// entered, most recently bowled first.
export function savedLeagueNames(sessions: Session[]): string[] {
  const latest = new Map<string, { name: string; date: string }>()
  for (const s of sessions) {
    if (s.type !== 'league') continue
    const key = leagueKey(s.eventName)
    const seen = latest.get(key)
    if (!seen || s.date > seen.date) latest.set(key, { name: s.eventName.trim(), date: s.date })
  }
  return [...latest.values()]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((l) => l.name)
}
