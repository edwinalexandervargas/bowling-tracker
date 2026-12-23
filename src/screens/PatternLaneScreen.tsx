import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useParams } from 'react-router'
import { useGameStore } from '../store/gameStore'
import { blockedForGuest } from '../guest/guestStore'
import { LaneMap } from '../components/LaneMap'
import { GamePlanCard } from '../components/GamePlanCard'
import { HowToPlay } from '../components/HowToPlay'
import { OilForm } from '../components/OilForm'
import { Card, Page, Segmented } from '../components/ui'
import { primaryButton, secondaryButton, textButton } from '../components/styles'
import { suggestLine, type Stage } from '../oil/lines'
import { pickBalls } from '../oil/ballPicks'
import { broughtBalls } from '../oil/gamePlan'
import { loadBallsTaken, saveBallsTaken } from '../oil/ballsTaken'
import { oilLength, oilTotals, outsideRatio, sheetWarnings } from '../oil/oil'
import { emptyDraft, oilToDraft, validateOilDraft, type OilDraft, type OilErrors } from '../oil/oilDraft'
import { SPEED_LABELS } from '../profile/profileFields'
import type { Level, OilSheet, Pattern } from '../types'

const SPEEDS = (['low', 'medium', 'high'] as const).map((key) => ({ key, label: SPEED_LABELS[key] }))
const STAGES: { key: Stage; label: string }[] = [{ key: 'fresh', label: 'Fresh' }, { key: 'transition', label: 'Transition' }, { key: 'burnt', label: 'Burnt' }]
const STAGE_HINT: Record<Stage, string> = {
  fresh: '',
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
      {/* A saved lane has the sheet's own numbers; until then, what was typed on the pattern */}
      {!draft && sheet
        ? <Totals sheet={sheet} />
        : facts.length > 0 && <p className="-mt-3 text-sm text-muted">{facts.join(' · ')}</p>}

      {/* Side by side on a computer, and on a phone held sideways */}
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start sm:landscape:grid-cols-2 sm:landscape:items-start">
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
              <Setting label="Oil" note={STAGE_HINT[stage]}>
                {/* Back to the ball for that stage, not one tapped earlier */}
                <Segmented label="Oil right now" options={STAGES} value={stage} onChange={(s) => { setStage(s); setPickedId(null) }} />
              </Setting>
            )}
            {picks && (
              <Setting label="Speed" note={profile?.ballSpeed && ballSpeed !== profile.ballSpeed
                ? `Just trying it out. Your profile stays on ${SPEED_LABELS[profile.ballSpeed]}.` : ''}>
                <Segmented label="Ball speed" options={SPEEDS} value={ballSpeed ?? 'medium'} onChange={setTriedSpeed} />
              </Setting>
            )}
            <Card className="p-3">
              <LaneMap sheet={sheet} line={line ?? undefined} hand={hand} className="mx-auto block max-h-[max(80dvh,30rem)] w-full max-w-sm" />
            </Card>
            </div>
            <div className={`space-y-6 ${draft ? 'lg:col-start-2 sm:landscape:col-start-2' : ''}`}>
              {picks && <GamePlanCard sheet={sheet} inHand={picked} brought={broughtBalls(picks)} onPick={setPickedId}
                lineFor={(p) => suggestLine(oilLength(sheet), { revRate, ballSpeed }, p.hook, stage)} />}
              {picks && line && <HowToPlay sheet={sheet} picks={picks} picked={picked} line={line} ballSpeed={ballSpeed} stage={stage} onPick={setPickedId}
                slots={slots} onSlots={(n) => { setSlots(n); saveBallsTaken(n) }} />}
              {draft && <Totals sheet={sheet} />}
            </div>
          </>
        ) : (
          <Card className="p-6 text-sm text-muted">The lane appears here once the rows are filled in.</Card>
        )}
      </div>
    </Page>
  )
}

// A switch with its name beside it, so the lane starts higher on a phone
function Setting({ label, note, children }: { label: string; note: string; children: ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <p className="w-11 shrink-0 text-sm text-muted">{label}</p>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      <p role="status" className="mt-1 text-xs text-muted empty:hidden">{note}</p>
    </div>
  )
}

// Smaller than a StatTile on a phone, and the unit never drops to its own line
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface px-2.5 py-2 whitespace-nowrap ring-1 ring-line sm:p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="num text-xl font-semibold sm:text-2xl">{value}</p>
    </div>
  )
}

function Totals({ sheet }: { sheet: OilSheet }) {
  const { forward, reverse, total } = oilTotals(sheet)
  const ratios = [outsideRatio(sheet, 'left'), outsideRatio(sheet, 'right')]
  const show = (ratio: number | null) => (ratio === null ? 'Dry' : `${ratio}:1`)
  return (
    // Three to a row on a phone, with what's left over sharing the next one
    <section className="flex flex-wrap gap-2 *:grow *:basis-[28%] sm:*:basis-0">
      <Fact label="Length" value={`${oilLength(sheet)} ft`} />
      {/* Most sheets are the same on both sides: one number is enough then */}
      {ratios[0] === ratios[1]
        ? <Fact label="Ratio" value={show(ratios[0])} />
        : <><Fact label="Left ratio" value={show(ratios[0])} /><Fact label="Right ratio" value={show(ratios[1])} /></>}
      <Fact label="Total oil" value={`${total} mL`} />
      <Fact label="Forward" value={`${forward} mL`} />
      <Fact label="Reverse" value={`${reverse} mL`} />
    </section>
  )
}
