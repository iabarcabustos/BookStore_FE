// .NET ClaimTypes emit long URI-form keys in the JWT by default.
// We also check short-form aliases used by some JWT libraries.
const CLAIM_KEYS = {
  userId: [
    'sub',
    'nameid',
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier',
  ],
  email: [
    'email',
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
  ],
  displayName: [
    'unique_name',
    'name',
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
  ],
  role: [
    'role',
    'roles',
    'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
  ],
} as const

export interface DecodedToken {
  userId: string
  email: string
  displayName: string
  roles: string[]
  exp: number
}

function pickString(payload: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const v = payload[key]
    if (typeof v === 'string') return v
  }
  return ''
}

function pickRoles(payload: Record<string, unknown>, keys: readonly string[]): string[] {
  for (const key of keys) {
    const v = payload[key]
    if (typeof v === 'string') return [v]
    if (Array.isArray(v)) return v.filter((r): r is string => typeof r === 'string')
  }
  return []
}

export function decodeToken(token: string): DecodedToken | null {
  try {
    const [, raw] = token.split('.')
    const padded = raw.replace(/-/g, '+').replace(/_/g, '/')
    const json = atob(padded)
    const payload = JSON.parse(json) as Record<string, unknown>
    return {
      userId: pickString(payload, CLAIM_KEYS.userId),
      email: pickString(payload, CLAIM_KEYS.email),
      displayName: pickString(payload, CLAIM_KEYS.displayName),
      roles: pickRoles(payload, CLAIM_KEYS.role),
      exp: typeof payload.exp === 'number' ? payload.exp : 0,
    }
  } catch {
    return null
  }
}

export function isTokenExpired(token: string): boolean {
  const decoded = decodeToken(token)
  if (!decoded || decoded.exp === 0) return true
  return decoded.exp * 1000 < Date.now()
}
