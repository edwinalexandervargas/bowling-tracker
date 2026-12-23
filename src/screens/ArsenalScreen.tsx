import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useGameStore } from '../store/gameStore'
import { formatLayout } from '../arsenal/formatLayout'
import { COVERSTOCKS, findCoverstock, type Coverstock } from '../arsenal/coverstocks'
import { groupByBrand } from '../arsenal/groupByBrand'
import { isControl, rankBalls, type RankedBall } from '../arsenal/strength'
import { count } from '../format'
import { Card, Page, SectionTitle, Segmented } from '../components/ui'
import { Icon } from '../components/Icon'
import { primaryButton } from '../components/styles'

type Order = 'strength' | 'added'
const ORDERS: { key: Order; label: string }[] = [{ key: 'strength', label: 'Strongest first' }, { key: 'added', label: 'As added' }]
const SHAPES = { smooth: 'Smooth arc', medium: 'In between', sharp: 'Sharp at the end' }
const BRANDS = ['Storm', 'Brunswick'] as const

export function ArsenalScreen() {
  const balls = useGameStore((s) => s.balls)
  const ballSpecs = useGameStore((s) => s.ballSpecs)
  const [order, setOrder] = useState<Order>('strength')

  const ranked = useMemo(() => rankBalls(balls, ballSpecs), [balls, ballSpecs])
  const shown = order === 'strength' ? ranked : balls.map((b) => ranked.find((r) => r.ball.id === b.id)!)
  const owned = new Set(ranked.map((r) => findCoverstock(r.spec?.coverstock)))

  return (
    <Page
      title="Arsenal"
      wide
      action={<Link to="/arsenal/new" className={primaryButton}>Add ball</Link>}
    >
      {balls.length === 0 ? (
        <Card className="p-6 text-muted">No balls yet. Add the first one to keep its layout and surface on file.</Card>
      ) : (
        <>
          <div className="max-w-sm">
            <Segmented label="Order" options={ORDERS} value={order} onChange={setOrder} />
          </div>
          {groupByBrand(shown).map(({ brand, items }) => (
            <section key={brand} className="space-y-3">
              <SectionTitle>{brand} · {count(items.length, 'ball')}</SectionTitle>
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {items.map((r) => (
                  <li key={r.ball.id}><BallCard {...r} rank={r.strength ? ranked.indexOf(r) + 1 : null} /></li>
                ))}
              </ul>
            </section>
          ))}
          <p className="text-xs text-muted">
            # is the rank across the whole bag. Hook is how much, out of 100: half cover and surface, half RG and differential. Shape is how it turns. It compares the balls in this bag and doesn't include the layout. ~ means the maker hasn't compared that cover with its others.
          </p>
          <section className="space-y-3">
            <SectionTitle>Covers, strongest first</SectionTitle>
            <div className="grid gap-3 md:grid-cols-2">
              {BRANDS.map((brand) => <Covers key={brand} brand={brand} owned={owned} />)}
            </div>
          </section>
        </>
      )}
    </Page>
  )
}

function BallCard({ ball, spec, strength, rank }: RankedBall & { rank: number | null }) {
  return (
    // The whole card is the link, so the target is as big as it can be
    <Link
      to={`/arsenal/${ball.id}`}
      className="flex h-full flex-col gap-3 rounded-xl bg-surface p-4 ring-1 ring-line transition active:bg-raised"
    >
      <div className="flex w-full items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {rank && <span className="num mr-2 text-accent">#{rank}</span>}
            {ball.nickname ?? spec?.name ?? 'Unknown ball'}
          </p>
          <p className="num mt-1 text-lg">
            {ball.layout.system === '2ls' ? '2LS' : 'Dual angle'} {formatLayout(ball.layout)}
          </p>
          <p className="text-sm text-muted">
            {[spec?.coverstock, ball.surface, ball.weight && `${ball.weight} lb`].filter(Boolean).join(' · ')}
          </p>
        </div>
        <span className="flex items-center gap-1 text-sm font-medium text-accent">
          Edit
          <Icon name="back" className="h-4 w-4 rotate-180" />
        </span>
      </div>
      {strength ? (
        <dl className="mt-auto w-full space-y-1.5 text-sm">
          <div className="flex gap-3"><dt className="w-12 shrink-0 text-muted">Shape</dt><dd>{SHAPES[strength.shape]}{isControl(strength) && ', a control ball'}</dd></div>
          <Bar label="Hook" value={strength.total} strong estimated={strength.estimated} />
          <Bar label="Cover" value={strength.cover} />
          <Bar label="Core" value={strength.core} detail={`RG ${spec!.rg}, diff ${spec!.differential!.toFixed(3)}`} />
        </dl>
      ) : (
        <p className="mt-auto text-sm text-muted">Add a coverstock, RG and differential to rank it.</p>
      )}
    </Link>
  )
}

function Bar({ label, value, detail, strong, estimated }: { label: string; value: number; detail?: string; strong?: boolean; estimated?: boolean }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <dt className={`w-12 shrink-0 ${strong ? 'font-medium' : 'text-muted'}`}>{label}</dt>
        <dd className="flex flex-1 items-center gap-3">
          <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
            <span className={`block h-full rounded-full ${strong ? 'bg-accent' : 'bg-muted'}`} style={{ width: `${value}%` }} />
          </span>
          <span className={`num w-9 text-right ${strong ? 'font-semibold' : 'text-muted'}`}>{estimated && '~'}{value}</span>
        </dd>
      </div>
      {detail && <p className="pl-15 text-xs text-muted">{detail}</p>}
    </div>
  )
}

function Covers({ brand, owned }: { brand: (typeof BRANDS)[number]; owned: Set<Coverstock | null> }) {
  return (
    <details className="group rounded-xl bg-surface ring-1 ring-line">
      <summary className="flex min-h-tap cursor-pointer list-none items-center justify-between px-4 font-medium [&::-webkit-details-marker]:hidden">
        {brand}
        <Icon name="back" className="h-4 w-4 -rotate-90 text-accent transition group-open:rotate-90" />
      </summary>
      <ol className="space-y-2.5 px-4 pb-4 text-sm">
        {COVERSTOCKS.filter((c) => c.brand === brand).map((c) => (
          <li key={c.name} className="flex gap-3">
            <span className="num w-10 shrink-0 text-right text-muted">{c.estimated && '~'}{c.grade * 20}</span>
            <span>
              <span className={owned.has(c) ? 'font-medium text-accent' : 'font-medium'}>{c.name}{owned.has(c) && ' (in your bag)'}</span>
              <span className="block text-muted">{c.about}</span>
            </span>
          </li>
        ))}
      </ol>
    </details>
  )
}
