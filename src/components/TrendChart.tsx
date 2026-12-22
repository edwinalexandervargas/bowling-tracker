import { useId, useMemo, useState } from 'react'
import { count } from '../format'
import { trendGeometry, TREND_H as H, TREND_W as W } from '../charts/trendGeometry'

// Smooth area chart of game scores with a score scale and an average line. Tap or drag to scrub.
// The drawing stretches to fill the card; text and the dot are HTML on top, so they don't stretch.
export function TrendChart({ values, average }: { values: number[]; average: number | null }) {
  const id = useId()
  const [active, setActive] = useState<number | null>(null)

  const geometry = useMemo(() => trendGeometry(values, average), [values, average])

  // Fewer than two completed games: nothing to draw yet.
  if (!geometry) return null
  const { points, ticks, line, area, avgY } = geometry
  const top = (y: number) => `${(y / H) * 100}%`

  // Clamp: a scrub position kept from a longer list (tap, then switch period) would point past the end.
  const shownIndex = Math.min(active ?? points.length - 1, points.length - 1)
  const shown = points[shownIndex]
  const scrub = (clientX: number, el: Element) => {
    const r = el.getBoundingClientRect()
    const i = Math.round(((clientX - r.left) / r.width) * (values.length - 1))
    setActive(Math.max(0, Math.min(values.length - 1, i)))
  }

  return (
    <div className="relative">
      <div className="mb-2 flex items-baseline justify-between text-xs text-muted">
        <span>{active === null ? 'Latest game' : `Game ${shownIndex + 1} of ${values.length}`}</span>
        <span className="num text-xl font-semibold text-ink">{shown.v}</span>
      </div>
      <div className="flex gap-2">
        {/* Score scale */}
        <div aria-hidden="true" className="num relative w-6 shrink-0 text-right text-xs text-muted">
          {ticks.map((t) => (
            <span key={t.v} className="absolute right-0 -translate-y-1/2" style={{ top: top(t.y) }}>
              {t.v}
            </span>
          ))}
        </div>
        <div
          className="relative h-36 min-w-0 flex-1 touch-none"
          onPointerDown={(e) => scrub(e.clientX, e.currentTarget)}
          onPointerMove={(e) => (e.buttons || e.pointerType === 'mouse') && scrub(e.clientX, e.currentTarget)}
          onPointerLeave={() => setActive(null)}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
            role="img"
            aria-label={`Trend of ${count(values.length, 'game')}, from ${Math.min(...values)} to ${Math.max(...values)}`}
          >
            <defs>
              <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.45" />
                <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {ticks.map((t) => (
              <line key={t.v} x1="0" x2={W} y1={t.y} y2={t.y} stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />
            ))}
            <path d={area} fill={`url(#${id}-fill)`} />
            {avgY !== null && (
              <line x1="0" x2={W} y1={avgY} y2={avgY} stroke="var(--color-ink)" strokeOpacity="0.45" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            )}
            <path d={line} fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <line x1={shown.x} x2={shown.x} y1="0" y2={H} stroke="var(--color-ink)" strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />
          </svg>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-3 ring-ink/25"
            style={{ left: `${(shown.x / W) * 100}%`, top: top(shown.y) }}
          />
        </div>
      </div>
      {average !== null && <p className="mt-1 text-right text-xs text-muted">Dashed line: average {average}</p>}
    </div>
  )
}
