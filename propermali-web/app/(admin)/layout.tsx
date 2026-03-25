'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { getAccessToken, getRefreshToken, getUser, isTokenExpired } from '@/lib/auth'
import {
  fetchStats,
  fetchAgencies,
  fetchReports,
  fetchAdminBookings,
  logout,
  refreshTokens,
} from '@/lib/api'

/* ── Icons ──────────────────────────────────────────────────────────────── */
const Icons = {
  dashboard: (
    <svg viewBox="0 0 18 18" fill="currentColor" className="w-4 h-4">
      <rect x="1" y="1" width="7" height="7" rx="1.5" />
      <rect x="10" y="1" width="7" height="7" rx="1.5" opacity=".7" />
      <rect x="1" y="10" width="7" height="7" rx="1.5" opacity=".7" />
      <rect x="10" y="10" width="7" height="7" rx="1.5" opacity=".5" />
    </svg>
  ),
  agencies: (
    <svg viewBox="0 0 18 18" fill="currentColor" className="w-4 h-4">
      <path d="M2 3h14v2H2V3zm1 3h12v10H3V6zm2 2v6h3V8H5zm5 0v6h3V8h-3z" />
    </svg>
  ),
  properties: (
    <svg viewBox="0 0 18 18" fill="currentColor" className="w-4 h-4">
      <path d="M9 1L1 7.5V17h5v-5h6v5h5V7.5L9 1z" />
    </svg>
  ),
  bookings: (
    <svg viewBox="0 0 18 18" fill="currentColor" className="w-4 h-4">
      <path d="M4 2h1v2h8V2h1v2h2v12H2V4h2V2zm11 5H3v8h12V7z" />
    </svg>
  ),
  reports: (
    <svg viewBox="0 0 18 18" fill="currentColor" className="w-4 h-4">
      <path d="M9 1l7 3v5c0 4.5-3.1 7-7 8-3.9-1-7-3.5-7-8V4l7-3zm0 4a1 1 0 100 2 1 1 0 000-2zm-1 4h2v4H8V9z" />
    </svg>
  ),
  users: (
    <svg viewBox="0 0 18 18" fill="currentColor" className="w-4 h-4">
      <circle cx="6.5" cy="5.5" r="3" />
      <path d="M0 16c0-3 2.9-5.5 6.5-5.5S13 13 13 16H0z" />
      <circle cx="13" cy="5.5" r="2.5" opacity=".6" />
      <path d="M13 10.5c1.5.6 2.7 2 2.7 4v1.5H18V15c0-2.2-1.5-4-3.7-4.7" opacity=".6" />
    </svg>
  ),
  logs: (
    <svg viewBox="0 0 18 18" fill="currentColor" className="w-4 h-4">
      <path d="M3 2h12v14H3V2zm2 3v1h8V5H5zm0 3v1h8V8H5zm0 3v1h5v-1H5z" />
    </svg>
  ),
  logout: (
    <svg viewBox="0 0 18 18" fill="currentColor" className="w-4 h-4">
      <path d="M7 2h7v14H7v-2h5V4H7V2zM4 6L2 9l2 3H9V6H4z" opacity=".9" />
    </svg>
  ),
}

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard', badge: null },
  { href: '/agencies', label: 'Agences', icon: 'agencies', badge: 'agencies' },
  { href: '/properties', label: 'Propriétés', icon: 'properties', badge: 'properties' },
  { href: '/bookings', label: 'Réservations', icon: 'bookings', badge: 'bookings' },
  { href: '/reports', label: 'Signalements', icon: 'reports', badge: 'reports' },
  { href: '/users', label: 'Utilisateurs', icon: 'users', badge: null },
  { href: '/logs', label: 'Logs', icon: 'logs', badge: null },
] as const

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [ready, setReady] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [agentName, setAgentName] = useState('Administrateur')

  useEffect(() => {
    async function checkAuth() {
      const user = getUser()

      if (!user || user.role !== 'admin') {
        router.replace('/login')
        return
      }

      const at = getAccessToken()
      const rt = getRefreshToken()

      if (!at && !rt) {
        router.replace('/login')
        return
      }

      if (!at || isTokenExpired(at)) {
        if (!rt) {
          router.replace('/login')
          return
        }
        const ok = await refreshTokens()
        if (!ok) {
          router.replace('/login')
          return
        }
      }

      setReady(true)
      if (user.full_name) setAgentName(user.full_name)
    }

    checkAuth()
  }, [router])

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
    enabled: ready,
    refetchInterval: 60_000,
  })

  const { data: pendingAgencies = [] } = useQuery({
    queryKey: ['agencies', 'PENDING'],
    queryFn: () => fetchAgencies('PENDING'),
    enabled: ready,
    refetchInterval: 60_000,
  })

  const { data: pendingReports = [] } = useQuery({
    queryKey: ['reports', 'pending'],
    queryFn: () => fetchReports('pending'),
    enabled: ready,
    refetchInterval: 60_000,
  })

  const { data: pendingBookings = [] } = useQuery({
    queryKey: ['admin-bookings', 'pending'],
    queryFn: () => fetchAdminBookings('pending'),
    enabled: ready,
    refetchInterval: 60_000,
  })

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-lux-bg">
        <div className="w-7 h-7 rounded-full border-2 border-lux-green border-t-transparent animate-spin" />
      </div>
    )
  }

  const pending: Record<string, number | undefined> = {
    agencies: pendingAgencies.length || stats?.agencies.pending,
    properties: stats?.properties.pending,
    reports: pendingReports.length,
    bookings: pendingBookings.length || stats?.bookings.pending,
  }

  const initials = agentName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const Sidebar = () => (
    <aside
      className="w-[268px] h-full flex flex-col"
      style={{
        background: '#1A3A1C',
        borderRight: '1px solid rgba(200,230,201,.08)',
      }}
    >
      <div className="px-7 pt-8 pb-6">
        <div className="flex items-center gap-3 mb-1.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{
              background: 'linear-gradient(135deg, #C9A84C, #A07830)',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-cormorant)',
                color: '#1A3A1C',
                fontWeight: 700,
                fontSize: '1rem',
              }}
            >
              P
            </span>
          </div>
          <div>
            <p
              style={{
                fontFamily: 'var(--font-cormorant)',
                color: '#F5F5F0',
                fontSize: '1.15rem',
                fontWeight: 600,
                letterSpacing: '.02em',
                lineHeight: 1,
              }}
            >
              <span style={{ color: '#C9A84C' }}>Prop</span>Er
              <span style={{ color: '#C9A84C' }}>Mali</span>
            </p>
          </div>
        </div>

        <p
          style={{
            color: 'rgba(200,230,201,.38)',
            fontSize: '.62rem',
            letterSpacing: '.18em',
            textTransform: 'uppercase',
            paddingLeft: 44,
          }}
        >
          Immobilier de Prestige
        </p>

        <div
          className="mt-5"
          style={{
            height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(201,168,76,.25), transparent)',
          }}
        />
      </div>

      <div
        className="mx-5 mb-5 px-4 py-3 rounded-xl"
        style={{
          background: 'rgba(255,255,255,.04)',
          border: '1px solid rgba(200,230,201,.1)',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-sm font-semibold"
            style={{
              background: 'linear-gradient(135deg, #C9A84C, #A07830)',
              color: '#1A3A1C',
            }}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: '#F0F4F0' }}>
              {agentName}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{
                  background: '#81C784',
                  animation: 'pulse-dot 2.5s ease infinite',
                }}
              />
              <span style={{ color: 'rgba(200,230,201,.5)', fontSize: '.7rem' }}>
                Administrateur
              </span>
            </div>
          </div>
        </div>
      </div>

      <p
        className="px-7 mb-2"
        style={{
          color: 'rgba(200,230,201,.28)',
          fontSize: '.62rem',
          letterSpacing: '.15em',
          textTransform: 'uppercase',
        }}
      >
        Menu
      </p>

      <nav className="flex-1 px-4 space-y-0.5 overflow-y-auto">
        {NAV.map(({ href, label, icon, badge }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/')
          const count = badge ? pending[badge] : undefined

          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobile(false)}
              className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-sm transition-all group ${
                isActive ? 'nav-active' : 'hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  style={{
                    color: isActive ? '#C9A84C' : 'rgba(200,230,201,.5)',
                    transition: 'color .2s',
                  }}
                  className="group-hover:!text-[#A5D6A7] transition-colors"
                >
                  {Icons[icon as keyof typeof Icons]}
                </span>
                <span
                  style={{
                    color: isActive ? '#E8C96A' : 'rgba(240,244,240,.7)',
                    fontWeight: isActive ? 600 : 400,
                  }}
                  className="transition-colors group-hover:!text-[#F0F4F0]"
                >
                  {label}
                </span>
              </span>

              {count != null && count > 0 && (
                <span
                  className="text-xs font-bold px-2 py-0.5 rounded-full min-w-[1.25rem] text-center"
                  style={{
                    background: 'rgba(201,168,76,.18)',
                    color: '#E8C96A',
                    border: '1px solid rgba(201,168,76,.3)',
                  }}
                >
                  {count}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      <div className="p-4">
        <div
          className="mb-3"
          style={{
            height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(200,230,201,.12), transparent)',
          }}
        />
        <button
          onClick={async () => {
            await logout()
            router.replace('/login')
          }}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-all group"
          style={{ color: 'rgba(200,230,201,.4)' }}
        >
          <span className="group-hover:text-red-400 transition-colors">{Icons.logout}</span>
          <span className="group-hover:text-red-300 transition-colors">Déconnexion</span>
        </button>
      </div>
    </aside>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-lux-bg">
      <div className="hidden lg:flex h-full shrink-0">
        <Sidebar />
      </div>

      {mobile && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobile(false)}
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-50 flex lg:hidden transition-transform duration-300 ${
          mobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header
          className="lg:hidden flex items-center gap-3 px-5 py-3 bg-white shrink-0"
          style={{ borderBottom: '1px solid #C8E6C9' }}
        >
          <button
            onClick={() => setMobile(true)}
            className="p-1.5 rounded-lg hover:bg-lux-green-light transition"
            style={{ color: '#2E7D32' }}
          >
            <svg viewBox="0 0 18 18" fill="currentColor" className="w-5 h-5">
              <path d="M1 3h16v2H1V3zm0 5h16v2H1V8zm0 5h16v2H1v-2z" />
            </svg>
          </button>
          <span
            style={{
              fontFamily: 'var(--font-cormorant)',
              fontSize: '1.1rem',
              fontWeight: 600,
              color: '#1A2E1B',
            }}
          >
            <span style={{ color: '#C9A84C' }}>Prop</span>Er
            <span style={{ color: '#C9A84C' }}>Mali</span>
          </span>
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}