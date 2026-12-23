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

// Another real sheet: "2nd Round 2026-27", 26 ft, 7 mL. Printed on it: forward 3.465 mL,
// reverse 3.535 mL, middle to outside 1.3. Its first load goes down without the machine moving.
export const roundTwo: OilSheet = {
  perBoard: 35,
  forward: [
    { left: 2, right: 38, loads: 1, from: 0, to: 0 },
    { left: 5, right: 35, loads: 2, from: 0, to: 5.1 },
    { left: 2, right: 38, loads: 0, from: 5.1, to: 16 },
    { left: 2, right: 38, loads: 0, from: 16, to: 20 },
    { left: 2, right: 38, loads: 0, from: 20, to: 26 },
  ],
  reverse: [
    { left: 2, right: 38, loads: 0, from: 26, to: 15 },
    { left: 5, right: 35, loads: 1, from: 15, to: 12.5 },
    { left: 4, right: 36, loads: 1, from: 12.5, to: 10 },
    { left: 2, right: 38, loads: 1, from: 10, to: 7.5 },
    { left: 2, right: 38, loads: 0, from: 7.5, to: 0 },
  ],
}
