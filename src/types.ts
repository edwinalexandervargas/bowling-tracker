// Every layout is three numbers, in the order the driller writes them.
// Distances are decimal inches (see src/measure/inches.ts); angles are degrees.
export type Layout =
  | {
      system: '2ls'          // e.g. 5 x 4 x 3
      pinToPap: number
      psaToPap: number
      pinBuffer: number      // pin to center of grip on Storm's 2LS sheet; the name is kept for saved balls
    }
  | {
      system: 'dual-angle'   // e.g. 45° x 4 1/2 x 30°
      drillingAngle: number
      pinToPap: number
      valAngle: number
    }

// The ball model: same for every copy ever made. Manual entry now; a specs API could fill these later.
export type BallSpec = {
  id: string
  name: string           // e.g. "Phase II"
  brand: string          // e.g. "Storm"
  rg?: number            // e.g. 2.48
  differential?: number  // e.g. 0.051
  massBiasDiff?: number  // asymmetric balls only
  coverstock?: string
  core?: string
}

// Your physical copy: points at its spec, carries its own drilling and surface.
export type Ball = {
  id: string
  specId: string         // -> BallSpec.id
  nickname?: string      // e.g. "Phase II #2" when you own two
  weight?: number        // lbs
  layout: Layout
  surface: string        // e.g. "500 Polished", "2000 Abralon"
}

export type Shot = {
  pinsBefore: number     // bitmask of pins standing before the roll
  pinsAfter: number      // bitmask of pins standing after the roll
  foul?: true            // foul line crossed: counts zero, so pinsAfter === pinsBefore
}

export type Frame = {
  shots: Shot[]          // 1 (strike), 2 (spare/open), or up to 3 in the 10th
}

export type Game = {
  id: string
  frames: Frame[]
}

export type SessionType = 'league' | 'tournament' | 'practice'

export type Session =
  | {
      id: string
      date: string
      type: 'league'
      eventName: string      // e.g. "Thursday Night Mixed"
      patternId?: string
      games: Game[]
    }
  | {
      id: string
      date: string
      type: 'tournament'
      eventName: string      // e.g. "City Championship"
      patternId?: string
      games: Game[]
    }
  | {
      id: string
      date: string
      type: 'practice'
      eventName?: string
      patternId?: string
      games: Game[]
    }

// One line of a pattern sheet's load table: the machine laying oil (or just buffing,
// when loads is 0) across some boards while it travels.
export type OilLoad = {
  left: number           // first board, 1-39 counted from the left ("2L" is 2)
  right: number          // last board, 1-39 counted from the left ("2R" is 38)
  loads: number          // times across
  from: number           // feet from the foul line, in the order printed:
  to: number             // a reverse pass runs from far to near
}

export type OilSheet = {
  perBoard: number       // microliters each load leaves on one board, usually 50
  forward: OilLoad[]
  reverse: OilLoad[]
}

// House shot: just a name (e.g. "Pinz house"), numbers optional if known.
// Sport/named pattern: length required.
export type Pattern = {
  id: string
  name: string           // e.g. "Kegel Middle Road", "Pinz house"
  ratio?: number         // the "3.2" in 3.2:1
  volume?: number        // total oil in mL, e.g. 24.5
  notes?: string         // free text
  oil?: OilSheet         // the machine's load table, enough to draw the lane
} & (
  | { kind: 'house'; length?: number }   // feet, optional
  | { kind: 'sport'; length: number }    // feet, required
)

// Every field is optional so each part can be saved on its own.
// papOver and papUp are always saved together.
export type BowlerProfile = {
  papOver?: number       // inches, horizontal
  papUp?: number         // inches, vertical: positive = up, negative = down
  usbcNumber?: string
  ballWeight?: number    // whole lbs; default for new balls
  hand?: Hand
  style?: BowlingStyle
  revRate?: Level
  ballSpeed?: Level       // low is slow
}

export type Level = 'low' | 'medium' | 'high'

export type Hand = 'left' | 'right'
// 'one-handed' = thumb in (conventional); 'thumbless' = one-handed, two fingers
export type BowlingStyle = 'two-handed' | 'one-handed' | 'thumbless'

// Closing a league's season records when it ended. A season is every session of
// that league after the previous close, up to and including this one. Sessions
// themselves are never rewritten, so closing (or undoing a close) is safe.
export type SeasonClose = {
  id: string
  leagueKey: string      // leagueKey(eventName), see stats/slices.ts
  closedAt: string       // ISO timestamp
}
