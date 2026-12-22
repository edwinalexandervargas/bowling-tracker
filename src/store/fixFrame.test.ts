import { afterEach, describe, it, expect, vi } from 'vitest'
import { sampleFrame } from '../guest/sampleData'
import { openApp, startNight, STRIKE, TEN_PIN } from '../guest/testEnv'

afterEach(() => vi.unstubAllGlobals())

const OPEN = sampleFrame('10,-').shots

describe('fixFrame', () => {
  it('mid-game: swaps the frame and leaves the next ball where it was', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    for (const ball of [STRIKE, STRIKE, TEN_PIN]) useGameStore.getState().recordShot(ball)
    const { sessions, activeEntry } = useGameStore.getState()

    useGameStore.getState().fixFrame('tonight', sessions[0].games[0].id, 0, OPEN)

    const after = useGameStore.getState()
    expect(after.sessions[0].games[0].frames[0].shots).toEqual(OPEN)
    expect(after.sessions[0].games[0].frames[2].shots).toHaveLength(1)
    expect(after.activeEntry).toEqual(activeEntry)
  })

  it('fixes an earlier game or an older night without touching the live one', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'last-week')
    for (let i = 0; i < 12; i++) useGameStore.getState().recordShot(STRIKE)
    startNight(useGameStore, 'tonight')
    const tonight = useGameStore.getState().sessions[1]
    const gameId = useGameStore.getState().sessions[0].games[0].id

    useGameStore.getState().fixFrame('last-week', gameId, 9, OPEN)

    const after = useGameStore.getState()
    expect(after.sessions[0].games[0].frames[9].shots).toEqual(OPEN)
    expect(after.sessions[1]).toBe(tonight) // same object, so sync has nothing to upload for it
    expect(after.activeEntry?.sessionId).toBe('tonight')
  })

  it('does nothing for a night or game that is gone (deleted on another device)', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    useGameStore.getState().recordShot(STRIKE)
    const { sessions } = useGameStore.getState()

    useGameStore.getState().fixFrame('nope', 'nope', 0, OPEN)
    useGameStore.getState().fixFrame('tonight', 'nope', 0, OPEN)

    expect(useGameStore.getState().sessions).toBe(sessions)
  })
})
