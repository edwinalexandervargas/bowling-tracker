import { describe, it, expect } from 'vitest'
import type { Session } from '../types'
import { sampleData } from '../guest/sampleData'
import { periodLabel, sessionsInPeriod } from './period'

// Tuesday Dec 22 2026, 7:30 PM on this device
const now = new Date(2026, 11, 22, 19, 30)
const night = (id: string, date: Date): Session => ({ id, date: date.toISOString(), type: 'practice', games: [] })
const ids = (sessions: Session[]) => sessions.map((s) => s.id)

describe('sessionsInPeriod', () => {
  it('week keeps the last 7 days, whatever day of the week it is', () => {
    const sessions = [
      night('today', new Date(2026, 11, 22, 19, 0)),
      night('last-thursday', new Date(2026, 11, 17, 19, 0)),
      night('eight-days-ago', new Date(2026, 11, 14, 19, 0)),
    ]
    expect(ids(sessionsInPeriod(sessions, 'week', now))).toEqual(['today', 'last-thursday'])
  })

  it('the edge is a moment, not a date: exactly 7 days ago counts, a minute earlier does not', () => {
    const sessions = [
      night('exactly', new Date(2026, 11, 15, 19, 30)),
      night('minute-earlier', new Date(2026, 11, 15, 19, 29)),
    ]
    expect(ids(sessionsInPeriod(sessions, 'week', now))).toEqual(['exactly'])
  })

  it('on league day, last week still shows until tonight starts at the usual time', () => {
    const lastWeek = night('last-week', new Date(2026, 11, 15, 19, 0))
    expect(ids(sessionsInPeriod([lastWeek], 'week', new Date(2026, 11, 22, 12, 0)))).toEqual(['last-week'])
    expect(ids(sessionsInPeriod([lastWeek], 'week', now))).toEqual([])
  })

  it('month is the last 30 days', () => {
    const sessions = [night('in', new Date(2026, 10, 23)), night('out', new Date(2026, 10, 22))]
    expect(ids(sessionsInPeriod(sessions, 'month', now))).toEqual(['in'])
  })

  it('year is the last 365 days', () => {
    const sessions = [night('in', new Date(2025, 11, 23)), night('out', new Date(2025, 11, 22))]
    expect(ids(sessionsInPeriod(sessions, 'year', now))).toEqual(['in'])
  })

  it('keeps a night dated slightly ahead (another device with a fast clock)', () => {
    expect(ids(sessionsInPeriod([night('ahead', new Date(2026, 11, 22, 19, 35))], 'week', now))).toEqual(['ahead'])
  })

  it('no nights gives no nights', () => {
    expect(sessionsInPeriod([], 'week', now)).toEqual([])
  })
})

describe('periodLabel', () => {
  it('says exactly what each period covers', () => {
    expect(periodLabel('week')).toBe('last 7 days')
    expect(periodLabel('month')).toBe('last 30 days')
    expect(periodLabel('year')).toBe('last 365 days')
  })
})

it("the guest demo has a league night in the week view, so Overview doesn't open empty", () => {
  const arrival = new Date(2026, 11, 22, 19, 30)
  const later = new Date(2026, 11, 22, 21, 30)
  const week = sessionsInPeriod(sampleData(arrival).sessions, 'week', later)
  expect(week.some((s) => s.type === 'league')).toBe(true)
})
