// How pros and coaches play patterns by length, in short paraphrase, each with its source.
// Boards count from the bowler's own side. The boards are from USBC's "how to
// play" sheets for PBA Experience leagues; the suggested lines are tested against them.
export type ProPlay = {
  pattern: string
  feet: number
  year: number
  who: string
  arrows?: [number, number]       // where they start, as a range of boards
  breakpoint?: [number, number]
  start: string
  ball: string
  later: string                   // as the lanes break down
  source: { label: string; url: string }
}

const FLYER = {
  label: 'USBC PBA Experience flyer',
  url: 'https://images.bowl.com/bowl/media/legacy/internap/bowl/sportbowling/pdfs/PBA_Exp_Pattern_Flyer.pdf',
}

export const PRO_PLAYS: ProPlay[] = [
  {
    pattern: 'Cheetah', feet: 36, year: 2008, who: 'PBA players with a high rev rate', breakpoint: [1, 3],
    start: 'Near the gutter, turning around boards 1 to 3.',
    ball: 'Mostly medium to strong. Bowlers with less hand go weak.',
    later: 'Weaker ball in the same spot first, then move in.',
    source: { label: 'USBC survey of PBA players', url: 'https://www.tenpin.lv/files/USBCPBAExp_Cheetah.pdf' },
  },
  {
    pattern: 'Viper', feet: 37, year: 2012, who: 'Mike Fagan', arrows: [10, 10], breakpoint: [5, 5],
    start: 'Around the second arrow, out to the first.',
    ball: 'Weaker, less responsive balls that roll heavy.',
    later: 'Keeps the same breakpoint and keeps moving in.',
    source: FLYER,
  },
  {
    pattern: 'Chameleon', feet: 39, year: 2012, who: 'Pete Weber', arrows: [15, 20], breakpoint: [10, 10],
    start: 'Between the third and fourth arrows, never past the second.',
    ball: 'Medium to strong, pin up.',
    later: 'Moves in with the oil, with stronger balls the deeper he gets.',
    source: FLYER,
  },
  {
    pattern: 'Scorpion', feet: 41, year: 2012, who: 'Sean Rash', arrows: [10, 12], breakpoint: [7, 10],
    start: 'Boards 10 to 12, turning around 7 to 10.',
    ball: 'Strong to start.',
    later: 'Weaker balls as he moves deeper.',
    source: FLYER,
  },
  {
    pattern: 'Shark', feet: 43, year: 2012, who: 'Jason Belmonte, two-handed', arrows: [23, 23], breakpoint: [14, 15],
    start: 'Around board 23 at the arrows, turning at 14 or 15. Slow speed to start.',
    ball: 'Strong, with surface for a smooth roll.',
    later: 'Keeps moving in, but never gives the pocket away.',
    source: FLYER,
  },
]

export type CoachTip = { tip: string; source: { label: string; url: string } }

const GUIDE = { label: "Storm's lane play guide", url: 'https://www.stormbowling.com/page-building-7' }

export function coachTip(feet: number): CoachTip {
  if (feet <= 37) return { tip: 'Straighter angles toward the outside. Urethane or a smooth reactive, with a weaker core.', source: GUIDE }
  if (feet <= 42) return { tip: 'Balanced angles and a normal breakpoint. A benchmark ball: symmetrical core, medium cover.', source: GUIDE }
  return { tip: 'Play deeper, so the ball has angle to hook with. Strong cover, asymmetrical core, lower grit.', source: GUIDE }
}

export const FLAT_TIP: CoachTip = {
  tip: 'On a flat pattern, accuracy and speed control decide it.',
  source: { label: 'Bill Spigner, USBC gold coach, 2026', url: 'https://www.billspigner.com/tips' },
}
