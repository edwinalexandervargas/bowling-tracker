import { useGameStore } from '../store/gameStore'
import { count } from '../format'
import { dangerButton, secondaryButton } from './styles'

// Second tap of "Delete night": the night and every game in it go for good.
// Same look as "Reset nights and scores" on Profile. No browser dialog.
export function DeleteNightConfirm({ sessionId, onDone, onDeleted }: {
  sessionId: string
  onDone: () => void      // either button: close the confirm step
  onDeleted?: () => void  // after deleting, e.g. leave a screen for a night that no longer exists
}) {
  const games = useGameStore((s) => s.sessions.find((x) => x.id === sessionId)?.games.length ?? 0)
  const deleteSession = useGameStore((s) => s.deleteSession)

  return (
    <div className="w-full max-w-xs space-y-3 rounded-xl bg-surface p-4 ring-1 ring-danger">
      <p role="alert" className="text-sm">
        Delete this night and its {count(games, 'game')}? This can't be undone.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            deleteSession(sessionId)
            onDone()
            onDeleted?.()
          }}
          className={`${dangerButton} flex-1`}
        >
          Delete night
        </button>
        <button type="button" onClick={onDone} className={`${secondaryButton} flex-1`}>
          Cancel
        </button>
      </div>
    </div>
  )
}
