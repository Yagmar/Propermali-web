import {
  getAccessToken, getRefreshToken, isTokenExpired,
  saveTokens, setUser, clearTokens,
} from './auth'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Agency {
  id: string
  name: string
  email: string
  phone: string
  address?: string
  city: string
  logo_url?: string

  verification_status?: 'PENDING' | 'VERIFIED' | 'REJECTED'
  status?: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED'

  is_email_verified: boolean
  rccm_number?: string
  nif_number?: string
  rccm_document_url?: string
  license_document_url?: string
  verification_note?: string
  verified_at?: string
  created_at: string
}

export interface PropertyImage {
  id: string
  image_url: string
  is_main: boolean
}

export interface Property {
  id: string
  title: string
  description?: string
  price: number
  property_type: string
  listing_type: string
  publication_status: 'under_review' | 'published' | 'rejected'
  publication_note?: string
  city: string
  commune?: string
  quartier?: string
  area?: number
  terrain_area?: number
  bedrooms?: number
  bathrooms?: number
  furnished?: boolean
  water_access?: string
  electricity_access?: string
  amenities?: string[]
  whatsapp_number?: string
  is_verified?: boolean
  is_featured?: boolean
  views_count?: number
  images: PropertyImage[]
  owner: { id: string; full_name: string; email: string; phone_number?: string } | null
  agency: { id: string; name: string; email: string } | null
  created_at: string
  updated_at?: string
}

export interface User {
  id: string
  full_name: string
  email: string
  role: string
  profile_image?: string
  is_banned?: boolean
  ban_reason?: string | null
  created_at: string
}

export interface Stats {
  users: { total: number; banned: number }
  agencies: { total: number; pending: number; verified: number; rejected: number; suspended: number }
  properties: { total: number; pending: number; published: number; rejected: number }
  bookings: { total: number; pending: number; confirmed: number; cancelled?: number; completed?: number }
}
export interface Report {
  id: string
  reporter: { id: string; full_name: string; email: string } | null
  target_type: 'property' | 'agency' | 'user'
  target_id: string
  reason: 'fraud' | 'fake_listing' | 'spam' | 'inappropriate' | 'wrong_price' | 'other'
  description: string | null
  status: 'pending' | 'reviewed' | 'dismissed'
  admin_note: string | null
  created_at: string
}

export interface RentalBooking {
  id: string
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
  payment_status: 'unpaid' | 'paid' | 'refunded'
  start_date: string
  end_date: string
  price_per_day: number
  total_price: number
  user: { id: string; full_name: string; email: string }
  property: {
    id: string
    title: string
    city: string
    images: { image_url: string; is_main: boolean }[]
    agency: { name: string } | null
  }
  created_at: string
}

export interface AdminLog {
  id: string
  admin_id: string
  admin_email: string
  action:
    | 'agency_verified'
    | 'agency_rejected'
    | 'agency_suspended'
    | 'agency_unsuspended'
    | 'property_published'
    | 'property_rejected'
    | 'user_banned'
    | 'user_unbanned'
    | 'report_reviewed'
    | 'report_dismissed'
    | 'booking_cancelled'
  target_type: 'agency' | 'property' | 'user' | 'report' | 'booking' | null
  target_id: string | null
  details: Record<string, unknown> | null
  created_at: string
}

// ---------------------------------------------------------------------------
// Refresh token machinery
// ---------------------------------------------------------------------------

/** Flag global : un seul refresh à la fois, peu importe le nombre de requêtes. */
let isRefreshing = false

/**
 * File d'attente : les requêtes parallèles qui ont reçu 401 attendent ici.
 * Chaque callback reçoit le nouveau access_token (ou null si le refresh a échoué).
 */
let refreshQueue: Array<(newToken: string | null) => void> = []

function drainQueue(newToken: string | null): void {
  refreshQueue.forEach(cb => cb(newToken))
  refreshQueue = []
}

/**
 * Appelle POST /auth/refresh, sauvegarde les nouveaux tokens (rotation).
 * Retourne le nouveau access_token ou null si le refresh a échoué.
 */
async function attemptRefresh(): Promise<string | null> {
  const rt = getRefreshToken()
  if (!rt) return null
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: rt }),
    })
    if (!res.ok) return null
    const data = await res.json() as { access_token: string; refresh_token: string }
    saveTokens(data) // rotation : sauvegarde le nouveau refresh_token
    return data.access_token
  } catch {
    return null
  }
}

/** Exporte pour que le layout puisse faire un refresh silencieux au montage. */
export async function refreshTokens(): Promise<boolean> {
  if (isRefreshing) {
    return new Promise<boolean>(resolve => {
      refreshQueue.push(token => resolve(token !== null))
    })
  }
  isRefreshing = true
  const newToken = await attemptRefresh()
  isRefreshing = false
  drainQueue(newToken)
  return newToken !== null
}

function redirectToLogin(): void {
  clearTokens()
  if (typeof window !== 'undefined') window.location.href = '/login'
}

// ---------------------------------------------------------------------------
// Core fetch — avec refresh proactif + réactif + anti-boucle
// ---------------------------------------------------------------------------

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const isAuthPath = path.startsWith('/auth/')

  // ── 1. Refresh proactif (avant d'envoyer si le token est déjà expiré) ──
  if (!isAuthPath) {
    const at = getAccessToken()
    if (at && isTokenExpired(at)) {
      if (isRefreshing) {
        // Un autre appel est déjà en train de rafraîchir → on attend
        const newToken = await new Promise<string | null>(resolve => {
          refreshQueue.push(resolve)
        })
        if (!newToken) {
          redirectToLogin()
          throw new Error('Session expirée')
        }
      } else {
        isRefreshing = true
        const newToken = await attemptRefresh()
        isRefreshing = false
        drainQueue(newToken)
        if (!newToken) {
          redirectToLogin()
          throw new Error('Session expirée')
        }
      }
    } else if (!at && getRefreshToken()) {
      // Pas de access_token mais on a un refresh_token → tenter un refresh
      const ok = await refreshTokens()
      if (!ok) {
        redirectToLogin()
        throw new Error('Session expirée')
      }
    }
  }

  // ── 2. Envoyer la requête avec le token courant ─────────────────────────
  const token = isAuthPath ? null : getAccessToken()

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  })

  // ── 3. Refresh réactif : le serveur renvoie 401 malgré un token "valide" ─
  if (res.status === 401 && !isAuthPath) {
    let newToken: string | null

    if (isRefreshing) {
      // Attendre le refresh déjà en cours
      newToken = await new Promise<string | null>(resolve => {
        refreshQueue.push(resolve)
      })
    } else {
      isRefreshing = true
      newToken = await attemptRefresh()
      isRefreshing = false
      drainQueue(newToken)
    }

    if (!newToken) {
      redirectToLogin()
      throw new Error('Session expirée')
    }

    // Rejouer la requête originale avec le nouveau token
    const retry = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${newToken}`,
        ...options?.headers,
      },
    })
    if (!retry.ok) {
      const text = await retry.text()
      throw new Error(text || `Erreur ${retry.status}`)
    }
    return retry.json() as Promise<T>
  }

  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Erreur ${res.status}`)
  }
  return res.json() as Promise<T>
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function login(email: string, password: string) {
  // Appel direct (pas de token nécessaire, isAuthPath = true)
  return apiFetch<{
    access_token: string
    refresh_token: string
    user: { id: string; role: string; full_name: string; email: string }
  }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
}

export async function logout(): Promise<void> {
  const at = getAccessToken()
  const rt = getRefreshToken()
  if (at && rt) {
    try {
      // Appel direct pour éviter tout problème avec apiFetch après clearTokens
      await fetch(`${BASE}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${at}`,
        },
        body: JSON.stringify({ refresh_token: rt }),
      })
    } catch {
      // On nettoie localement même si le serveur est injoignable
    }
  }
  clearTokens()
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export async function fetchStats(): Promise<Stats> {
  return apiFetch<Stats>('/admin/stats')
}

// ---------------------------------------------------------------------------
// Agencies
// ---------------------------------------------------------------------------

export async function fetchAgencies(status?: string): Promise<Agency[]> {
  const qs = status ? `?status=${status}` : ''
  const data = await apiFetch<Agency[] | { data: Agency[] }>(`/agencies${qs}`)
  return Array.isArray(data) ? data : (data.data ?? [])
}

export async function fetchAgency(id: string): Promise<Agency> {
  return apiFetch<Agency>(`/agencies/${id}`)
}

export async function verifyAgency(id: string): Promise<Agency> {
  return apiFetch<Agency>(`/agencies/${id}/verify`, { method: 'PATCH' })
}

export async function rejectAgency(id: string, note: string): Promise<Agency> {
  return apiFetch<Agency>(`/agencies/${id}/reject`, {
    method: 'PATCH',
    body: JSON.stringify({ note }),
  })
}

// ---------------------------------------------------------------------------
// Properties
// ---------------------------------------------------------------------------

export async function fetchPendingProperties(): Promise<Property[]> {
  const data = await apiFetch<Property[] | { data: Property[] }>('/properties/pending')
  return Array.isArray(data) ? data : (data.data ?? [])
}

export async function fetchProperty(id: string): Promise<Property> {
  return apiFetch<Property>(`/properties/${id}`)
}

export async function publishProperty(id: string): Promise<Property> {
  return apiFetch<Property>(`/properties/${id}/publish`, { method: 'PATCH' })
}

export async function rejectProperty(id: string, note: string): Promise<Property> {
  return apiFetch<Property>(`/properties/${id}/reject`, {
    method: 'PATCH',
    body: JSON.stringify({ note }),
  })
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export async function fetchUsers(): Promise<User[]> {
  const data = await apiFetch<User[] | { data: User[] }>('/users')
  return Array.isArray(data) ? data : (data.data ?? [])
}

export async function fetchUser(id: string): Promise<User> {
  return apiFetch<User>(`/users/${id}`)
}

// ---------------------------------------------------------------------------
// Re-export setUser pour le login
// ---------------------------------------------------------------------------

export async function banUser(id: string, reason: string): Promise<User> {
  return apiFetch<User>(`/users/${id}/ban`, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  })
}

export async function unbanUser(id: string): Promise<User> {
  return apiFetch<User>(`/users/${id}/unban`, {
    method: 'PATCH',
  })
}


// ---------------------------------------------------------------------------
// Reports Agencies
// ---------------------------------------------------------------------------
export async function suspendAgency(id: string, note: string): Promise<Agency> {
  return apiFetch<Agency>(`/agencies/${id}/suspend`, {
    method: 'PATCH',
    body: JSON.stringify({ note }),
  })
}

export async function unsuspendAgency(id: string): Promise<Agency> {
  return apiFetch<Agency>(`/agencies/${id}/unsuspend`, {
    method: 'PATCH',
  })
}


export async function fetchReports(status?: 'pending' | 'reviewed' | 'dismissed'): Promise<Report[]> {
  const qs = status ? `?status=${status}` : ''
  const data = await apiFetch<Report[] | { data: Report[] }>(`/reports${qs}`)
  return Array.isArray(data) ? data : (data.data ?? [])
}
// ---------------------------------------------------------------------------
// Re-export setUser pour le login
// ---------------------------------------------------------------------------

export async function reviewReport(id: string, note: string): Promise<Report> {
  return apiFetch<Report>(`/reports/${id}/review`, {
    method: 'PATCH',
    body: JSON.stringify({ note }),
  })
}

export async function dismissReport(id: string, note: string): Promise<Report> {
  return apiFetch<Report>(`/reports/${id}/dismiss`, {
    method: 'PATCH',
    body: JSON.stringify({ note }),
  })
}
// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

export async function fetchAdminBookings(
  status?: 'pending' | 'confirmed' | 'cancelled' | 'completed'
): Promise<RentalBooking[]> {
  const qs = status ? `?status=${status}` : ''
  const data = await apiFetch<RentalBooking[] | { data: RentalBooking[] }>(`/admin/bookings${qs}`)
  return Array.isArray(data) ? data : (data.data ?? [])
}

export async function confirmBooking(id: string): Promise<RentalBooking> {
  return apiFetch<RentalBooking>(`/rental-bookings/${id}/confirm`, {
    method: 'PATCH',
  })
}

export async function cancelBooking(id: string): Promise<RentalBooking> {
  return apiFetch<RentalBooking>(`/rental-bookings/${id}/cancel`, {
    method: 'PATCH',
  })
}

// ---------------------------------------------------------------------------
// Admin Logs
// ---------------------------------------------------------------------------
export async function fetchAdminLogs(limit = 100): Promise<AdminLog[]> {
  const data = await apiFetch<AdminLog[] | { data: AdminLog[] }>(`/admin/logs?limit=${limit}`)
  return Array.isArray(data) ? data : (data.data ?? [])
}


export { setUser }
