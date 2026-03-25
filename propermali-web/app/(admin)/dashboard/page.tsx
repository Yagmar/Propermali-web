'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  fetchStats,
  fetchAgencies,
  fetchPendingProperties,
  fetchReports,
  fetchAdminBookings,
  verifyAgency,
  rejectAgency,
  publishProperty,
} from '@/lib/api'
import { formatFCFA, formatDate, PROPERTY_TYPE_LABELS } from '@/lib/utils/formatters'

/* ── KPI Card ───────────────────────────────────────────────────────────── */
function KPICard({
  icon,
  label,
  value,
  sub,
  href,
  accent,
  badgeText,
}: {
  icon: string
  label: string
  value: number | undefined
  sub: string
  href: string
  accent: string
  badgeText?: string
}) {
  return (
    <Link
      href={href}
      className="luxury-card block bg-white rounded-2xl p-6 animate-fade-up"
      style={{ border: '1px solid #C8E6C9' }}
    >
      <div className="flex items-start justify-between mb-5 gap-3">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center text-lg"
          style={{ background: '#E8F5E9', border: '1px solid #C8E6C9' }}
        >
          {icon}
        </div>

        {badgeText && (
          <span
            className="text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap"
            style={{ background: accent + '18', color: accent, border: `1px solid ${accent}40` }}
          >
            {badgeText}
          </span>
        )}
      </div>

      <p
        style={{
          fontFamily: 'var(--font-cormorant)',
          fontSize: '2.2rem',
          fontWeight: 600,
          color: '#1A2E1B',
          lineHeight: 1,
        }}
      >
        {value ?? '—'}
      </p>

      <p className="text-sm font-medium mt-1 mb-1" style={{ color: '#1A2E1B' }}>
        {label}
      </p>

      <p className="text-xs" style={{ color: '#8BA88B' }}>
        {sub}
      </p>

      <div
        className="mt-4 h-px rounded-full"
        style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }}
      />
    </Link>
  )
}

/* ── Section header ─────────────────────────────────────────────────────── */
function SectionHeader({ title, count, href }: { title: string; count?: number; href: string }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-3">
        <h2
          style={{
            fontFamily: 'var(--font-cormorant)',
            fontSize: '1.2rem',
            fontWeight: 600,
            color: '#1A2E1B',
          }}
        >
          {title}
        </h2>

        {(count ?? 0) > 0 && (
          <span
            className="text-xs font-bold px-2 py-0.5 rounded-full"
            style={{ background: '#FFF8E7', color: '#A07830', border: '1px solid #F0D080' }}
          >
            {count}
          </span>
        )}
      </div>

      <Link
        href={href}
        className="text-xs font-semibold hover:underline transition-colors"
        style={{ color: '#2E7D32' }}
      >
        Voir tout →
      </Link>
    </div>
  )
}

/* ── Skeleton ───────────────────────────────────────────────────────────── */
function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-16 rounded-xl" style={{ background: '#F0F4F0' }} />
      ))}
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════════════════
   DASHBOARD
══════════════════════════════════════════════════════════════════════════ */
export default function DashboardPage() {
  const qc = useQueryClient()

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
  })

  const { data: agencies = [], isLoading: loadingAgencies } = useQuery({
    queryKey: ['agencies', 'PENDING'],
    queryFn: () => fetchAgencies('PENDING'),
  })

  const { data: properties = [], isLoading: loadingProps } = useQuery({
    queryKey: ['properties', 'pending'],
    queryFn: fetchPendingProperties,
  })

  const { data: pendingReports = [] } = useQuery({
    queryKey: ['reports', 'pending'],
    queryFn: () => fetchReports('pending'),
  })

  const { data: pendingBookings = [] } = useQuery({
    queryKey: ['admin-bookings', 'pending'],
    queryFn: () => fetchAdminBookings('pending'),
  })

  /* mutations */
  const verifyMut = useMutation({
    mutationFn: verifyAgency,
    onSuccess: () => {
      toast.success('Agence approuvée')
      qc.invalidateQueries({ queryKey: ['agencies'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const rejectMut = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => rejectAgency(id, note),
    onSuccess: () => {
      toast.success('Agence rejetée')
      qc.invalidateQueries({ queryKey: ['agencies'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const publishMut = useMutation({
    mutationFn: publishProperty,
    onSuccess: () => {
      toast.success('Bien publié')
      qc.invalidateQueries({ queryKey: ['properties'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  function quickReject(id: string) {
    const note = window.prompt('Motif du rejet :')
    if (note?.trim()) rejectMut.mutate({ id, note: note.trim() })
  }

  const totalPendingValidations =
    agencies.length + properties.length + pendingReports.length + pendingBookings.length

  return (
    <div className="min-h-full bg-lux-bg">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between px-8 py-4 bg-white/90"
        style={{ borderBottom: '1px solid #C8E6C9', backdropFilter: 'blur(12px)' }}
      >
        <div>
          <h1
            style={{
              fontFamily: 'var(--font-cormorant)',
              fontSize: '1.5rem',
              fontWeight: 600,
              color: '#1A2E1B',
            }}
          >
            Tableau de bord
          </h1>
          <p className="text-xs mt-0.5" style={{ color: '#8BA88B' }}>
            Vue d&apos;ensemble des validations en attente
          </p>
        </div>

        <div
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs"
          style={{ background: '#E8F5E9', border: '1px solid #C8E6C9', color: '#1B5E20' }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full bg-lux-green"
            style={{ animation: 'pulse-dot 2s ease infinite' }}
          />
          {totalPendingValidations} élément{totalPendingValidations !== 1 ? 's' : ''} en attente
        </div>
      </header>

      <div className="px-8 py-8 space-y-8 max-w-[1300px]">
        {/* ── KPI Cards ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-5">
          <KPICard
            icon="🏢"
            label="Agences"
            value={stats?.agencies.total}
            href="/agencies"
            sub={`${stats?.agencies.verified ?? 0} vérifiées · ${stats?.agencies.rejected ?? 0} rejetées`}
            accent="#C9A84C"
            badgeText={
              (stats?.agencies.pending ?? 0) > 0
                ? `${stats?.agencies.pending} en attente`
                : (stats?.agencies.suspended ?? 0) > 0
                  ? `${stats?.agencies.suspended} suspendue${(stats?.agencies.suspended ?? 0) > 1 ? 's' : ''}`
                  : undefined
            }
          />

          <KPICard
            icon="🏠"
            label="Biens"
            value={stats?.properties.total}
            href="/properties"
            sub={`${stats?.properties.published ?? 0} publiés · ${stats?.properties.rejected ?? 0} rejetés`}
            accent="#2E7D32"
            badgeText={
              (stats?.properties.pending ?? 0) > 0
                ? `${stats?.properties.pending} en attente`
                : undefined
            }
          />

          <KPICard
            icon="👥"
            label="Utilisateurs"
            value={stats?.users.total}
            href="/users"
            sub="Total des comptes inscrits"
            accent="#4A6349"
            badgeText={
              (stats?.users.banned ?? 0) > 0
                ? `${stats?.users.banned} banni${(stats?.users.banned ?? 0) > 1 ? 's' : ''}`
                : undefined
            }
          />

          <KPICard
            icon="🚩"
            label="Signalements"
            value={pendingReports.length}
            href="/reports"
            sub="Signalements en attente de traitement"
            accent="#4F46E5"
            badgeText={pendingReports.length > 0 ? `${pendingReports.length} pending` : undefined}
          />

          <KPICard
            icon="📋"
            label="Réservations"
            value={stats?.bookings.total}
            href="/bookings"
            sub={`${stats?.bookings.confirmed ?? 0} confirmées`}
            accent="#8BA88B"
            badgeText={
              pendingBookings.length > 0
                ? `${pendingBookings.length} en attente`
                : (stats?.bookings.pending ?? 0) > 0
                  ? `${stats?.bookings.pending} en attente`
                  : undefined
            }
          />
        </div>

        {/* ── Two-column layout ─────────────────────────────────────────── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* ── Agences à valider ─────────────────────────────────────── */}
          <div className="bg-white rounded-2xl p-6" style={{ border: '1px solid #C8E6C9' }}>
            <SectionHeader title="Agences à valider" count={agencies.length} href="/agencies" />

            {loadingAgencies ? (
              <Skeleton rows={3} />
            ) : agencies.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-3xl mb-2">✅</p>
                <p className="text-sm font-medium" style={{ color: '#1A2E1B' }}>
                  Tout est à jour
                </p>
                <p className="text-xs mt-1" style={{ color: '#8BA88B' }}>
                  Aucune agence en attente
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {agencies.slice(0, 5).map((agency) => (
                  <div
                    key={agency.id}
                    className="flex items-center gap-3 p-3 rounded-xl transition-colors hover:bg-[#F7F8F6]"
                    style={{ border: '1px solid #F0F4F0' }}
                  >
                    <div
                      className="relative w-10 h-10 rounded-xl overflow-hidden shrink-0"
                      style={{ background: '#E8F5E9', border: '1px solid #C8E6C9' }}
                    >
                      {agency.logo_url ? (
                        <Image
                          src={agency.logo_url}
                          alt={agency.name}
                          fill
                          className="object-contain"
                          sizes="40px"
                        />
                      ) : (
                        <div
                          className="absolute inset-0 flex items-center justify-center font-bold text-sm"
                          style={{ color: '#2E7D32' }}
                        >
                          {agency.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/agencies/${agency.id}`}
                        className="text-sm font-semibold hover:underline truncate block"
                        style={{ color: '#1A2E1B' }}
                      >
                        {agency.name}
                      </Link>
                      <p className="text-xs truncate" style={{ color: '#8BA88B' }}>
                        {agency.city} · {formatDate(agency.created_at)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => verifyMut.mutate(agency.id)}
                        disabled={verifyMut.isPending}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                        style={{
                          background: '#E8F5E9',
                          color: '#1B5E20',
                          border: '1px solid #A5D6A7',
                        }}
                      >
                        ✓ Valider
                      </button>
                      <button
                        onClick={() => quickReject(agency.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        style={{
                          background: '#FFEBEE',
                          color: '#C62828',
                          border: '1px solid #EF9A9A',
                        }}
                      >
                        Rejeter
                      </button>
                    </div>
                  </div>
                ))}

                {agencies.length > 5 && (
                  <Link
                    href="/agencies"
                    className="block text-center text-xs font-semibold py-2.5 rounded-xl transition-colors hover:bg-lux-green-light"
                    style={{ color: '#2E7D32', border: '1px dashed #C8E6C9' }}
                  >
                    Voir {agencies.length - 5} agence{agencies.length - 5 > 1 ? 's' : ''} de plus →
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* ── Biens à valider ───────────────────────────────────────── */}
          <div className="bg-white rounded-2xl p-6" style={{ border: '1px solid #C8E6C9' }}>
            <SectionHeader title="Biens à valider" count={properties.length} href="/properties" />

            {loadingProps ? (
              <Skeleton rows={3} />
            ) : properties.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-3xl mb-2">✅</p>
                <p className="text-sm font-medium" style={{ color: '#1A2E1B' }}>
                  Tout est à jour
                </p>
                <p className="text-xs mt-1" style={{ color: '#8BA88B' }}>
                  Aucun bien en attente
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {properties.slice(0, 5).map((property) => {
                  const thumb = property.images.find((i) => i.is_main) ?? property.images[0]
                  const publisher = property.agency?.name ?? property.owner?.full_name ?? '—'

                  return (
                    <div
                      key={property.id}
                      className="flex items-center gap-3 p-3 rounded-xl transition-colors hover:bg-[#F7F8F6]"
                      style={{ border: '1px solid #F0F4F0' }}
                    >
                      <div
                        className="relative w-14 h-12 rounded-xl overflow-hidden shrink-0"
                        style={{ background: '#F0F4F0', border: '1px solid #C8E6C9' }}
                      >
                        {thumb ? (
                          <Image
                            src={thumb.image_url}
                            alt={property.title}
                            fill
                            className="object-cover"
                            sizes="56px"
                          />
                        ) : (
                          <div
                            className="absolute inset-0 flex items-center justify-center text-xl"
                            style={{ color: '#C8E6C9' }}
                          >
                            🏠
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/properties/${property.id}`}
                          className="text-sm font-semibold hover:underline truncate block"
                          style={{ color: '#1A2E1B' }}
                        >
                          {property.title}
                        </Link>
                        <p className="text-xs truncate" style={{ color: '#8BA88B' }}>
                          {PROPERTY_TYPE_LABELS[property.property_type] ?? property.property_type}
                          {' · '}
                          {property.city}
                          {' · '}
                          <span
                            style={{
                              color: '#C9A84C',
                              fontFamily: 'var(--font-cormorant)',
                              fontWeight: 600,
                            }}
                          >
                            {formatFCFA(property.price)}
                          </span>
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: '#8BA88B' }}>
                          Par {publisher} · {formatDate(property.created_at)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => publishMut.mutate(property.id)}
                          disabled={publishMut.isPending}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                          style={{
                            background: '#E8F5E9',
                            color: '#1B5E20',
                            border: '1px solid #A5D6A7',
                          }}
                        >
                          ✓ Publier
                        </button>
                        <Link
                          href={`/properties/${property.id}`}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                          style={{
                            background: '#F7F8F6',
                            color: '#4A6349',
                            border: '1px solid #C8E6C9',
                          }}
                        >
                          Voir
                        </Link>
                      </div>
                    </div>
                  )
                })}

                {properties.length > 5 && (
                  <Link
                    href="/properties"
                    className="block text-center text-xs font-semibold py-2.5 rounded-xl transition-colors hover:bg-lux-green-light"
                    style={{ color: '#2E7D32', border: '1px dashed #C8E6C9' }}
                  >
                    Voir {properties.length - 5} bien{properties.length - 5 > 1 ? 's' : ''} de plus →
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Breakdown agences / propriétés ────────────────────────────── */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl p-6" style={{ border: '1px solid #C8E6C9' }}>
              <h2
                className="mb-4"
                style={{
                  fontFamily: 'var(--font-cormorant)',
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  color: '#1A2E1B',
                }}
              >
                Agences — répartition
              </h2>

              <div className="space-y-3">
                {[
                  {
                    label: 'En attente',
                    value: stats.agencies.pending,
                    total: stats.agencies.total,
                    color: '#C9A84C',
                  },
                  {
                    label: 'Vérifiées',
                    value: stats.agencies.verified,
                    total: stats.agencies.total,
                    color: '#2E7D32',
                  },
                  {
                    label: 'Rejetées',
                    value: stats.agencies.rejected,
                    total: stats.agencies.total,
                    color: '#C62828',
                  },
                  {
                    label: 'Suspendues',
                    value: stats.agencies.suspended ?? 0,
                    total: stats.agencies.total,
                    color: '#EA580C',
                  },
                ].map(({ label, value, total, color }) => (
                  <div key={label}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-medium" style={{ color: '#4A6349' }}>
                        {label}
                      </span>
                      <span className="text-xs font-bold" style={{ color: '#1A2E1B' }}>
                        {value}
                      </span>
                    </div>
                    <div className="h-2 rounded-full" style={{ background: '#F0F4F0' }}>
                      <div
                        className="h-2 rounded-full transition-all"
                        style={{
                          width: total > 0 ? `${(value / total) * 100}%` : '0%',
                          background: color,
                        }}
                      />
                    </div>
                  </div>
                ))}

                <p className="text-xs pt-1" style={{ color: '#8BA88B' }}>
                  Total : {stats.agencies.total} agences
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6" style={{ border: '1px solid #C8E6C9' }}>
              <h2
                className="mb-4"
                style={{
                  fontFamily: 'var(--font-cormorant)',
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  color: '#1A2E1B',
                }}
              >
                Propriétés — répartition
              </h2>

              <div className="space-y-3">
                {[
                  {
                    label: 'En attente',
                    value: stats.properties.pending,
                    total: stats.properties.total,
                    color: '#C9A84C',
                  },
                  {
                    label: 'Publiées',
                    value: stats.properties.published,
                    total: stats.properties.total,
                    color: '#2E7D32',
                  },
                  {
                    label: 'Rejetées',
                    value: stats.properties.rejected,
                    total: stats.properties.total,
                    color: '#C62828',
                  },
                ].map(({ label, value, total, color }) => (
                  <div key={label}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-medium" style={{ color: '#4A6349' }}>
                        {label}
                      </span>
                      <span className="text-xs font-bold" style={{ color: '#1A2E1B' }}>
                        {value}
                      </span>
                    </div>
                    <div className="h-2 rounded-full" style={{ background: '#F0F4F0' }}>
                      <div
                        className="h-2 rounded-full transition-all"
                        style={{
                          width: total > 0 ? `${(value / total) * 100}%` : '0%',
                          background: color,
                        }}
                      />
                    </div>
                  </div>
                ))}

                <p className="text-xs pt-1" style={{ color: '#8BA88B' }}>
                  Total : {stats.properties.total} biens
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="h-4" />
      </div>
    </div>
  )
}