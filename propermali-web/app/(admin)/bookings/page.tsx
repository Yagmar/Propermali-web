'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { fetchAdminBookings, confirmBooking, cancelBooking } from '@/lib/api'

type Tab = 'all' | 'pending' | 'confirmed' | 'cancelled'

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'Tous' },
  { key: 'pending', label: 'En attente' },
  { key: 'confirmed', label: 'Confirmés' },
  { key: 'cancelled', label: 'Annulés' },
]

const STATUS_BADGES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 border-amber-300',
  confirmed: 'bg-green-100 text-green-800 border-green-300',
  cancelled: 'bg-red-100 text-red-800 border-red-300',
  completed: 'bg-slate-100 text-slate-700 border-slate-300',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente',
  confirmed: 'Confirmée',
  cancelled: 'Annulée',
  completed: 'Terminée',
}

const PAYMENT_BADGES: Record<string, string> = {
  unpaid: 'bg-red-100 text-red-700 border-red-300',
  paid: 'bg-green-100 text-green-700 border-green-300',
  refunded: 'bg-blue-100 text-blue-700 border-blue-300',
}

const PAYMENT_LABELS: Record<string, string> = {
  unpaid: 'Non payé',
  paid: 'Payé',
  refunded: 'Remboursé',
}

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="h-16 bg-slate-100 rounded-xl" />
      ))}
    </div>
  )
}

function formatFCFA(value?: number | null) {
  if (value == null) return '—'
  return new Intl.NumberFormat('fr-FR').format(value) + ' FCFA'
}

function formatBookingDates(startDate: string, endDate: string) {
  const fmt = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return `${fmt.format(new Date(startDate))} → ${fmt.format(new Date(endDate))}`
}

export default function BookingsPage() {
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState<Tab>('all')

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['admin-bookings', activeTab],
    queryFn: () => fetchAdminBookings(activeTab === 'all' ? undefined : activeTab),
  })

  const confirmMut = useMutation({
    mutationFn: (id: string) => confirmBooking(id),
    onSuccess: () => {
      toast.success('Réservation confirmée')
      qc.invalidateQueries({ queryKey: ['admin-bookings'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const cancelMut = useMutation({
    mutationFn: (id: string) => cancelBooking(id),
    onSuccess: () => {
      toast.success('Réservation annulée')
      qc.invalidateQueries({ queryKey: ['admin-bookings'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  function handleCancel(id: string) {
    const ok = window.confirm('Confirmer l’annulation de cette réservation ?')
    if (!ok) return
    cancelMut.mutate(id)
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-proper-text-primary">Réservations</h1>
        <p className="text-proper-text-secondary text-sm mt-0.5">
          {bookings.length} réservation{bookings.length !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-6 w-fit flex-wrap">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === key
                ? 'bg-white text-proper-text-primary shadow-sm'
                : 'text-proper-text-secondary hover:text-proper-text-primary'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-proper-gray shadow-sm overflow-hidden">
        {isLoading ? (
          <TableSkeleton />
        ) : bookings.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-3xl mb-2">📋</p>
            <p className="text-proper-text-primary font-semibold">Aucune réservation</p>
            <p className="text-proper-text-secondary text-sm mt-1">
              Aucune réservation dans cet onglet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-proper-gray bg-slate-50 text-left">
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Propriété
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Locataire
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Dates
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Prix total
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Paiement
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Statut
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-proper-gray">
                {bookings.map((booking) => {
                  const thumb =
                    booking.property.images.find((img) => img.is_main) ?? booking.property.images[0]

                  return (
                    <tr key={booking.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4 min-w-[260px]">
                        <div className="flex items-center gap-3">
                          <div className="relative w-14 h-12 rounded-xl overflow-hidden bg-slate-100 border border-proper-gray shrink-0">
                            {thumb ? (
                              <Image
                                src={thumb.image_url}
                                alt={booking.property.title}
                                fill
                                className="object-cover"
                                sizes="56px"
                              />
                            ) : (
                              <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                                🏠
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <Link
                              href={`/properties/${booking.property.id}`}
                              className="font-semibold text-proper-text-primary hover:underline truncate block"
                            >
                              {booking.property.title}
                            </Link>
                            <p className="text-xs text-proper-text-secondary truncate mt-0.5">
                              {booking.property.city}
                              {booking.property.agency?.name
                                ? ` · ${booking.property.agency.name}`
                                : ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 min-w-[220px]">
                        <p className="font-semibold text-proper-text-primary">
                          {booking.user.full_name}
                        </p>
                        <p className="text-xs text-proper-text-secondary mt-0.5">
                          {booking.user.email}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-proper-text-secondary whitespace-nowrap">
                        {formatBookingDates(booking.start_date, booking.end_date)}
                      </td>

                      <td className="px-5 py-4 font-semibold text-proper-text-primary whitespace-nowrap">
                        {formatFCFA(booking.total_price)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            PAYMENT_BADGES[booking.payment_status] ?? PAYMENT_BADGES.unpaid
                          }`}
                        >
                          {PAYMENT_LABELS[booking.payment_status] ?? booking.payment_status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            STATUS_BADGES[booking.status] ?? STATUS_BADGES.pending
                          }`}
                        >
                          {STATUS_LABELS[booking.status] ?? booking.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {booking.status === 'pending' ? (
                            <>
                              <button
                                onClick={() => confirmMut.mutate(booking.id)}
                                disabled={confirmMut.isPending}
                                className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
                              >
                                {confirmMut.isPending ? 'En cours…' : 'Confirmer'}
                              </button>
                              <button
                                onClick={() => handleCancel(booking.id)}
                                disabled={cancelMut.isPending}
                                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
                              >
                                {cancelMut.isPending ? 'En cours…' : 'Annuler'}
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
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