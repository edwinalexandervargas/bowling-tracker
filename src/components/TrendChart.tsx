import { useMemo, useState } from 'react'
import { count } from '../format'
import type { Trend } from '../stats/trend'
import { trendGeometry, TREND_H as H, TREND_W as W } from '../charts/trendGeometry'

// A dot for every game or night with its score, a score scale and an average line. Tap or drag to pick one.
// The drawing stretches to fill the card; text and the dots are HTML on top, so they don't stretch.
const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export function TrendChart({ trend, average }: { trend: Trend; average: number | null }) {
  const [active, setActive] = useState<number | null>(null)

  const { by, dots } = trend
  const values = useMemo(() => dots.map((d) => d.value), [dots])
  const geometry = useMemo(() => trendGeometry(values, average), [values, average])

  // Fewer than two dots: nothing to draw yet.
  if (!geometry) return null
  const { points, ticks, line, avgY } = geometry
  const top = (y: number) => `${(y / H) * 100}%`

  // Clamp: a scrub position kept from a longer list (tap, then switch period) would point past the end.
  const shownIndex = Math.min(active ?? points.length - 1, points.length - 1)
  const shown = points[shownIndex]
  const dot = dots[shownIndex]
  const when = active === null ? `Latest ${by}` : shortDate(dot.date)
  const crowded = values.length > 40
  const scrub = (clientX: number, el: Element) => {
    const r = el.getBoundingClientRect()
    const i = Math.round(((clientX - r.left) / r.width) * (values.length - 1))
    setActive(Math.max(0, Math.min(values.length - 1, i)))
  }

  return (
    <div className="relative">
      <div className="mb-2 flex items-baseline justify-between text-xs text-muted">
        <span className="min-w-0 truncate">
          {when}
          {by === 'night' ? ` · ${dot.scores.join(', ')}` : active !== null && ` · Game ${dot.gameNumber}`}
        </span>
        <span className="shrink-0 pl-3">
          {by === 'night' && 'Average '}
          <span className="num text-xl font-semibold text-ink">{shown.v}</span>
        </span>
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
          className="relative mx-3 h-40 min-w-0 flex-1 touch-none"
          onPointerDown={(e) => scrub(e.clientX, e.currentTarget)}
          onPointerMove={(e) => (e.buttons || e.pointerType === 'mouse') && scrub(e.clientX, e.currentTarget)}
          // A finger lifting also "leaves": keep the tapped dot on show, only a mouse lets go.
          onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
            role="img"
            aria-label={`Trend of ${count(values.length, by)}, from ${Math.min(...values)} to ${Math.max(...values)}`}
          >
            {ticks.map((t) => (
              <line key={t.v} x1="0" x2={W} y1={t.y} y2={t.y} stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />
            ))}
            {avgY !== null && (
              <line x1="0" x2={W} y1={avgY} y2={avgY} stroke="var(--color-ink)" strokeOpacity="0.45" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            )}
            <path d={line} fill="none" stroke="var(--color-accent)" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <line x1={shown.x} x2={shown.x} y1="0" y2={H} stroke="var(--color-ink)" strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />
          </svg>
          {points.map((p, i) => {
            const picked = i === shownIndex
            const look = picked ? 'z-10 h-2.5 w-2.5 bg-ink ring-3 ring-ink/25' : crowded ? 'h-1 w-1 bg-accent' : 'h-2 w-2 bg-accent'
            return (
              <span
                key={i}
                aria-hidden="true"
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${look}`}
                style={{ left: `${(p.x / W) * 100}%`, top: top(p.y) }}
              >
                {p.label && (
                  <span
                    className={`num absolute left-1/2 -translate-x-1/2 rounded-sm bg-surface px-0.5 text-xs font-semibold text-ink ${p.label === 'above' ? 'bottom-full mb-1' : 'top-full mt-1'}`}
                  >
                    {p.v}
                  </span>
                )}
              </span>
            )
          })}
        </div>
      </div>
      {average !== null && <p className="mt-1 text-right text-xs text-muted">{by === 'night' && 'Each dot is a night. '}Dashed line: average {average}</p>}
    </div>
  )
}
