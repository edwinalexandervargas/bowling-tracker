import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useGameStore } from '../store/gameStore'
import { Scoresheet } from '../components/Scoresheet'
import { FrameFixer } from '../components/FrameFixer'
import { canFixFrame } from '../game/replaceFrame'
import { StatTile } from '../components/StatTile'
import { Page, Card } from '../components/ui'
import { gameScore, pct, fmtPct, shotStats } from '../stats/stats'
import { count } from '../format'
import { isUnfinishedNight } from '../sessions/unfinished'
import { DeleteNightConfirm } from '../components/DeleteNightConfirm'
import { primaryButton, quietDangerButton, quietTextButton } from '../components/styles'

const TYPE_LABEL = { league: 'League', tournament: 'Tournament', practice: 'Practice' } as const
const BACK = { to: '/nights', label: 'Nights' }

// One night: every game's scoresheet with leaves under each frame, plus the night's stats.
export function NightDetailScreen() {
  const { sessionId } = useParams()
  const session = useGameStore((s) => s.sessions.find((x) => x.id === sessionId))
  const patterns = useGameStore((s) => s.patterns)
  const liveSessionId = useGameStore((s) => s.activeEntry?.sessionId)
  const resumeSession = useGameStore((s) => s.resumeSession)
  const navigate = useNavigate()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [fixingGameId, setFixingGameId] = useState<string | null>(null)

  const frames = useMemo(() => session?.games.flatMap((g) => g.frames) ?? [], [session])
  const shots = useMemo(() => shotStats(frames), [frames])

  if (!session) {
    return (
      <Page title="Night not found" back={BACK}>
        <Card className="p-6 text-muted">That night doesn't exist anymore.</Card>
      </Page>
    )
  }

  const scores = session.games.map(gameScore)
  const done = scores.filter((x): x is number => x !== null)
  const series = done.length ? done.reduce((a, b) => a + b, 0) : null
  const pattern = patterns.find((p) => p.id === session.patternId)
  // An unfinished night offers Delete night in its own card, next to Continue.
  const finished = !isUnfinishedNight(session)
  const deleteConfirm = (
    <DeleteNightConfirm
      sessionId={session.id}
      onDone={() => setConfirmingDelete(false)}
      onDeleted={() => navigate('/nights', { replace: true })}
    />
  )

  return (
    <Page
      title={session.eventName ?? TYPE_LABEL[session.type]}
      back={BACK}
      wide
      action={finished && !confirmingDelete && (
        <button type="button" onClick={() => setConfirmingDelete(true)} className={`${quietDangerButton} -mr-2 shrink-0`}>
          Delete night
        </button>
      )}
    >
      <p className="-mt-3 text-sm text-muted">
        {new Date(session.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
        {' · '}{TYPE_LABEL[session.type]} · {pattern?.name ?? 'House shot'}
      </p>

      {finished && confirmingDelete && deleteConfirm}

      {session.games.length === 0 && <Card className="p-6 text-muted">No games bowled.</Card>}

      {/* A night left partway (not the live one): continue it or delete it.
          The live night has its own Delete night on the Score tab. */}
      {session.id !== liveSessionId && !finished && (
        <Card className="flex flex-col gap-3 p-4">
          <div>
            <p className="font-medium">Unfinished night</p>
            <p className="text-sm text-muted">
              {session.games.length === 0
                ? 'No games were bowled on this night.'
                : 'A game on this night was never finished. Pick it up where you left off, or delete the night.'}
            </p>
          </div>
          {confirmingDelete ? deleteConfirm : (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  resumeSession(session.id)
                  navigate('/score')
                }}
                className={primaryButton}
              >
                Continue night
              </button>
              <button type="button" onClick={() => setConfirmingDelete(true)} className={quietDangerButton}>
                Delete night
              </button>
            </div>
          )}
        </Card>
      )}

      {session.games.map((game, i) => (
        <section key={game.id} className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold text-muted">Game {i + 1}</h2>
            {scores[i] === null
              ? <span className="text-sm text-muted">In progress</span>
              : <span className="num text-xl font-semibold">{scores[i]}</span>}
          </div>
          {fixingGameId === game.id ? (
            <FrameFixer
              sessionId={session.id}
              game={game}
              onDone={() => setFixingGameId(null)}
              className="flex flex-col gap-4 pb-4"
              showLeaves
            />
          ) : (
            <>
              <Scoresheet game={game} currentFrame={-1} showLeaves />
              {canFixFrame(game, 0) && (
                <button
                  type="button"
                  onClick={() => setFixingGameId(game.id)}
                  aria-label={`Fix a frame in game ${i + 1}`}
                  className={quietTextButton}
                >
                  Fix a frame
                </button>
              )}
            </>
          )}
        </section>
      ))}

      <section className="grid grid-cols-3 gap-2 md:grid-cols-6">
        <StatTile label="Series" value={series} sub={count(done.length, 'game')} />
        <StatTile label="Strike %" value={fmtPct(pct(shots.strikes, shots.strikeChances))} sub={`${shots.strikes} of ${shots.strikeChances}`} />
        <StatTile label="Spare %" value={fmtPct(pct(shots.spares, shots.spareChances))} sub={`${shots.spares} of ${shots.spareChances}`} />
        <StatTile label="Single pin %" value={fmtPct(pct(shots.singlePinSpares, shots.singlePinChances))} />
        <StatTile label="Opens" value={shots.openFrames} />
        <StatTile label="Splits" value={shots.splits} sub={`${shots.splitsConverted} made`} />
      </section>
    </Page>
  )
}
