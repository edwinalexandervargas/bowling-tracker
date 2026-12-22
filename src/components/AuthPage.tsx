import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { KingpinMark } from './ui'
import { Icon } from './Icon'
import { textButton } from './styles'

// The frame around Sign in and the password screens. They stand on their own: no
// sidebar and no tab bar, so they need their own page padding and a way back.
export function AuthPage({ title, intro, back, children }: {
  title: string
  intro: ReactNode
  back?: { to: string; label: string }
  children: ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">
      {back && (
        <Link to={back.to} className={`${textButton} -ml-2 w-fit gap-1`}>
          <Icon name="back" className="h-4 w-4" />
          {back.label}
        </Link>
      )}
      <div className="mx-auto my-auto w-full max-w-md space-y-6 py-6">
        <div className="text-center">
          <KingpinMark ring className="mx-auto h-16 w-[4.5rem] text-ink" />
          <p className="display mt-3 text-xs tracking-[0.2em] text-accent uppercase">Kingpin</p>
          <h1 className="display mt-2 text-2xl">{title}</h1>
          <p className="mt-1 text-sm wrap-break-word text-muted">{intro}</p>
        </div>
        {children}
      </div>
    </div>
  )
}
