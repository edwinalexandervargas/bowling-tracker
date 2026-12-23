import { useMemo, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { useGameStore } from '../store/gameStore'
import { blockedForGuest } from '../guest/guestStore'
import { LaneMap } from '../components/LaneMap'
import { GamePlanCard } from '../components/GamePlanCard'
import { HowToPlay } from '../components/HowToPlay'
import { OilForm } from '../components/OilForm'
import { StatTile } from '../components/StatTile'
import { Card, Page, Segmented } from '../components/ui'
import { primaryButton, secondaryButton, textButton } from '../components/styles'
import { suggestLine, type Stage } from '../oil/lines'
import { pickBalls } from '../oil/ballPicks'
import { gamePlan } from '../oil/gamePlan'
import { loadBallsTaken, saveBallsTaken } from '../oil/ballsTaken'
import { oilLength, oilTotals, outsideRatio, sheetWarnings } from '../oil/oil'
import { emptyDraft, oilToDraft, validateOilDraft, type OilDraft, type OilErrors } from '../oil/oilDraft'
import { SPEED_LABELS } from '../profile/profileFields'
import type { Level, OilSheet, Pattern } from '../types'

const SPEEDS = (['low', 'medium', 'high'] as const).map((key) => ({ key, label: SPEED_LABELS[key] }))
const STAGES: { key: Stage; label: string }[] = [{ key: 'fresh', label: 'Fresh' }, { key: 'transition', label: 'Transition' }, { key: 'burnt', label: 'Burnt' }]
const STAGE_HINT: Record<Stage, string> = {
  fresh: 'Just oiled.',
  transition: 'The same shot starts hooking early or going high.',
  burnt: 'It hooks early in the front, or runs out of energy before the pins.',
}
const BACK = { to: '/patterns', label: 'Patterns' }

export function PatternLaneScreen() {
  const { patternId } = useParams()
  const pattern = useGameStore((s) => s.patterns.find((p) => p.id === patternId))

  if (!pattern) {
    return (
      <Page title="Pattern not found" back={BACK}>
        <Card className="p-6 text-muted">That pattern doesn't exist anymore.</Card>
      </Page>
    )
  }
  return <PatternLane key={pattern.id} pattern={pattern} />
}

// One pattern's lane. With no loads saved yet it opens straight on the form.
function PatternLane({ pattern }: { pattern: Pattern }) {
  const updatePattern = useGameStore((s) => s.updatePattern)
  const profile = useGameStore((s) => s.profile)
  const hand = profile?.hand
  const balls = useGameStore((s) => s.balls)
  const specs = useGameStore((s) => s.ballSpecs)
  const [slots, setSlots] = useState(loadBallsTaken)
  // Trying out a speed only changes this screen; the profile keeps the usual one
  const [triedSpeed, setTriedSpeed] = useState<Level | null>(null)
  const ballSpeed = triedSpeed ?? profile?.ballSpeed
  const [stage, setStage] = useState<Stage>('fresh')
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [draft, setDraft] = useState<OilDraft | null>(() => (pattern.oil ? null : emptyDraft()))
  const [errors, setErrors] = useState<OilErrors | null>(null)

  // While typing, the lane follows along as soon as every row makes sense
  const typed = useMemo(() => (draft ? validateOilDraft(draft) : null), [draft])
  const sheet = typed ? (typed.ok ? typed.value : null) : (pattern.oil ?? null)
  // The advice is for a saved lane, not one still being typed
  const bag = useMemo(() => balls.map((ball) => ({ ball, spec: specs.find((s) => s.id === ball.specId) })), [balls, specs])
  const revRate = profile?.revRate
  const picks = useMemo(
    () => (draft || !sheet ? null : pickBalls(sheet, hand ?? 'right', { revRate, ballSpeed }, bag, slots, stage)),
    [draft, sheet, hand, revRate, ballSpeed, bag, slots, stage],
  )
  const plan = useMemo(
    () => (draft || !sheet ? null : gamePlan(sheet, hand ?? 'right', { revRate, ballSpeed }, bag, slots)),
    [draft, sheet, hand, revRate, ballSpeed, bag, slots],
  )
  const picked = picks && ([picks.start, ...picks.weaker, ...picks.stronger, ...picks.extra, ...picks.rest].find((p) => p?.bag.ball.id === pickedId) ?? picks.start)
  const line = picks && sheet ? suggestLine(oilLength(sheet), { revRate: profile?.revRate, ballSpeed }, picked?.hook, stage) : null
  const warnings = sheet ? sheetWarnings(sheet, pattern) : []

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!typed) return
    if (!typed.ok) return setErrors(typed.errors)
    if (blockedForGuest()) return // the form stays filled in behind the prompt
    updatePattern({ ...pattern, oil: typed.value })
    setDraft(null)
    setErrors(null)
  }

  const facts = [
    pattern.length !== undefined && `${pattern.length} ft`,
    pattern.ratio !== undefined && `${pattern.ratio}:1`,
    pattern.volume !== undefined && `${pattern.volume} mL`,
  ].filter(Boolean)

  return (
    <Page
      title={pattern.name}
      back={BACK}
      wide
      action={!draft && (
        <button type="button" onClick={() => setDraft(pattern.oil ? oilToDraft(pattern.oil) : emptyDraft())} className={`${textButton} -mr-2 shrink-0`}>
          Edit loads
        </button>
      )}
    >
      {facts.length > 0 && <p className="-mt-3 text-sm text-muted">{facts.join(' · ')}</p>}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {draft && (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <OilForm draft={draft} errors={errors} onChange={(next) => { setDraft(next); setErrors(null) }} />
            <div className="flex gap-2">
              <button type="submit" className={`${primaryButton} flex-1`}>Save lane</button>
              {pattern.oil && (
                <button type="button" onClick={() => { setDraft(null); setErrors(null) }} className={`${secondaryButton} flex-1`}>Cancel</button>
              )}
            </div>
          </form>
        )}

        {sheet ? (
          <>
            {/* On a computer the lane stays put while the ball list scrolls */}
            <div className={`space-y-3 ${draft ? '' : 'lg:sticky lg:top-4'}`}>
            {warnings.map((w) => (
              <Card key={w} className="p-4 text-sm text-accent"><p role="status">{w}</p></Card>
            ))}
            {picks && (
              <div>
                <p className="mb-1 text-sm text-muted">Oil right now</p>
                {/* Back to the ball for that stage, not one tapped earlier */}
                <Segmented label="Oil right now" options={STAGES} value={stage} onChange={(s) => { setStage(s); setPickedId(null) }} />
                <p className="mt-1 text-xs text-muted">{STAGE_HINT[stage]}</p>
              </div>
            )}
            {picks && (
              <div>
                <p className="mb-1 text-sm text-muted">Ball speed</p>
                <Segmented label="Ball speed" options={SPEEDS} value={ballSpeed ?? 'medium'} onChange={setTriedSpeed} />
                {profile?.ballSpeed && ballSpeed !== profile.ballSpeed && (
                  <p role="status" className="mt-1 text-xs text-muted">Just trying it out. Your profile stays on {SPEED_LABELS[profile.ballSpeed]}.</p>
                )}
              </div>
            )}
            <Card className="p-3">
              <LaneMap sheet={sheet} line={line ?? undefined} hand={hand} className="mx-auto block max-h-[80dvh] w-full max-w-sm" />
              <p className="mt-2 text-center text-xs text-muted">
                {stage !== 'fresh' && 'The oil is drawn as it was laid down, not how it looks now. '}
                Darker blue is more oil for this pattern. Bars show microliters on each board, counted from the {hand ?? 'right'}.
              </p>
            </Card>
            </div>
            <div className={`space-y-6 ${draft ? 'lg:col-start-2' : ''}`}>
              {plan && <GamePlanCard plan={plan} isShown={(s) => s.stage === stage && s.pick.bag.ball.id === picked?.bag.ball.id}
                onShow={(s) => { setStage(s.stage); setPickedId(s.pick.bag.ball.id) }} />}
              {picks && line && <HowToPlay sheet={sheet} picks={picks} picked={picked} line={line} ballSpeed={ballSpeed} stage={stage} onPick={setPickedId}
                slots={slots} onSlots={(n) => { setSlots(n); saveBallsTaken(n) }} />}
              <Totals sheet={sheet} />
            </div>
          </>
        ) : (
          <Card className="p-6 text-sm text-muted">The lane appears here once the rows are filled in.</Card>
        )}
      </div>
    </Page>
  )
}

function Totals({ sheet }: { sheet: OilSheet }) {
  const { forward, reverse, total } = oilTotals(sheet)
  const ratios = [outsideRatio(sheet, 'left'), outsideRatio(sheet, 'right')]
  const show = (ratio: number | null) => (ratio === null ? 'Dry' : `${ratio}:1`)
  return (
    <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      <StatTile label="Total oil" value={`${total} mL`} />
      <StatTile label="Forward" value={`${forward} mL`} />
      <StatTile label="Reverse" value={`${reverse} mL`} />
      <StatTile label="Length" value={`${oilLength(sheet)} ft`} />
      {/* Most sheets are the same on both sides: one number is enough then */}
      {ratios[0] === ratios[1]
        ? <StatTile label="Outside ratio" value={show(ratios[0])} />
        : <><StatTile label="Left ratio" value={show(ratios[0])} /><StatTile label="Right ratio" value={show(ratios[1])} /></>}
    </section>
  )
}
