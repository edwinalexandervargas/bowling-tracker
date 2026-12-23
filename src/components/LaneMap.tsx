import { useId, useMemo } from 'react'
import type { Hand, OilSheet } from '../types'
import { ARROW_FEET, boardAt, lineZones, POCKET, type Line } from '../oil/lines'
import { BOARDS, boardVolumes, LANE_FEET, laneAreas } from '../oil/oil'

// Drawing units. The lane is stretched sideways: to scale it would be a 60 ft sliver.
const W = 300
const LANE_X = 38
const BOARD_W = 6.6
const FOOT_H = 8
const PINS_H = 46
const FOUL_Y = PINS_H + LANE_FEET * FOOT_H
const BARS_Y = FOUL_Y + 34          // top of the oil-per-board bars
const BARS_H = 60
const H = BARS_Y + BARS_H + 6

const FILM = 0.16                   // how strongly the thin film shows
// Deepens the light end, so the steps stand out as they do on a printed sheet
const shade = (strength: number) => 1 - (1 - strength) ** 2

const LANE_W = BOARDS * BOARD_W
const left = (board: number) => LANE_X + (board - 1) * BOARD_W
const middle = (board: number) => left(board) + BOARD_W / 2
const y = (feet: number) => FOUL_Y - feet * FOOT_H

// The joins between the boards
const SEAMS = Array.from({ length: BOARDS - 1 }, (_, i) => `M${left(i + 2)} ${y(LANE_FEET)}V${FOUL_Y}`).join('')

const ARROWS = [[5, 12.5], [10, 13.3], [15, 14.2], [20, 15], [25, 14.2], [30, 13.3], [35, 12.5]]
const PINS = [0, 1, 2, 3].flatMap((row) => Array.from({ length: row + 1 }, (_, i) => ({ row, x: middle(20) + (i - row / 2) * 58 })))

// The lane as the bowler sees it from the foul line, painted with the oil from a pattern
// sheet, over bars of how much oil each board gets. Boards are numbered from the bowler's side.
export function LaneMap({ sheet, line, hand = 'right', className = '' }: {
  sheet: OilSheet
  line?: Line       // drawn on top of the oil
  hand?: Hand
  className?: string
}) {
  const areas = useMemo(() => laneAreas(sheet), [sheet])
  const volumes = useMemo(() => boardVolumes(sheet), [sheet])
  const most = Math.max(...volumes, 1)
  const thinning = useId()

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Lane map. Oil runs to ${areas[0]?.far ?? 0} feet. The middle board gets ${volumes[19]} microliters, board 5 gets ${volumes[4]} on the left and ${volumes[34]} on the right.${line ? ` The suggested line starts on board ${line.laydown}, crosses the arrows at board ${line.arrows} and turns at board ${line.breakpoint}.` : ''}`}
      className={className}
    >
      <defs>
        {/* Full at the foul line end, a third of it left at the far end */}
        <linearGradient id={thinning} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="var(--color-oil)" />
          <stop offset="1" stopColor="var(--color-oil)" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      {PINS.map((p, i) => (
        <circle key={i} cx={p.x} cy={PINS_H - 6 - p.row * 10.5} r="4" fill="var(--color-ink)" />
      ))}

      <rect x={LANE_X} y={y(LANE_FEET)} width={LANE_W} height={LANE_FEET * FOOT_H} fill="var(--color-lane)" />
      {areas.map((a, i) => (
        <rect
          key={i}
          x={left(a.left)}
          y={y(a.far)}
          width={(a.right - a.left + 1) * BOARD_W}
          height={(a.far - a.near) * FOOT_H}
          fill={a.thins ? `url(#${thinning})` : 'var(--color-oil)'}
          fillOpacity={a.strength === 0 ? FILM : shade(a.strength)}
        />
      ))}

      {/* Every board, with each fifth one shaded so they can be counted */}
      {[5, 10, 15, 20, 25, 30, 35].map((b) => (
        <rect key={b} x={left(b)} y={y(LANE_FEET)} width={BOARD_W} height={LANE_FEET * FOOT_H} fill="var(--color-on-lane)" fillOpacity="0.16" />
      ))}
      <path d={SEAMS} stroke="var(--color-on-lane)" strokeOpacity="0.35" strokeWidth="0.5" />
      {ARROWS.map(([b, feet]) => (
        <path key={b} d={`M${middle(b) - 3} ${y(feet) + 5}L${middle(b)} ${y(feet) - 5}L${middle(b) + 3} ${y(feet) + 5}Z`} fill="var(--color-ink)" />
      ))}

      {line && <Path line={line} hand={hand} />}

      {[0, 10, 20, 30, 40, 50, 60].map((feet) => (
        <text key={feet} x={LANE_X - 6} y={y(feet) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">
          {feet === 60 ? '60 ft' : feet}
        </text>
      ))}
      {[5, 10, 15, 20, 25, 30, 35].map((n) => (
        <text key={n} x={middle(boardAt(n, hand))} y={FOUL_Y + 16} textAnchor="middle" fontSize="11" fill="var(--color-muted)">
          {n}
        </text>
      ))}

      {volumes.map((v, i) => (
        <rect
          key={i}
          x={left(i + 1) + 0.75}
          y={BARS_Y + BARS_H * (1 - v / most)}
          width={BOARD_W - 1.5}
          height={(BARS_H * v) / most}
          fill="var(--color-accent)"
        />
      ))}
      <line x1={LANE_X} x2={LANE_X + LANE_W} y1={BARS_Y + BARS_H} y2={BARS_Y + BARS_H} stroke="var(--color-line)" />
      <text x={LANE_X - 6} y={BARS_Y + 8} textAnchor="end" fontSize="11" fill="var(--color-muted)">{most}</text>
      <text x={LANE_X - 6} y={BARS_Y + BARS_H} textAnchor="end" fontSize="11" fill="var(--color-muted)">0</text>
    </svg>
  )
}

// The area to play: through the arrows to the breakpoint, then narrowing into the pocket.
// The line runs down the middle of exact boards; the band is how far off it is still fine.
function Path({ line, hand }: { line: Line; hand: Hand }) {
  const zones = lineZones(line)
  const at = (board: number, feet: number) => `${middle(boardAt(board, hand))} ${y(feet)}`
  const { breakpointFeet: turn } = line
  // Curves bend from just past the breakpoint
  const edge = (side: 'from' | 'to') => {
    const pocket = POCKET + (side === 'from' ? -0.75 : 0.75)
    return { start: at(zones.laydown[side], 0), arrows: at(zones.arrows[side], ARROW_FEET), turn: at(zones.breakpoint[side], turn), bend: at(zones.breakpoint[side], turn + 4), pocket: at(pocket, LANE_FEET) }
  }
  const a = edge('from')
  const b = edge('to')
  const band = `M${a.start}L${a.arrows}L${a.turn}Q${a.bend} ${a.pocket}L${b.pocket}Q${b.bend} ${b.turn}L${b.arrows}L${b.start}Z`
  const centre = `M${at(line.laydown, 0)}L${at(line.arrows, ARROW_FEET)}L${at(line.breakpoint, turn)}Q${at(line.breakpoint, turn + 4)} ${at(POCKET, LANE_FEET)}`
  return (
    <g strokeLinejoin="round">
      <path d={band} fill="var(--color-path)" fillOpacity="0.35" stroke="var(--color-path)" strokeWidth="0.75" />
      <path d={centre} fill="none" stroke="var(--color-ink)" strokeWidth="2" />
      <Mark board={line.laydown} feet={0} edge={zones.laydown.to} labelFeet={1.5} hand={hand} />
      {/* Above the arrows, so none of them is covered */}
      <Mark board={line.arrows} feet={ARROW_FEET} edge={zones.arrows.to} labelFeet={17.4} hand={hand} />
      <Mark board={line.breakpoint} feet={turn} edge={zones.breakpoint.to} labelFeet={turn} hand={hand} />
    </g>
  )
}

// A dot on the exact board, with its number beside the band, on the side away from the gutter.
function Mark({ board, feet, edge, labelFeet, hand }: { board: number; feet: number; edge: number; labelFeet: number; hand: Hand }) {
  const x = middle(boardAt(edge, hand)) + (hand === 'left' ? 18 : -18)
  return (
    <g>
      <circle cx={middle(boardAt(board, hand))} cy={y(feet)} r="4" fill="var(--color-accent)" stroke="var(--color-page)" strokeWidth="1.25" />
      <rect x={x - 12} y={y(labelFeet) - 9} width="24" height="18" rx="5" fill="var(--color-page)" />
      <text x={x} y={y(labelFeet) + 4.5} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--color-accent)">{board}</text>
    </g>
  )
}
