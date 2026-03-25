'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { fetchReports, reviewReport, dismissReport } from '@/lib/api'
import { formatDate } from '@/lib/utils/formatters'

type Tab = 'pending' | 'reviewed' | 'dismissed'
type ActionMode = 'review' | 'dismiss'

const TABS: { key: Tab; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'reviewed', label: 'Reviewed' },
  { key: 'dismissed', label: 'Dismissed' },
]

const REASON_LABELS: Record<string, string> = {
  fraud: 'Arnaque',
  fake_listing: 'Fausse annonce',
  spam: 'Spam',
  inappropriate: 'Contenu inapproprié',
  wrong_price: 'Prix erroné',
  other: 'Autre',
}

const REASON_BADGES: Record<string, string> = {
  fraud: 'bg-red-100 text-red-700 border-red-300',
  fake_listing: 'bg-orange-100 text-orange-700 border-orange-300',
  spam: 'bg-yellow-100 text-yellow-700 border-yellow-300',
  inappropriate: 'bg-pink-100 text-pink-700 border-pink-300',
  wrong_price: 'bg-blue-100 text-blue-700 border-blue-300',
  other: 'bg-slate-100 text-slate-700 border-slate-300',
}

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="h-14 bg-slate-100 rounded-xl" />
      ))}
    </div>
  )
}

function getTargetHref(targetType: string, targetId: string) {
  if (targetType === 'property') return `/properties/${targetId}`
  if (targetType === 'agency') return `/agencies/${targetId}`
  return null
}

function getTargetLabel(targetType: string, targetId: string) {
  const typeLabel =
    targetType === 'property'
      ? 'Bien'
      : targetType === 'agency'
        ? 'Agence'
        : targetType === 'user'
          ? 'Utilisateur'
          : targetType

  return `${typeLabel} · ${targetId.slice(0, 8)}`
}

export default function ReportsPage() {
  const qc = useQueryClient()
  const [activeTab, setActiveTab] = useState<Tab>('pending')
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null)
  const [actionMode, setActionMode] = useState<ActionMode>('review')
  const [adminNote, setAdminNote] = useState('')

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['reports', activeTab],
    queryFn: () => fetchReports(activeTab),
  })

  const reviewMut = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => reviewReport(id, note),
    onSuccess: () => {
      toast.success('Signalement traité')
      closeModal()
      qc.invalidateQueries({ queryKey: ['reports'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const dismissMut = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => dismissReport(id, note),
    onSuccess: () => {
      toast.success('Signalement rejeté')
      closeModal()
      qc.invalidateQueries({ queryKey: ['reports'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  function openModal(id: string, mode: ActionMode) {
    setSelectedReportId(id)
    setActionMode(mode)
    setAdminNote('')
  }

  function closeModal() {
    if (reviewMut.isPending || dismissMut.isPending) return
    setSelectedReportId(null)
    setAdminNote('')
  }

  function handleConfirm() {
    if (!selectedReportId) return

    const note = adminNote.trim()

    if (actionMode === 'review') {
      reviewMut.mutate({ id: selectedReportId, note })
    } else {
      dismissMut.mutate({ id: selectedReportId, note })
    }
  }

  const isPendingAction = reviewMut.isPending || dismissMut.isPending

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-proper-text-primary">Signalements</h1>
        <p className="text-proper-text-secondary text-sm mt-0.5">
          {reports.length} signalement{reports.length !== 1 ? 's' : ''}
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
        ) : reports.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-3xl mb-2">🚩</p>
            <p className="text-proper-text-primary font-semibold">Aucun signalement</p>
            <p className="text-proper-text-secondary text-sm mt-1">
              Aucun signalement dans cet onglet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-proper-gray bg-slate-50 text-left">
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Reporter
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Cible
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Raison
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Description
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Date
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-proper-gray">
                {reports.map((report) => {
                  const href = getTargetHref(report.target_type, report.target_id)

                  return (
                    <tr key={report.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4 min-w-[220px]">
                        {report.reporter ? (
                          <div>
                            <p className="font-semibold text-proper-text-primary">
                              {report.reporter.full_name}
                            </p>
                            <p className="text-xs text-proper-text-secondary mt-0.5">
                              {report.reporter.email}
                            </p>
                          </div>
                        ) : (
                          <span className="text-proper-text-secondary">Anonyme</span>
                        )}
                      </td>

                      <td className="px-5 py-4 min-w-[170px]">
                        {href ? (
                          <Link
                            href={href}
                            className="text-sm font-medium text-green-700 hover:underline"
                          >
                            {getTargetLabel(report.target_type, report.target_id)}
                          </Link>
                        ) : (
                          <span className="text-proper-text-secondary">
                            {getTargetLabel(report.target_type, report.target_id)}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            REASON_BADGES[report.reason] ?? REASON_BADGES.other
                          }`}
                        >
                          {REASON_LABELS[report.reason] ?? report.reason}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-proper-text-secondary max-w-[320px]">
                        <div className="truncate" title={report.description ?? ''}>
                          {report.description || '—'}
                        </div>
                        {report.admin_note && activeTab !== 'pending' && (
                          <p className="text-xs text-slate-500 mt-1 truncate" title={report.admin_note}>
                            Note admin : {report.admin_note}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-proper-text-secondary whitespace-nowrap">
                        {formatDate(report.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {activeTab === 'pending' ? (
                            <>
                              <button
                                onClick={() => openModal(report.id, 'review')}
                                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition"
                              >
                                Traiter
                              </button>
                              <button
                                onClick={() => openModal(report.id, 'dismiss')}
                                className="px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg transition"
                              >
                                Rejeter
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

      {selectedReportId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal()
          }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-proper-text-primary mb-1">
              {actionMode === 'review' ? 'Traiter le signalement' : 'Rejeter le signalement'}
            </h2>

            <p className="text-sm text-proper-text-secondary mb-4">
              Cette note admin sera enregistrée avec l’action.
            </p>

            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Note admin…"
              rows={5}
              className="w-full rounded-xl border border-proper-gray px-4 py-3 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
            />

            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={closeModal}
                disabled={isPendingAction}
                className="px-4 py-2 rounded-xl border border-proper-gray text-proper-text-secondary text-sm font-medium hover:bg-slate-50 transition disabled:opacity-50"
              >
                Annuler
              </button>

              <button
                onClick={handleConfirm}
                disabled={isPendingAction}
                className={`px-5 py-2 rounded-xl text-white text-sm font-semibold transition disabled:opacity-50 ${
                  actionMode === 'review'
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'bg-slate-700 hover:bg-slate-800'
                }`}
              >
                {isPendingAction
                  ? 'En cours…'
                  : actionMode === 'review'
                    ? 'Confirmer'
                    : 'Confirmer le rejet'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}