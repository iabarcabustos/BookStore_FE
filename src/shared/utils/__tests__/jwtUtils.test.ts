import { decodeToken, isTokenExpired } from '../jwtUtils'

function makeJwt(claims: Record<string, unknown>): string {
  const b64url = (s: string) =>
    btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  return `${b64url('{}')}.${b64url(JSON.stringify(claims))}.sig`
}

describe('decodeToken', () => {
  // ── Invalid inputs ─────────────────────────────────────────────────────

  it('returns null for an empty string', () => {
    expect(decodeToken('')).toBeNull()
  })

  it('returns null for a string with no dots (not a JWT)', () => {
    expect(decodeToken('notavalidjwt')).toBeNull()
  })

  it('returns null for a token whose payload is invalid base64', () => {
    expect(decodeToken('header.!!!invalid!!!.sig')).toBeNull()
  })

  // ── Short-form claims ──────────────────────────────────────────────────

  it('decodes userId from the "sub" claim', () => {
    const token = makeJwt({ sub: 'user-42', exp: 9999999999 })
    expect(decodeToken(token)?.userId).toBe('user-42')
  })

  it('decodes email from the "email" claim', () => {
    const token = makeJwt({ email: 'alice@example.com', exp: 9999999999 })
    expect(decodeToken(token)?.email).toBe('alice@example.com')
  })

  it('decodes displayName from the "unique_name" claim', () => {
    const token = makeJwt({ unique_name: 'Alice Smith', exp: 9999999999 })
    expect(decodeToken(token)?.displayName).toBe('Alice Smith')
  })

  it('wraps a single role string into an array', () => {
    const token = makeJwt({ role: 'Admin', exp: 9999999999 })
    expect(decodeToken(token)?.roles).toEqual(['Admin'])
  })

  it('preserves a roles array as-is', () => {
    const token = makeJwt({ role: ['Admin', 'Manager'], exp: 9999999999 })
    expect(decodeToken(token)?.roles).toEqual(['Admin', 'Manager'])
  })

  it('returns an empty roles array when no role claim is present', () => {
    const token = makeJwt({ sub: 'u1', exp: 9999999999 })
    expect(decodeToken(token)?.roles).toEqual([])
  })

  // ── .NET long-form URI claims ──────────────────────────────────────────

  it('decodes userId from the .NET nameidentifier URI claim', () => {
    const token = makeJwt({
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': 'dotnet-user',
      exp: 9999999999,
    })
    expect(decodeToken(token)?.userId).toBe('dotnet-user')
  })

  it('decodes email from the .NET emailaddress URI claim', () => {
    const token = makeJwt({
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': 'dotnet@example.com',
      exp: 9999999999,
    })
    expect(decodeToken(token)?.email).toBe('dotnet@example.com')
  })

  it('decodes displayName from the .NET name URI claim', () => {
    const token = makeJwt({
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': 'Dotnet User',
      exp: 9999999999,
    })
    expect(decodeToken(token)?.displayName).toBe('Dotnet User')
  })

  it('decodes role from the .NET role URI claim', () => {
    const token = makeJwt({
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': 'Admin',
      exp: 9999999999,
    })
    expect(decodeToken(token)?.roles).toEqual(['Admin'])
  })

  // ── exp field ──────────────────────────────────────────────────────────

  it('returns exp = 0 when the payload has no exp field', () => {
    const token = makeJwt({ sub: 'u1' })
    expect(decodeToken(token)?.exp).toBe(0)
  })

  it('returns the correct numeric exp value when present', () => {
    const token = makeJwt({ sub: 'u1', exp: 1234567890 })
    expect(decodeToken(token)?.exp).toBe(1234567890)
  })
})

describe('isTokenExpired', () => {
  it('returns false for a token whose exp is in the future', () => {
    const futureExp = Math.floor(Date.now() / 1000) + 3600
    const token = makeJwt({ sub: 'u1', exp: futureExp })
    expect(isTokenExpired(token)).toBe(false)
  })

  it('returns true for a token whose exp is in the past', () => {
    const pastExp = Math.floor(Date.now() / 1000) - 3600
    const token = makeJwt({ sub: 'u1', exp: pastExp })
    expect(isTokenExpired(token)).toBe(true)
  })

  it('returns true for a string that cannot be decoded', () => {
    expect(isTokenExpired('not-a-jwt')).toBe(true)
  })

  it('returns true for a token with no exp field (exp defaults to 0)', () => {
    const token = makeJwt({ sub: 'u1' })
    expect(isTokenExpired(token)).toBe(true)
  })
})
