import { useState } from 'react'
import type { Game } from '../types'
import { useGameStore } from '../store/gameStore'
import { addFoul, addShot, nextShotContext } from '../game/game'
import { canFixFrame, clearFrame } from '../game/replaceFrame'
import { frameMarks } from '../game/shotMark'
import { pinsStanding } from '../pins/pins'
import { isFrameComplete } from '../scoring/frame'
import { PinDeck } from './PinDeck'
import { Scoresheet } from './Scoresheet'
import { quietTextButton } from './styles'

type FrameFixerProps = {
  sessionId: string
  game: Game
  onDone: () => void     // saved or cancelled
  className: string      // lays out the two halves: scoresheet, then pins
  showLeaves?: boolean
}

// "Fix a frame": pick a finished frame, then enter it again. The new balls live here
// until the frame is complete, so the saved frame (and score) stays put until then and
// cancelling loses nothing. Frames are picked from big buttons rather than the
// scoresheet, whose columns are about 30px wide on a phone.
export function FrameFixer({ sessionId, game, onDone, className, showLeaves }: FrameFixerProps) {
  const fixFrame = useGameStore((s) => s.fixFrame)
  const [frameIndex, setFrameIndex] = useState<number | null>(null)
  const [draft, setDraft] = useState(game)

  const pick = (i: number) => {
    setFrameIndex(i)
    setDraft(clearFrame(game, i))
  }

  const cancel = (
    <button type="button" onClick={onDone} className={quietTextButton}>
      Cancel
    </button>
  )

  if (frameIndex === null) {
    return (
      <div className={className}>
        <div className="space-y-3 short:space-y-2">
          <Scoresheet game={game} currentFrame={-1} showLeaves={showLeaves} />
          <div className="text-center">
            <p className="text-lg font-medium short:text-base">Which frame is wrong?</p>
            <p className="text-sm text-muted">You'll enter every ball in it again.</p>
          </div>
        </div>
        <div className="mt-auto flex flex-col items-center gap-2 md:mt-0 short:mt-0">
          <div className="grid w-full max-w-xs grid-cols-5 gap-2">
            {Array.from({ length: 10 }, (_, i) => {
              const marks = frameMarks(game.frames[i]?.shots ?? [])
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => pick(i)}
                  disabled={!canFixFrame(game, i)}
                  aria-label={`Frame ${i + 1}${marks ? `: ${marks}` : ''}`}
                  className="num flex min-h-16 flex-col items-center justify-center rounded-lg bg-surface ring-1 ring-line transition active:scale-95 disabled:opacity-40 disabled:active:scale-100 short:min-h-13"
                >
                  <span className="text-xs text-muted">{i + 1}</span>
                  <span className="text-lg font-semibold">{marks || '\u00a0'}</span>
                </button>
              )
            })}
          </div>
          {cancel}
        </div>
      </div>
    )
  }

  const { pinsBefore, isFreshRack } = nextShotContext(draft, frameIndex)
  const entered = draft.frames[frameIndex].shots

  const throwBall = (next: Game) => {
    const { shots } = next.frames[frameIndex]
    if (!isFrameComplete(shots, frameIndex)) {
      setDraft(next)
      return
    }
    fixFrame(sessionId, game.id, frameIndex, shots)
    onDone()
  }

  return (
    <div className={className}>
      <div className="space-y-3 short:space-y-2">
        <Scoresheet game={game} currentFrame={frameIndex} showLeaves={showLeaves} />
        <div className="text-center">
          <p className="text-lg font-medium short:text-base">
            Fixing frame {frameIndex + 1} · Ball {entered.length + 1}
          </p>
          <p className="text-sm text-muted">
            Was <span className="num font-semibold text-ink">{frameMarks(game.frames[frameIndex].shots)}</span>
            {entered.length > 0 && (
              <>
                {' · '}Now <span className="num font-semibold text-ink">{frameMarks(entered)}</span>
              </>
            )}
            {' · '}
            {isFreshRack ? 'Fresh rack' : `Pins up: ${pinsStanding(pinsBefore).join(', ')}`}
          </p>
        </div>
      </div>
      <div className="mt-auto flex flex-col items-center md:mt-0 short:mt-0">
        {/* key clears the taps for every new ball */}
        <PinDeck
          key={`${frameIndex}-${entered.length}`}
          onConfirm={(pinsAfter) => throwBall(addShot(draft, frameIndex, pinsAfter))}
          onFoul={() => throwBall(addFoul(draft, frameIndex))}
          pinsBefore={pinsBefore}
          isFreshRack={isFreshRack}
        />
        <div className="flex w-full max-w-xs items-center justify-between">
          <button type="button" onClick={() => setFrameIndex(null)} className={quietTextButton}>
            Pick another frame
          </button>
          {cancel}
        </div>
      </div>
    </div>
  )
}
