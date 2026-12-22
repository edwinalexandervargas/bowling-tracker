import { describe, it, expect } from 'vitest'
import { validateCredentials, validateNewPassword, emailError, MIN_PASSWORD } from './validateCredentials'

describe('validateCredentials', () => {
  it('accepts a valid email and long-enough password', () => {
    expect(validateCredentials({ email: ' edwin@example.com ', password: 'x'.repeat(MIN_PASSWORD) })).toEqual({})
  })

  it('rejects a malformed email', () => {
    expect(validateCredentials({ email: 'edwin@', password: 'x'.repeat(MIN_PASSWORD) })).toHaveProperty('email')
  })

  it('rejects a short password', () => {
    expect(validateCredentials({ email: 'e@x.co', password: 'short' })).toHaveProperty('password')
  })
})

describe('emailError', () => {
  it('checks an email on its own', () => {
    expect(emailError(' e@x.co ')).toBeNull()
    expect(emailError('')).toBe('Enter a valid email')
  })
})

describe('validateNewPassword', () => {
  const good = 'x'.repeat(MIN_PASSWORD)

  it('accepts the same long-enough password twice', () => {
    expect(validateNewPassword({ password: good, again: good })).toEqual({})
  })

  it('rejects a short password, without also complaining about the second box', () => {
    expect(validateNewPassword({ password: 'short', again: '' })).toEqual({ password: `At least ${MIN_PASSWORD} characters` })
  })

  it('rejects two that differ, spaces and capitals included', () => {
    expect(validateNewPassword({ password: good, again: `${good} ` })).toHaveProperty('again')
    expect(validateNewPassword({ password: good, again: good.toUpperCase() })).toHaveProperty('again')
  })
})
