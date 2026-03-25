'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { fetchAgencies, verifyAgency, rejectAgency } from '@/lib/api'
import { formatDate } from '@/lib/utils/formatters'

type Tab = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED'

const TABS: { key: Tab; label: string }[] = [
  { key: 'PENDING', label: 'En attente' },
  { key: 'VERIFIED', label: 'Vérifiées' },
  { key: 'REJECTED', label: 'Rejetées' },
  { key: 'SUSPENDED', label: 'Suspendues' },
]

const STATUS_BADGE: Record<Tab, string> = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-300',
  VERIFIED: 'bg-green-100 text-green-800 border-green-300',
  REJECTED: 'bg-red-100 text-red-800 border-red-300',
  SUSPENDED: 'bg-orange-100 text-orange-800 border-orange-300',
}

const STATUS_LABEL: Record<Tab, string> = {
  PENDING: 'En attente',
  VERIFIED: 'Vérifiée',
  REJECTED: 'Rejetée',
  SUSPENDED: 'Suspendue',
}

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="h-14 bg-slate-100 rounded-xl" />
      ))}
    </div>
  )
}

function getAgencyStatus(agency: any): Tab {
  const raw = agency.status ?? agency.verification_status

  if (raw === 'SUSPENDED') return 'SUSPENDED'
  if (raw === 'VERIFIED') return 'VERIFIED'
  if (raw === 'REJECTED') return 'REJECTED'
  return 'PENDING'
}

export default function AgenciesPage() {
  const [activeTab, setActiveTab] = useState<Tab>('PENDING')
  const [rejectTarget, setRejectTarget] = useState<string | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const qc = useQueryClient()

  const { data: agencies = [], isLoading } = useQuery({
    queryKey: ['agencies', activeTab],
    queryFn: () => fetchAgencies(activeTab),
  })

  const verifyMut = useMutation({
    mutationFn: verifyAgency,
    onSuccess: () => {
      toast.success('Agence approuvée avec succès')
      qc.invalidateQueries({ queryKey: ['agencies'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const rejectMut = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => rejectAgency(id, note),
    onSuccess: () => {
      toast.success('Agence rejetée')
      setRejectTarget(null)
      setRejectNote('')
      qc.invalidateQueries({ queryKey: ['agencies'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  function handleRejectConfirm() {
    if (!rejectNote.trim()) {
      toast.error('Veuillez saisir un motif.')
      return
    }

    if (rejectTarget) {
      rejectMut.mutate({ id: rejectTarget, note: rejectNote.trim() })
    }
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-proper-text-primary">Agences</h1>
        <p className="text-proper-text-secondary text-sm mt-0.5">
          {agencies.length} agence{agencies.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Tabs */}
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

      {/* Table */}
      <div className="bg-white rounded-2xl border border-proper-gray shadow-sm overflow-hidden">
        {isLoading ? (
          <TableSkeleton />
        ) : agencies.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-3xl mb-2">🏢</p>
            <p className="text-proper-text-primary font-semibold">Aucune agence</p>
            <p className="text-proper-text-secondary text-sm mt-1">
              Aucune agence dans cet onglet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-proper-gray bg-slate-50 text-left">
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Agence
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Ville
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    RCCM
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Email
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Date
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Statut
                  </th>
                  {activeTab === 'PENDING' && (
                    <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-proper-gray">
                {agencies.map((agency) => {
                  const agencyStatus = getAgencyStatus(agency)

                  return (
                    <tr
                      key={agency.id}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                      onClick={() => {
                        window.location.href = `/agencies/${agency.id}`
                      }}
                    >
                      <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                        <Link href={`/agencies/${agency.id}`} className="flex items-center gap-3">
                          <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-proper-gray">
                            {agency.logo_url ? (
                              <Image
                                src={agency.logo_url}
                                alt={agency.name}
                                fill
                                className="object-contain"
                                sizes="36px"
                              />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center text-slate-400 text-xs font-bold">
                                {agency.name.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>

                          <span className="font-semibold text-proper-text-primary hover:underline">
                            {agency.name}
                          </span>
                        </Link>
                      </td>

                      <td className="px-5 py-4 text-proper-text-secondary">{agency.city}</td>

                      <td className="px-5 py-4 text-proper-text-secondary font-mono text-xs">
                        {agency.rccm_number ?? '—'}
                      </td>

                      <td className="px-5 py-4 text-proper-text-secondary">{agency.email}</td>

                      <td className="px-5 py-4 text-proper-text-secondary whitespace-nowrap">
                        {formatDate(agency.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_BADGE[agencyStatus]}`}
                        >
                          {STATUS_LABEL[agencyStatus]}
                        </span>
                      </td>

                      {activeTab === 'PENDING' && (
                        <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => verifyMut.mutate(agency.id)}
                              disabled={verifyMut.isPending}
                              className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
                            >
                              {verifyMut.isPending ? 'En cours…' : 'Approuver'}
                            </button>

                            <button
                              onClick={() => {
                                setRejectTarget(agency.id)
                                setRejectNote('')
                              }}
                              className="px-3 py-1.5 border border-red-300 text-red-600 hover:bg-red-50 text-xs font-semibold rounded-lg transition"
                            >
                              Rejeter
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRejectTarget(null)
          }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-proper-text-primary mb-1">
              Rejeter l&apos;agence
            </h2>
            <p className="text-sm text-proper-text-secondary mb-4">
              Ce motif sera visible par l&apos;agence.
            </p>

            <textarea
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="Motif du rejet…"
              rows={4}
              className="w-full rounded-xl border border-proper-gray px-4 py-3 text-sm text-proper-text-primary placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
            />

            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setRejectTarget(null)}
                disabled={rejectMut.isPending}
                className="px-4 py-2 rounded-xl border border-proper-gray text-proper-text-secondary text-sm font-medium hover:bg-slate-50 transition disabled:opacity-50"
              >
                Annuler
              </button>

              <button
                onClick={handleRejectConfirm}
                disabled={rejectMut.isPending || !rejectNote.trim()}
                className="px-5 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition disabled:opacity-50"
              >
                {rejectMut.isPending ? 'En cours…' : 'Confirmer le rejet'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}