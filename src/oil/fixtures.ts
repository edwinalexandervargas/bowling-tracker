import type { OilSheet } from '../types'

// A real sheet: "Round 3 - 2026", 50 ft, 24.8 mL. Printed on it: forward 14.25 mL,
// reverse 10.55 mL, outside to middle 2.57 on both sides. Test data, not used by the app.
export const roundThree: OilSheet = {
  perBoard: 50,
  forward: [
    { left: 2, right: 38, loads: 3, from: 0, to: 3.9 },
    { left: 6, right: 34, loads: 6, from: 3.9, to: 19.2 },
    { left: 2, right: 38, loads: 0, from: 19.2, to: 50 },
  ],
  reverse: [
    { left: 2, right: 38, loads: 0, from: 50, to: 37 },
    { left: 11, right: 29, loads: 5, from: 37, to: 21.5 },
    { left: 6, right: 34, loads: 4, from: 21.5, to: 9.1 },
    { left: 2, right: 38, loads: 0, from: 9.1, to: 0 },
  ],
}
