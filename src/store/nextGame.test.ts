import { afterEach, describe, it, expect, vi } from 'vitest'
import { openApp, startNight, STRIKE } from '../guest/testEnv'

afterEach(() => vi.unstubAllGlobals())

describe('nextGame', () => {
  it('adds the next game to the night being bowled', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    for (let i = 0; i < 12; i++) useGameStore.getState().recordShot(STRIKE)

    useGameStore.getState().nextGame()

    expect(useGameStore.getState().sessions[0].games).toHaveLength(2)
    expect(useGameStore.getState().activeEntry).toEqual({ sessionId: 'tonight', gameIndex: 1, frameIndex: 0 })
  })

  it('stays on a continued older night, not the last night in the list', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'last-week')
    useGameStore.getState().recordShot(STRIKE)
    useGameStore.getState().endSession()
    startNight(useGameStore, 'tonight')
    useGameStore.getState().endSession()

    useGameStore.getState().resumeSession('last-week')
    for (let i = 0; i < 11; i++) useGameStore.getState().recordShot(STRIKE)
    useGameStore.getState().nextGame()

    const { sessions, activeEntry } = useGameStore.getState()
    expect(activeEntry).toEqual({ sessionId: 'last-week', gameIndex: 1, frameIndex: 0 })
    expect(sessions.find((s) => s.id === 'last-week')!.games).toHaveLength(2)
    expect(sessions.find((s) => s.id === 'tonight')!.games).toHaveLength(1)
  })

  it('does nothing when no night is being bowled', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    useGameStore.getState().endSession()

    useGameStore.getState().nextGame()

    expect(useGameStore.getState().sessions[0].games).toHaveLength(1)
    expect(useGameStore.getState().activeEntry).toBeNull()
  })
})
