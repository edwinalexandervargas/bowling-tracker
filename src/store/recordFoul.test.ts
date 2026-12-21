import { afterEach, describe, it, expect, vi } from 'vitest'
import { openApp, startNight, STRIKE } from '../guest/testEnv'

afterEach(() => vi.unstubAllGlobals())

describe('recordFoul', () => {
  it('first-ball foul stays in the frame, flagged, facing a full rack', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    useGameStore.getState().recordFoul()

    const state = useGameStore.getState()
    const shots = state.sessions[0].games[0].frames[0].shots
    expect(shots).toEqual([{ pinsBefore: 1023, pinsAfter: 1023, foul: true }])
    expect(state.activeEntry?.frameIndex).toBe(0)
  })

  it('foul then all ten finishes the frame and moves to the next', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    useGameStore.getState().recordFoul()
    useGameStore.getState().recordShot(STRIKE) // all ten down on ball 2: a spare

    expect(useGameStore.getState().activeEntry?.frameIndex).toBe(1)
  })

  it('undo removes a foul like any other ball', async () => {
    const { useGameStore } = await openApp()
    startNight(useGameStore, 'tonight')
    useGameStore.getState().recordFoul()
    useGameStore.getState().undoShot()

    expect(useGameStore.getState().sessions[0].games[0].frames.flatMap((f) => f.shots)).toEqual([])
  })
})
