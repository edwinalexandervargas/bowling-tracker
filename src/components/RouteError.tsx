import { Link, isRouteErrorResponse, useRouteError } from 'react-router'
import { primaryButton, secondaryButton } from './styles'

// errorElement for the router. React Router catches errors thrown while a route
// renders, so they never reach AppError; without this you get its
// "Unexpected Application Error!" developer page instead.
export function RouteError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : String(error)

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="display text-xl">Something went wrong</h1>
      <p className="text-sm text-muted">Your scores are still saved on this device.</p>
      <div className="flex flex-wrap justify-center gap-3">
        {/* reloadDocument: a full page load, so the broken render state is thrown away */}
        <Link to="/" reloadDocument className={primaryButton}>
          Back to Home
        </Link>
        <button type="button" onClick={() => window.location.reload()} className={secondaryButton}>
          Reload
        </button>
      </div>
      <p className="num max-w-sm text-xs break-words text-muted/70">{message}</p>
    </div>
  )
}
