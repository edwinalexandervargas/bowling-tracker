export type Credentials = { email: string; password: string }
export type CredentialErrors = Partial<Record<keyof Credentials, string>>

export type NewPassword = { password: string; again: string }
export type NewPasswordErrors = Partial<Record<keyof NewPassword, string>>

export const MIN_PASSWORD = 8

export function emailError(email: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : 'Enter a valid email'
}

const passwordError = (password: string) =>
  password.length < MIN_PASSWORD ? `At least ${MIN_PASSWORD} characters` : null

// Client-side checks before calling Supabase. Returns {} when valid.
export function validateCredentials({ email, password }: Credentials): CredentialErrors {
  const errors: CredentialErrors = {}
  const badEmail = emailError(email)
  const badPassword = passwordError(password)
  if (badEmail) errors.email = badEmail
  if (badPassword) errors.password = badPassword
  return errors
}

// One problem at a time: a second box can't match a password that has to change anyway.
export function validateNewPassword({ password, again }: NewPassword): NewPasswordErrors {
  const badPassword = passwordError(password)
  if (badPassword) return { password: badPassword }
  return password === again ? {} : { again: "The two passwords don't match" }
}
