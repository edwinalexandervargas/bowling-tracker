import { useGameStore } from '../store/gameStore'
import { ballName } from '../arsenal/ballLabel'
import type { GamePlan, PlanStep, StepKind } from '../oil/gamePlan'
import { coachTip, FLAT_TIP } from '../oil/proPlays'
import { Card, SectionTitle } from './ui'

// What the bowler sees, which is when the step applies
const WHEN: Record<StepKind, string> = {
  start: 'First shot',
  move: 'When it starts hooking early or going high',
  change: 'When moving in isn’t enough',
  burnt: 'When the front is dry and it quits before the pins',
  stronger: 'If it slides and never hooks',
}
const boards = (n: number) => `${n} board${n === 1 ? '' : 's'}`
function moveText(step: PlanStep, start: PlanStep): string {
  const feet = step.line.laydown - start.line.laydown
  const eyes = step.line.arrows - start.line.arrows
  if (feet === 0 && eyes === 0) return 'Same spot as your first shot'
  const part = (what: string, n: number) => (n === 0 ? `same ${what}` : `${what} ${boards(Math.abs(n))} ${n > 0 ? 'in' : 'out'}`)
  const text = `${part('feet', feet)}, ${part('target', eyes)}`
  return `${text[0].toUpperCase()}${text.slice(1)} from your first shot`
}

// The whole night on one card. Tapping a step draws it on the lane.
export function GamePlanCard({ plan, isShown, onShow }: {
  plan: GamePlan
  isShown: (step: PlanStep) => boolean
  onShow: (step: PlanStep) => void
}) {
  const specs = useGameStore((s) => s.ballSpecs)
  const { steps, play } = plan
  const start = steps[0]
  const shown = steps.findIndex(isShown)
  return (
    <>
      <section>
        <SectionTitle>General game plan</SectionTitle>
        <Card className="space-y-2 p-4">
          <p>{coachTip(play.feet).tip}</p>
          {play.shape === 'flat' && <p>{FLAT_TIP.tip}</p>}
        </Card>
      </section>
      <section>
        <SectionTitle action={<span className="text-xs text-muted">Laydown / arrows / breakpoint</span>}>Step by step</SectionTitle>
        <ol className="space-y-2">
          {steps.map((step, i) => (
            <li key={step.kind}>
              <button type="button" aria-pressed={i === shown} onClick={() => onShow(step)}
                className={`w-full rounded-xl bg-surface px-4 py-3 text-left transition active:bg-raised ${i === shown ? 'ring-2 ring-accent' : 'ring-1 ring-line'}`}>
                <span className="block text-sm text-muted">{WHEN[step.kind]}</span>
                <span className="mt-0.5 flex items-baseline justify-between gap-3">
                  <span className="font-semibold">
                    {i > 0 && (step.sameBall ? 'Keep the ' : 'Change to the ')}{ballName(step.pick.bag.ball, specs)}
                  </span>
                  <span className="num shrink-0 text-lg font-semibold text-accent">
                    <span className="sr-only">Laydown, arrows, breakpoint: </span>
                    {step.line.laydown} / {step.line.arrows} / {step.line.breakpoint}
                  </span>
                </span>
                {i > 0 && <span className="block text-sm text-muted">{moveText(step, start)}</span>}
              </button>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
