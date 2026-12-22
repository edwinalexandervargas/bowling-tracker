import { useId, useState } from 'react'
import { Icon } from './Icon'
import { inputClass } from './styles'

// A password box with an eye to show what's typed. Always starts hidden.
export function PasswordField({ label, value, onChange, error, autoComplete }: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  autoComplete: 'current-password' | 'new-password'
}) {
  const id = useId()
  const [visible, setVisible] = useState(false)

  return (
    <div>
      <label htmlFor={id} className="text-sm text-muted">{label}</label>
      <div className="relative">
        {/* While it shows, this is an ordinary text box: stop phones capitalising or correcting
            it, and browsers sending it to a spell checker. Edge's own eye is hidden. */}
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${inputClass} pr-12 [&::-ms-reveal]:hidden`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-controls={id}
          className="absolute inset-y-0 right-0 flex w-tap items-center justify-center rounded-lg text-muted hover:text-ink"
        >
          <Icon name={visible ? 'eye-off' : 'eye'} />
        </button>
      </div>
      {error && <span id={`${id}-error`} role="alert" className="text-xs text-danger">{error}</span>}
    </div>
  )
}
