import { useGameStore } from '../store/gameStore'
import { ballName } from '../arsenal/ballLabel'
import { patternPlay, type Pick } from '../oil/ballPicks'
import { answersFor, type Sign } from '../oil/gamePlan'
import type { Line } from '../oil/lines'
import { coachTip, FLAT_TIP } from '../oil/proPlays'
import type { OilSheet } from '../types'
import { Icon } from './Icon'
import { Card, SectionTitle } from './ui'

const SIGN: Record<Sign, { see: string; move: string }> = {
  early: { see: 'Hooks early or goes high', move: 'Feet 2 in, target 1 in' },
  sharp: { see: 'Turns too hard or crosses over', move: 'Feet 2 in, target 2 in' },
  uneven: { see: 'One shot jumps, the next one slides', move: 'Moving rarely fixes this one' },
  quits: { see: 'Hooks early, then dies before the pins', move: 'Feet 2 in, target 1 in, a little more speed' },
  slides: { see: 'Slides, or hits light', move: 'Feet 2 out, target 1 out, or a little less speed' },
}

// The general idea for the pattern, then what to do about each thing the ball can do. The
// answers follow the ball in hand: change balls and they are worked out again.
export function GamePlanCard({ sheet, inHand, brought, onPick, lineFor }: {
  sheet: OilSheet
  inHand: Pick | null
  brought: Pick[]
  onPick: (ballId: string) => void
  lineFor: (pick: Pick) => Line
}) {
  const hand = useGameStore((s) => s.profile?.hand) ?? 'right'
  const specs = useGameStore((s) => s.ballSpecs)
  const play = patternPlay(sheet, hand)
  const name = (p: Pick) => ballName(p.bag.ball, specs)

  return (
    <>
      <section>
        <SectionTitle>General game plan</SectionTitle>
        <Card className="space-y-2 p-4">
          <p>{coachTip(play.feet).tip}</p>
          {play.shape === 'flat' && <p>{FLAT_TIP.tip}</p>}
        </Card>
      </section>

      {inHand && (
        <section>
          <SectionTitle>Ball up, ball down</SectionTitle>
          <Card className="divide-y divide-line">
            <div className="flex items-baseline justify-between gap-3 p-4" aria-live="polite">
              <p><span className="block text-sm text-muted">In your hand</span><span className="font-semibold">{name(inHand)}</span></p>
              <LineNumbers line={lineFor(inHand)} />
            </div>
            {answersFor(inHand, brought).map(({ sign, to, way }) => (
              // One open at a time (the shared name), and all closed again for a new ball
              <details key={`${inHand.bag.ball.id}-${sign}`} name="ball-change" className="group">
                <summary className="flex min-h-tap cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 font-medium [&::-webkit-details-marker]:hidden">
                  {SIGN[sign].see}
                  <Icon name="back" className="h-4 w-4 shrink-0 -rotate-90 text-accent transition group-open:rotate-90" />
                </summary>
                <div className="space-y-2 px-4 pb-4">
                  <p className="text-sm text-muted">{SIGN[sign].move}</p>
                  {to ? (
                    <button type="button" onClick={() => onPick(to.bag.ball.id)}
                      className="flex min-h-tap w-full items-center justify-between gap-3 rounded-lg bg-raised px-3 text-left text-sm transition active:bg-line">
                      <span>
                        <span className="text-accent"><span aria-hidden="true">{way === 'down' ? '↓' : '↑'} </span>Ball {way} to </span>
                        <span className="font-semibold">{name(to)}</span>
                      </span>
                      <LineNumbers line={lineFor(to)} />
                    </button>
                  ) : (
                    <p className="text-sm text-muted">{sign === 'uneven' ? 'You’re on the smoothest ball for it. Hit the same board at the same speed.' : 'No ball you’re bringing does this better, so make the move.'}</p>
                  )}
                </div>
              </details>
            ))}
          </Card>
        </section>
      )}
    </>
  )
}

const LineNumbers = ({ line }: { line: Line }) => (
  <span className="num shrink-0 font-semibold text-accent" title="Laydown / arrows / breakpoint">
    <span className="sr-only">Laydown, arrows, breakpoint: </span>
    {line.laydown} / {line.arrows} / {line.breakpoint}
  </span>
)
