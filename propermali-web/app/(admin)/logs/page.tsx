'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { fetchAdminLogs } from '@/lib/api'
import { formatDate } from '@/lib/utils/formatters'

const ACTION_LABELS: Record<string, string> = {
  agency_verified: 'Agence validée',
  agency_rejected: 'Agence rejetée',
  agency_suspended: 'Agence suspendue',
  agency_unsuspended: 'Suspension levée',
  property_published: 'Annonce publiée',
  property_rejected: 'Annonce rejetée',
  user_banned: 'User banni',
  user_unbanned: 'User débanni',
  report_reviewed: 'Signalement traité',
  report_dismissed: 'Signalement rejeté',
  booking_cancelled: 'Réservation annulée',
}

const ACTION_BADGES: Record<string, string> = {
  agency_verified: 'bg-green-100 text-green-700 border-green-300',
  agency_rejected: 'bg-red-100 text-red-700 border-red-300',
  agency_suspended: 'bg-orange-100 text-orange-700 border-orange-300',
  agency_unsuspended: 'bg-blue-100 text-blue-700 border-blue-300',
  property_published: 'bg-green-100 text-green-700 border-green-300',
  property_rejected: 'bg-red-100 text-red-700 border-red-300',
  user_banned: 'bg-red-100 text-red-700 border-red-300',
  user_unbanned: 'bg-green-100 text-green-700 border-green-300',
  report_reviewed: 'bg-blue-100 text-blue-700 border-blue-300',
  report_dismissed: 'bg-slate-100 text-slate-700 border-slate-300',
  booking_cancelled: 'bg-orange-100 text-orange-700 border-orange-300',
}

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="h-14 bg-slate-100 rounded-xl" />
      ))}
    </div>
  )
}

function getTargetHref(targetType: string | null, targetId: string | null) {
  if (!targetType || !targetId) return null
  if (targetType === 'agency') return `/agencies/${targetId}`
  if (targetType === 'property') return `/properties/${targetId}`
  return null
}

function getTargetLabel(targetType: string | null, targetId: string | null) {
  if (!targetType || !targetId) return '—'

  const typeLabel =
    targetType === 'agency'
      ? 'Agence'
      : targetType === 'property'
        ? 'Bien'
        : targetType === 'user'
          ? 'Utilisateur'
          : targetType === 'report'
            ? 'Signalement'
            : targetType === 'booking'
              ? 'Réservation'
              : targetType

  return `${typeLabel} · ${targetId.slice(0, 8)}`
}

function formatDetails(details: Record<string, unknown> | null) {
  if (!details) return '—'

  const entries = Object.entries(details)
  if (entries.length === 0) return '—'

  return entries
    .slice(0, 3)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(' · ')
}

export default function LogsPage() {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['admin-logs'],
    queryFn: () => fetchAdminLogs(100),
  })

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-proper-text-primary">Logs</h1>
        <p className="text-proper-text-secondary text-sm mt-0.5">
          Historique des actions administrateur
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-proper-gray shadow-sm overflow-hidden">
        {isLoading ? (
          <TableSkeleton />
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-3xl mb-2">🧾</p>
            <p className="text-proper-text-primary font-semibold">Aucun log</p>
            <p className="text-proper-text-secondary text-sm mt-1">
              Aucune action enregistrée pour le moment.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-proper-gray bg-slate-50 text-left">
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Date
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Admin
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Action
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Cible
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Détails
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-proper-gray">
                {logs.map((log) => {
                  const href = getTargetHref(log.target_type, log.target_id)

                  return (
                    <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4 text-proper-text-secondary whitespace-nowrap">
                        {formatDate(log.created_at)}
                      </td>

                      <td className="px-5 py-4 min-w-[220px]">
                        <div>
                          <p className="font-semibold text-proper-text-primary">{log.admin_email}</p>
                          <p className="text-xs text-proper-text-secondary mt-0.5">
                            ID: {log.admin_id.slice(0, 8)}
                          </p>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            ACTION_BADGES[log.action] ?? 'bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                        >
                          {ACTION_LABELS[log.action] ?? log.action}
                        </span>
                      </td>

                      <td className="px-5 py-4 min-w-[180px]">
                        {href ? (
                          <Link
                            href={href}
                            className="text-sm font-medium text-green-700 hover:underline"
                          >
                            {getTargetLabel(log.target_type, log.target_id)}
                          </Link>
                        ) : (
                          <span className="text-proper-text-secondary">
                            {getTargetLabel(log.target_type, log.target_id)}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-proper-text-secondary max-w-[360px]">
                        <div className="truncate" title={formatDetails(log.details)}>
                          {formatDetails(log.details)}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}