import { describe, expect, it } from 'vitest'
import type { Session } from '../types'
import { savedLeagueNames } from './savedLeagues'

const league = (eventName: string, date: string): Session => ({ id: date + eventName, date, type: 'league', eventName, games: [] })
const practice = (date: string): Session => ({ id: date, date, type: 'practice', games: [] })

describe('savedLeagueNames', () => {
  it('no nights: no leagues', () => {
    expect(savedLeagueNames([])).toEqual([])
  })

  it('lists each league once, most recently bowled first', () => {
    const sessions = [
      league('Brunswick Sport', '2026-12-01'),
      league('Mega Vegas', '2026-12-10'),
      league('Brunswick Sport', '2026-12-15'),
    ]
    expect(savedLeagueNames(sessions)).toEqual(['Brunswick Sport', 'Mega Vegas'])
  })

  it('treats names that differ only in case or spaces as one league, using the latest spelling', () => {
    const sessions = [league('mega vegas ', '2026-12-01'), league('Mega Vegas', '2026-12-08')]
    expect(savedLeagueNames(sessions)).toEqual(['Mega Vegas'])
  })

  it('ignores practice and tournament nights', () => {
    const tourney: Session = { id: 't', date: '2026-12-20', type: 'tournament', eventName: 'City Champs', games: [] }
    expect(savedLeagueNames([practice('2026-12-19'), tourney, league('Mega Vegas', '2026-12-01')])).toEqual(['Mega Vegas'])
  })

  it('does not depend on the order nights are stored in', () => {
    const a = [league('A', '2026-12-01'), league('B', '2026-12-02')]
    expect(savedLeagueNames(a)).toEqual(savedLeagueNames([...a].reverse()))
  })
})
