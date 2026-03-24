export interface StoredUser {
  id: string
  role: string
  full_name?: string
  email?: string
}

/* ── Access token ────────────────────────────────────────────────────────── */
export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('admin_token')
}
/** Alias conservé pour rétro-compatibilité */
export const getToken = getAccessToken

export function setAccessToken(token: string): void {
  localStorage.setItem('admin_token', token)
}

/* ── Refresh token ───────────────────────────────────────────────────────── */
export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('admin_refresh_token')
}

export function setRefreshToken(token: string): void {
  localStorage.setItem('admin_refresh_token', token)
}

/* ── Save both (appeler après login et après chaque refresh) ─────────────── */
export function saveTokens(tokens: { access_token: string; refresh_token: string }): void {
  setAccessToken(tokens.access_token)
  setRefreshToken(tokens.refresh_token)
}

/* ── User ────────────────────────────────────────────────────────────────── */
export function getUser(): StoredUser | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem('admin_user')
    return raw ? (JSON.parse(raw) as StoredUser) : null
  } catch {
    return null
  }
}

export function setUser(user: StoredUser): void {
  localStorage.setItem('admin_user', JSON.stringify(user))
}

/* ── Clear all ───────────────────────────────────────────────────────────── */
export function clearTokens(): void {
  localStorage.removeItem('admin_token')
  localStorage.removeItem('admin_refresh_token')
  localStorage.removeItem('admin_user')
}
/** Alias conservé pour rétro-compatibilité */
export const clearAuth = clearTokens

/** Rétro-compat : stocke access_token + user (sans refresh_token) */
export function setAuth(token: string, user: StoredUser): void {
  setAccessToken(token)
  setUser(user)
}

/* ── JWT expiry check (sans librairie — décode le payload base64) ────────── */
export function isTokenExpired(token: string): boolean {
  try {
    const payloadB64 = token.split('.')[1]
    if (!payloadB64) return true
    const payload = JSON.parse(atob(payloadB64)) as { exp?: number }
    if (typeof payload.exp !== 'number') return false
    // Marge de 30 s pour éviter les races
    return payload.exp < Date.now() / 1000 + 30
  } catch {
    return true
  }
}
