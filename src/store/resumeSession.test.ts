import { afterEach, describe, it, expect, vi } from 'vitest'
import { openApp, startNight, STRIKE, TEN_PIN } from '../guest/testEnv'

afterEach(() => vi.unstubAllGlobals())

describe('resumeSession', () => {
  it('after entry is lost (signed out and back in), picks up the same game and frame', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    useGameStore.getState().recordShot(STRIKE)
    useGameStore.getState().recordShot(TEN_PIN) // frame 2, ball 1
    useGameStore.setState({ activeEntry: null }) // what losing the live night looks like

    useGameStore.getState().resumeSession('tonight')

    expect(useGameStore.getState().activeEntry).toEqual({ sessionId: 'tonight', gameIndex: 0, frameIndex: 1 })
    // the next ball lands in the same game, nothing new is created
    useGameStore.getState().recordShot(STRIKE)
    const games = useGameStore.getState().sessions[0].games
    expect(games).toHaveLength(1)
    expect(games[0].frames[1].shots).toHaveLength(2)
  })

  it('every game finished: continuing starts the next game in that night', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    for (let i = 0; i < 12; i++) useGameStore.getState().recordShot(STRIKE)
    useGameStore.getState().endSession()

    useGameStore.getState().resumeSession('tonight')

    expect(useGameStore.getState().sessions[0].games).toHaveLength(2)
    expect(useGameStore.getState().activeEntry).toEqual({ sessionId: 'tonight', gameIndex: 1, frameIndex: 0 })
  })

  it('continues an older night even when a newer one exists', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'last-week')
    useGameStore.getState().recordShot(TEN_PIN)
    useGameStore.getState().endSession()
    startNight(useGameStore, 'tonight')
    useGameStore.getState().endSession()

    useGameStore.getState().resumeSession('last-week')

    expect(useGameStore.getState().activeEntry).toEqual({ sessionId: 'last-week', gameIndex: 0, frameIndex: 0 })
    expect(useGameStore.getState().sessions.find((s) => s.id === 'last-week')!.games).toHaveLength(1)
  })

  it('an unknown night does nothing', async () => {
    const { useGameStore } = await openApp()
    useGameStore.getState().resumeSession('nope')
    expect(useGameStore.getState().activeEntry).toBeNull()
  })
})
