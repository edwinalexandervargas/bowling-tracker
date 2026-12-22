import { useMemo } from 'react'
import type { Hand, OilSheet } from '../types'
import { BOARDS, boardVolumes, LANE_FEET, laneAreas } from '../oil/oil'

// Drawing units. The lane is stretched sideways: to scale it would be a 60 ft sliver.
const W = 300
const LANE_X = 38
const BOARD_W = 6
const FOOT_H = 8
const PINS_H = 46
const FOUL_Y = PINS_H + LANE_FEET * FOOT_H
const BARS_Y = FOUL_Y + 34          // top of the oil-per-board bars
const BARS_H = 60
const H = BARS_Y + BARS_H + 6

const LANE_W = BOARDS * BOARD_W
const left = (board: number) => LANE_X + (board - 1) * BOARD_W
const middle = (board: number) => left(board) + BOARD_W / 2
const y = (feet: number) => FOUL_Y - feet * FOOT_H

const ARROWS = [[5, 12.5], [10, 13.3], [15, 14.2], [20, 15], [25, 14.2], [30, 13.3], [35, 12.5]]
const PINS = [0, 1, 2, 3].flatMap((row) => Array.from({ length: row + 1 }, (_, i) => ({ row, x: middle(20) + (i - row / 2) * 58 })))

// The lane as the bowler sees it from the foul line, painted with the oil from a pattern
// sheet, over bars of how much oil each board gets. Boards are numbered from the bowler's side.
export function LaneMap({ sheet, hand = 'right', className = '' }: { sheet: OilSheet; hand?: Hand; className?: string }) {
  const areas = useMemo(() => laneAreas(sheet), [sheet])
  const volumes = useMemo(() => boardVolumes(sheet), [sheet])
  const most = Math.max(...volumes, 1)

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Lane map. Oil runs to ${areas[0]?.far ?? 0} feet. The middle board gets ${volumes[19]} microliters, board 5 gets ${volumes[4]} on the left and ${volumes[34]} on the right.`}
      className={className}
    >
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
          fill="var(--color-oil)"
          fillOpacity={0.16 + a.strength * 0.7}
        />
      ))}

      {[5, 10, 15, 20, 25, 30, 35].map((b) => (
        <line key={b} x1={middle(b)} x2={middle(b)} y1={y(LANE_FEET)} y2={FOUL_Y} stroke="var(--color-on-lane)" strokeOpacity="0.25" strokeWidth="0.5" />
      ))}
      {ARROWS.map(([b, feet]) => (
        <path key={b} d={`M${middle(b) - 3} ${y(feet) + 5}L${middle(b)} ${y(feet) - 5}L${middle(b) + 3} ${y(feet) + 5}Z`} fill="var(--color-ink)" />
      ))}

      {[0, 10, 20, 30, 40, 50, 60].map((feet) => (
        <text key={feet} x={LANE_X - 6} y={y(feet) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">
          {feet === 60 ? '60 ft' : feet}
        </text>
      ))}
      {[5, 10, 15, 20, 25, 30, 35].map((n) => (
        <text key={n} x={middle(hand === 'left' ? n : BOARDS + 1 - n)} y={FOUL_Y + 16} textAnchor="middle" fontSize="11" fill="var(--color-muted)">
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
