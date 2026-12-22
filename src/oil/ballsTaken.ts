import { DEFAULT_SLOTS } from './ballPicks'

// How many balls the bowler brings: remembered on this device, since it rarely changes.
const KEY = 'bowling-tracker-balls-taken'

export function loadBallsTaken(): number {
  try {
    const saved = Number(localStorage.getItem(KEY))
    return Number.isInteger(saved) && saved > 0 ? saved : DEFAULT_SLOTS
  } catch {
    return DEFAULT_SLOTS
  }
}

export function saveBallsTaken(count: number) {
  try {
    localStorage.setItem(KEY, String(count))
  } catch {
    /* storage unavailable: it just starts from the default next time */
  }
}
