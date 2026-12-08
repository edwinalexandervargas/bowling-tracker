import { afterEach, describe, it, expect, vi } from 'vitest'
import { openApp, startNight, STRIKE, TEN_PIN } from '../guest/testEnv'

afterEach(() => vi.unstubAllGlobals())

describe('deleteSession', () => {
  it('deleting the live night mid-game removes it and ends entry', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    useGameStore.getState().recordShot(STRIKE)
    useGameStore.getState().recordShot(TEN_PIN) // frame 2, ball 1: mid-frame

    useGameStore.getState().deleteSession('tonight')

    const state = useGameStore.getState()
    expect(state.sessions).toEqual([])
    // No active entry means the Score tab falls back to session setup
    expect(state.activeEntry).toBeNull()
  })

  it('deletes the night even when it is on game 2 or 3', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    for (let i = 0; i < 12; i++) useGameStore.getState().recordShot(STRIKE)
    useGameStore.getState().nextGame()
    useGameStore.getState().recordShot(STRIKE)

    useGameStore.getState().deleteSession('tonight')

    expect(useGameStore.getState().sessions).toEqual([])
    expect(useGameStore.getState().activeEntry).toBeNull()
  })

  it('leaves every other night alone', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'last-week')
    useGameStore.getState().endSession()
    startNight(useGameStore, 'tonight')

    useGameStore.getState().deleteSession('tonight')

    expect(useGameStore.getState().sessions.map((s) => s.id)).toEqual(['last-week'])
  })

  it('deleting a night that is not live keeps the live game going', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'last-week')
    useGameStore.getState().endSession()
    startNight(useGameStore, 'tonight')
    const entryBefore = useGameStore.getState().activeEntry

    useGameStore.getState().deleteSession('last-week')

    expect(useGameStore.getState().activeEntry).toEqual(entryBefore)
    expect(useGameStore.getState().sessions.map((s) => s.id)).toEqual(['tonight'])
  })

  it('an unknown id changes nothing', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    const before = useGameStore.getState()

    useGameStore.getState().deleteSession('nope')

    expect(useGameStore.getState().sessions).toBe(before.sessions)
    expect(useGameStore.getState().activeEntry).toBe(before.activeEntry)
  })

  it('a guest can delete the night they are bowling', async () => {
    const app = await openApp()
    app.enterGuest()
    startNight(app.useGameStore, 'guest-night')

    app.useGameStore.getState().deleteSession('guest-night')

    expect(app.useGameStore.getState().sessions.some((s) => s.id === 'guest-night')).toBe(false)
    expect(app.useGameStore.getState().activeEntry).toBeNull()
  })
})
