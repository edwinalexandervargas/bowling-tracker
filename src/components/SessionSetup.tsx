import { useMemo, useState, type FormEvent } from 'react'
import { useGameStore } from '../store/gameStore'
import type { Session, SessionType } from '../types'
import { validateSessionDraft, type SessionDraft, type SessionErrors } from '../sessions/validateSession'
import { savedLeagueNames } from '../sessions/savedLeagues'
import { resumePoint, resumableSession } from '../sessions/resume'
import { inputClass, inputErrorClass, primaryButton, toggleClass } from './styles'
import { Card } from './ui'

// The name field is labelled after the tab that is selected.
const TYPES: { value: SessionType; label: string; nameLabel: string; placeholder: string }[] = [
  { value: 'league', label: 'League', nameLabel: 'League name', placeholder: 'Thursday Night Mixed' },
  { value: 'tournament', label: 'Tournament', nameLabel: 'Tournament name', placeholder: 'City Championship' },
  { value: 'practice', label: 'Practice', nameLabel: 'Practice name (optional)', placeholder: 'Spare drills' },
]

const NEW_LEAGUE = '__new__' // dropdown value that swaps in the text box

// Shown on the Score tab when no session is active.
export function SessionSetup() {
  const patterns = useGameStore((s) => s.patterns)
  const startSession = useGameStore((s) => s.startSession)
  const startGame = useGameStore((s) => s.startGame)
  const sessions = useGameStore((s) => s.sessions)
  const leagues = useMemo(() => savedLeagueNames(sessions), [sessions])
  const resumeSession = useGameStore((s) => s.resumeSession)
  // A night that can be picked back up (entry is lost on sign-out, since it isn't synced)
  const resumable = useMemo(() => resumableSession(sessions, new Date()), [sessions])

  // League tab starts on the league bowled most recently, so league night is one tap.
  const [draft, setDraft] = useState<SessionDraft>(() => ({ type: 'league', eventName: leagues[0] ?? '', patternId: '' }))
  const [errors, setErrors] = useState<SessionErrors>({})
  // Typing a league not in the dropdown (or there are no saved leagues yet)
  const [typingLeague, setTypingLeague] = useState(false)
  const showLeaguePicker = draft.type === 'league' && leagues.length > 0
  // What the dropdown shows. Nights can arrive after this form opened (sync after sign-in),
  // so fall back to the newest league rather than an empty name the select can't display.
  const pickedLeague = leagues.includes(draft.eventName) ? draft.eventName : leagues[0]
  const draftToStart = showLeaguePicker && !typingLeague ? { ...draft, eventName: pickedLeague } : draft

  function setField(key: 'eventName' | 'patternId', value: string) {
    setDraft((d) => ({ ...d, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined })) // clear that field's error on edit
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const result = validateSessionDraft(draftToStart, patterns.map((p) => p.id))
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    // The validator returns setup fields only; id/date/games are filled here.
    const id = crypto.randomUUID()
    startSession({
      ...result.value,
      id,
      date: new Date().toISOString(),
      games: [],
    })
    startGame(id)
  }

  const selected = TYPES.find((t) => t.value === draft.type)!

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-md space-y-4">
      {resumable && <ContinueCard session={resumable} onContinue={() => resumeSession(resumable.id)} />}

      <h2 className="text-lg font-semibold">New session</h2>

      <div className="flex gap-2">
        {TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={draft.type === t.value}
            onClick={() => {
              // A league name doesn't carry over to a tournament or practice, and back on
              // League the most recent league is picked again.
              const eventName = t.value === 'league' ? (leagues[0] ?? '') : ''
              setDraft((d) => ({ ...d, type: t.value, eventName }))
              setTypingLeague(false)
              setErrors((e) => ({ ...e, eventName: undefined }))
            }}
            className={toggleClass(draft.type === t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {showLeaguePicker && (
        <label className="block">
          <span className="text-sm text-muted">{selected.nameLabel}</span>
          <select
            value={typingLeague ? NEW_LEAGUE : pickedLeague}
            onChange={(e) => {
              const picked = e.target.value
              setTypingLeague(picked === NEW_LEAGUE)
              setField('eventName', picked === NEW_LEAGUE ? '' : picked)
            }}
            className={inputClass}
          >
            {leagues.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
            <option value={NEW_LEAGUE}>New league…</option>
          </select>
        </label>
      )}

      {(!showLeaguePicker || typingLeague) && (
        <label className="block">
          <span className="text-sm text-muted">
            {showLeaguePicker ? 'New league name' : selected.nameLabel}
          </span>
          <input
            autoFocus={typingLeague}
            value={draft.eventName}
            onChange={(e) => setField('eventName', e.target.value)}
            placeholder={selected.placeholder}
            className={`${inputClass} ${errors.eventName ? inputErrorClass : ''}`}
          />
          {errors.eventName && <span className="text-xs text-danger">{errors.eventName}</span>}
        </label>
      )}

      <label className="block">
        <span className="text-sm text-muted">Pattern</span>
        <select
          value={draft.patternId}
          onChange={(e) => setField('patternId', e.target.value)}
          className={`${inputClass} ${errors.patternId ? inputErrorClass : ''}`}
        >
          <option value="">House shot</option>
          {patterns.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.length !== undefined && ` (${p.length} ft)`}
            </option>
          ))}
        </select>
        {errors.patternId && <span className="text-xs text-danger">{errors.patternId}</span>}
      </label>

      <button type="submit" className={`${primaryButton} w-full`}>
        Start session
      </button>
    </form>
  )
}

// Offered above New session when the newest night was left partway or bowled today.
function ContinueCard({ session, onContinue }: { session: Session; onContinue: () => void }) {
  const point = resumePoint(session)
  const where = point
    ? `Game ${point.gameIndex + 1}, frame ${point.frameIndex + 1}`
    : `Game ${session.games.length + 1}`
  const date = new Date(session.date)
  const day = date.toDateString() === new Date().toDateString()
    ? 'Today'
    : date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  const name = session.eventName || TYPES.find((t) => t.value === session.type)!.label

  return (
    <Card className="flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="truncate font-medium">{name}</p>
        <p className="text-sm text-muted">{day} · {where}</p>
      </div>
      <button type="button" onClick={onContinue} className={`${primaryButton} shrink-0`}>
        Continue
      </button>
    </Card>
  )
}
