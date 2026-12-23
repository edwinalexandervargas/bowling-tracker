import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useGameStore } from '../store/gameStore'
import { ballName } from '../arsenal/ballLabel'
import { formatLayout } from '../arsenal/formatLayout'
import { coverOf, idealSpecs, matches, patternPlay, type IdealSpecs, type PatternPlay, type Pick, type Picks, type Strength } from '../oil/ballPicks'
import { lineZones, oilEdge, shapeName, type Line, type Stage, type Zone } from '../oil/lines'
import { closestEvent, closestPlay, coachTip, FLAT_TIP } from '../oil/proPlays'
import type { Level, OilSheet } from '../types'
import { Card, SectionTitle } from './ui'
import { StatTile } from './StatTile'

const LENGTH: Record<PatternPlay['length'], string> = {
  short: 'Short oil. Play further out and straight. Moves the choice toward smooth balls.',
  medium: 'Medium length. Room for some angle.',
  long: 'Long oil. Little lane is left to hook back, so play inside and straighter.',
}
const VOLUME: Record<PatternPlay['volume'], string> = {
  light: 'Light volume. Friction comes early, so it takes less ball.',
  medium: 'Medium volume. Takes a benchmark ball.',
  heavy: 'Heavy volume. Takes a ball with more hook to get through it.',
}
const SHAPE: Record<PatternPlay['shape'], string> = {
  flat: 'Flat. The outside gives little help on a miss, so smoother balls come first.',
  'some help': 'Some help. A small miss outside still has a chance to come back.',
  forgiving: 'Forgiving. Misses outside find friction and come back.',
}
const PACE: Record<PatternPlay['pace'], [string, string]> = {
  fast: ['Fast', 'Breaks down fast. Expect to move or change balls early, so more weaker balls come along.'],
  steady: ['Steady', 'Breaks down at a normal pace.'],
  slow: ['Slow', 'Breaks down slowly. Your first ball should last longer.'],
}
const COVER = { solid: 'Solid', hybrid: 'Hybrid', pearl: 'Pearl', urethane: 'Urethane' }
const KIND = { weak: 'Weak', medium: 'Medium', strong: 'Strong' }
const LAYOUT = { mild: 'mild layout', benchmark: 'benchmark layout', strong: 'strong layout' }
const START: Record<Stage, { title: string; note: string }> = {
  fresh: { title: 'Start with', note: 'The closest match in your bag for this length and volume.' },
  transition: { title: 'Stay with', note: 'Same ball, on the line above.' },
  burnt: { title: 'Switch to', note: 'The best fit from the balls you brought, now that there is less oil.' },
}
const range = (z: Zone) => `${z.from}-${z.to}`

// How a pattern generally plays, which balls suit it, and where to throw the one picked.
export function HowToPlay({ sheet, picks, picked, line, ballSpeed, stage, onPick, slots, onSlots }: {
  sheet: OilSheet
  picks: Picks
  picked: Pick | null
  line: Line
  ballSpeed?: Level                // the one picked on the lane screen, else the profile's
  stage: Stage
  onPick: (ballId: string) => void
  slots: number                    // how many balls are coming along
  onSlots: (slots: number) => void
}) {
  const profile = useGameStore((s) => s.profile)
  const specs = useGameStore((s) => s.ballSpecs)
  const hand = profile?.hand ?? 'right'
  const play = patternPlay(sheet, hand)
  const edge = oilEdge(sheet, hand)
  const zones = lineZones(line)
  const missing = [!profile?.hand && 'hand', !profile?.revRate && 'rev rate', !ballSpeed && 'ball speed'].filter(Boolean)
  const sorted = [picks.start, ...picks.weaker, ...picks.stronger, ...picks.extra, ...picks.rest].filter(Boolean).length
  const list = (balls: Pick[]) => <BallList balls={balls} picked={picked} onPick={onPick} />

  return (
    <>
      <section>
        <SectionTitle>{stage === 'fresh' ? 'How it plays' : 'How it plays fresh'}</SectionTitle>
        <Card className="space-y-2 p-4 text-sm">
          <Fact value={`${play.feet} ft`}>{LENGTH[play.length]}</Fact>
          <Fact value={`${play.ml} mL`}>{VOLUME[play.volume]}</Fact>
          <Fact value={play.ratio === null ? 'Dry' : `${play.ratio}:1`}>{SHAPE[play.shape]}</Fact>
          <Fact value={PACE[play.pace][0]}>{PACE[play.pace][1]}</Fact>
        </Card>
      </section>

      <SpecCard ideal={idealSpecs(play, { revRate: profile?.revRate, ballSpeed })} picked={picked} />

      <section className="space-y-3">
        <SectionTitle>{picked ? `Where to play the ${ballName(picked.bag.ball, specs)}` : 'Where to play'}</SectionTitle>
        <div className="grid grid-cols-3 gap-2" aria-live="polite">
          <StatTile label="Laydown" value={line.laydown} sub={`${range(zones.laydown)} is fine`} />
          <StatTile label="Arrows" value={line.arrows} sub={`${range(zones.arrows)} is fine`} />
          <StatTile label="Breakpoint" value={line.breakpoint} sub={`${range(zones.breakpoint)} is fine`} />
        </div>
        <p className="text-sm text-muted">
          <span className="font-medium text-ink">{shapeName(line)}.</span> Boards are counted from your {hand} gutter, and the ball turns about {line.breakpointFeet} ft down. Laydown is where the ball touches the lane, so put your feet wherever gets it there. The exact boards are a starting point: adjust from what the ball does.
          {edge && ` The oil drops off outside board ${edge.board}.`}
        </p>
        {missing.length > 0 && (
          <p className="text-sm text-muted">
            Your {missing.join(', ')} {missing.length > 1 ? "aren't" : "isn't"} filled in, so this uses an average bowler there.{' '}
            <Link to="/profile" className="font-medium text-accent underline underline-offset-4">Fill in your profile</Link>
          </p>
        )}
      </section>

      <ProCard feet={play.feet} flat={play.shape === 'flat'} />

      <section className="space-y-4">
        <SectionTitle>Which ball</SectionTitle>
        {picks.start ? (
          <>
            <Slots value={Math.min(slots, sorted)} max={sorted} onChange={onSlots} />
            <Group {...(stage === 'fresh' ? START.fresh : picks.switched ? START.burnt : START.transition)}>{list([picks.start])}</Group>
            {picks.weaker.length > 0 && (
              <Group title="If it hooks too much" note="Move your feet 2 boards in and your target 1. Still too much? Go weaker.">{list(picks.weaker)}</Group>
            )}
            {picks.stronger.length > 0 && (
              <Group title="If it won't hook" note="Move your feet 2 boards out and your target 1. Still sliding? Go stronger.">{list(picks.stronger)}</Group>
            )}
            {picks.extra.length > 0 && (
              <Group title="Fills the bag" note="The same kind as a ball above, or suits this oil least.">{list(picks.extra)}</Group>
            )}
            {picks.rest.length > 0 && <Group title="Leave at home" note="Strongest first.">{list(picks.rest)}</Group>}
          </>
        ) : (
          <Card className="p-4 text-sm text-muted">
            {picks.unknown.length > 0 ? 'Your balls need a coverstock, RG and differential before they can be sorted.' : 'Add your balls to see which ones suit this pattern.'}{' '}
            <Link to="/arsenal" className="font-medium text-accent underline underline-offset-4">Go to Arsenal</Link>
          </Card>
        )}
        {picks.start && picks.unknown.length > 0 && (
          <p className="text-sm text-muted">
            Not sorted, because the RG, differential or cover type (solid, hybrid, pearl or urethane) is missing: {picks.unknown.map((b) => ballName(b.ball, specs)).join(', ')}.
          </p>
        )}
        <p className="text-xs text-muted">
          A general guide: balls are grouped by cover, surface, RG, differential and layout, then matched to the oil. The later stages are rules of thumb: how lanes really break down depends on who is on the pair and the lane surface.
        </p>
      </section>
    </>
  )
}

const COVERS: Record<Strength, string> = {
  weak: 'pearl, 3000 grit or finer',
  medium: 'pearl at 2000 or rougher, or hybrid above 2000',
  strong: 'solid, or hybrid at 2000 or rougher',
}
// A pattern between two strengths takes either, said in one go
const BETWEEN: Record<string, string> = {
  'weak,medium': 'Pearl, or hybrid above 2000',
  'medium,strong': 'Solid or hybrid, or pearl at 2000 or rougher',
}
const RG: Record<Level, string> = { low: 'Low, up to 2.51', medium: 'Low to medium, up to 2.56', high: 'High, 2.57 and up' }
const DIFF: Record<Level, string> = { low: 'low, up to .025', medium: 'medium, .026 to .046', high: 'high, .047 and up' }
const sentence = (parts: string[]) => { const s = parts.join('; or '); return s[0].toUpperCase() + s.slice(1) }

// The ball this oil asks for, as the numbers printed on one, next to the ball picked.
function SpecCard({ ideal, picked }: { ideal: IdealSpecs; picked: Pick | null }) {
  const specs = useGameStore((s) => s.ballSpecs)
  const fits = picked && matches(picked.bag, ideal)
  const { rg, differential } = picked?.bag.spec ?? {}
  const rows = [
    { label: 'Cover', ideal: ideal.urethane ? 'Urethane' : BETWEEN[ideal.covers.join()] ?? sentence(ideal.covers.map((c) => COVERS[c])), fits: fits?.cover, own: picked && `${COVER[coverOf(picked.bag)!]} ${picked.bag.ball.surface}` },
    { label: 'RG', ideal: RG[ideal.rg], fits: fits?.rg, own: rg },
    { label: 'Diff', ideal: sentence(ideal.differentials.map((d) => DIFF[d])), fits: fits?.differential, own: differential?.toFixed(3) },
    { label: 'Core', ideal: ideal.asymmetrical ? 'Asymmetrical' : 'Symmetrical', fits: fits?.core, own: picked && (picked.category.asymmetrical ? 'Asymmetrical' : 'Symmetrical') },
  ]
  return (
    <section>
      <SectionTitle>The ideal ball for this oil</SectionTitle>
      <Card className="p-4 text-sm">
        <dl className="space-y-3">
          {rows.map((r) => (
            <div key={r.label} className="flex gap-3">
              <dt className="w-12 shrink-0 font-medium text-accent">{r.label}</dt>
              <dd>
                {r.ideal}
                {picked && (
                  <span className={`block ${r.fits === 'fits' ? 'text-win' : 'text-muted'}`}>
                    {r.fits === 'fits' && '✓ '}{ballName(picked.bag.ball, specs)}: {r.own}
                    {r.fits === 'fits' ? <span className="sr-only">, fits</span> : <span className="text-accent"> · {r.fits} than ideal</span>}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
    </section>
  )
}

// What people who play these for a living do on the closest published patterns.
function ProCard({ feet, flat }: { feet: number; flat: boolean }) {
  const event = closestEvent(feet)
  const play = closestPlay(feet)
  const tips = [coachTip(feet), ...(flat ? [FLAT_TIP] : [])]
  const length = (p: { pattern: string; feet: number }) => {
    const gap = Math.abs(p.feet - feet)
    return `${p.pattern}, ${p.feet} ft${gap > 0 ? ` (${gap} ft ${p.feet < feet ? 'shorter' : 'longer'})` : ', the same length'}`
  }
  return (
    <section>
      <SectionTitle>What the pros do</SectionTitle>
      <Card className="divide-y divide-line text-sm *:p-4">
        <div>
          <h3 className="font-medium">What they threw in {event.year}</h3>
          <p className="mb-2 text-muted">{event.event}: {length(event)}</p>
          <ul className="space-y-2">
            {event.thrown.map((t) => (
              <li key={t.who}>
                <span className="block font-medium text-accent">{t.who}{t.lefty && ', two-handed lefty'}</span>
                {t.ball}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="font-medium">Where they play</h3>
          <p className="mb-2 text-muted">{play.who}, {play.year}: {length(play)}</p>
          <p>{play.start} <span className="text-muted">Later:</span> {play.later}</p>
        </div>
        <div className="space-y-2">
          <h3 className="font-medium">What coaches say</h3>
          {tips.map((t) => <p key={t.tip}>{t.tip}</p>)}
        </div>
        <p className="text-xs text-muted">
          Boards count from your side. Sources:{' '}
          {[event.source, play.source, ...tips.map((t) => t.source)].map((s, i) => (
            <span key={s.url}>{i > 0 && ', '}<Source {...s} /></span>
          ))}.
        </p>
      </Card>
    </section>
  )
}

const Source = ({ label, url }: { label: string; url: string }) => (
  <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-ink">{label}</a>
)

function Slots({ value, max, onChange }: { value: number; max: number; onChange: (value: number) => void }) {
  const button = 'flex h-tap w-tap items-center justify-center rounded-lg bg-raised text-xl font-medium disabled:opacity-40'
  return (
    <Card className="flex items-center justify-between gap-3 p-3 pl-4">
      <span id="slots-label" className="font-medium">Balls I'm bringing</span>
      <div role="group" aria-labelledby="slots-label" className="flex items-center gap-1">
        <button type="button" aria-label="One less" disabled={value <= 1} onClick={() => onChange(value - 1)} className={button}>−</button>
        <span aria-live="polite" className="num w-10 text-center text-2xl font-semibold">{value}</span>
        <button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(value + 1)} className={button}>+</button>
      </div>
    </Card>
  )
}

function Fact({ value, children }: { value: string; children: ReactNode }) {
  return (
    <p className="flex gap-3">
      <span className="num w-16 shrink-0 font-semibold text-accent">{value}</span>
      <span>{children}</span>
    </p>
  )
}

function Group({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      <p className="mb-2 text-sm text-muted">{note}</p>
      {children}
    </div>
  )
}

// Tap a ball to see where to play it on the lane.
function BallList({ balls, picked, onPick }: { balls: Pick[]; picked: Pick | null; onPick: (ballId: string) => void }) {
  const specs = useGameStore((s) => s.ballSpecs)
  return (
    <ul className="space-y-2">
      {balls.map((p) => {
        const { ball, spec } = p.bag
        const on = p.bag.ball.id === picked?.bag.ball.id
        return (
          <li key={ball.id}>
            <button type="button" aria-pressed={on} onClick={() => onPick(ball.id)}
              className={`min-h-tap w-full rounded-xl bg-surface px-4 py-2 text-left transition active:bg-raised ${on ? 'ring-2 ring-accent' : 'ring-1 ring-line'}`}>
              <span className="block font-medium">{ballName(ball, specs)}</span>
              <span className="block text-sm">{KIND[p.category.cover]} cover, {p.category.core} core</span>
              <span className="block text-sm text-muted">
                {[
                  `${COVER[coverOf(p.bag)!]} ${ball.surface}`,
                  `${p.category.rg} RG ${spec!.rg}`,
                  `${p.category.differential} diff ${spec!.differential!.toFixed(3)}`,
                ].join(' · ')}
              </span>
              <span className="block text-sm text-muted">{formatLayout(ball.layout)} · {LAYOUT[p.category.layout]}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
