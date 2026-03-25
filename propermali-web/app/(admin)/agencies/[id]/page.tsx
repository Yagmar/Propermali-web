'use client'

import { use, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  fetchAgency,
  verifyAgency,
  rejectAgency,
  suspendAgency,
  unsuspendAgency,
} from '@/lib/api'
import { formatDate } from '@/lib/utils/formatters'

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
        {label}
      </dt>
      <dd className="text-sm font-medium text-proper-text-primary mt-0.5">{value || '—'}</dd>
    </div>
  )
}

type AgencyStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED'

function getAgencyStatus(agency: {
  status?: string
  verification_status?: string
}): AgencyStatus {
  const raw = agency.status ?? agency.verification_status

  if (raw === 'SUSPENDED') return 'SUSPENDED'
  if (raw === 'VERIFIED') return 'VERIFIED'
  if (raw === 'REJECTED') return 'REJECTED'
  return 'PENDING'
}

export default function AgencyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const qc = useQueryClient()

  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectNote, setRejectNote] = useState('')

  const [showSuspendModal, setShowSuspendModal] = useState(false)
  const [suspendNote, setSuspendNote] = useState('')

  const { data: agency, isLoading, error } = useQuery({
    queryKey: ['agency', id],
    queryFn: () => fetchAgency(id),
  })

  const verifyMut = useMutation({
    mutationFn: () => verifyAgency(id),
    onSuccess: () => {
      toast.success('Agence approuvée avec succès')
      qc.invalidateQueries({ queryKey: ['agency', id] })
      qc.invalidateQueries({ queryKey: ['agencies'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
      router.push('/agencies')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const rejectMut = useMutation({
    mutationFn: (note: string) => rejectAgency(id, note),
    onSuccess: () => {
      toast.success('Agence rejetée')
      setShowRejectModal(false)
      setRejectNote('')
      qc.invalidateQueries({ queryKey: ['agency', id] })
      qc.invalidateQueries({ queryKey: ['agencies'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
      router.push('/agencies')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const suspendMut = useMutation({
    mutationFn: (note: string) => suspendAgency(id, note),
    onSuccess: () => {
      toast.success('Agence suspendue')
      setShowSuspendModal(false)
      setSuspendNote('')
      qc.invalidateQueries({ queryKey: ['agency', id] })
      qc.invalidateQueries({ queryKey: ['agencies'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const unsuspendMut = useMutation({
    mutationFn: () => unsuspendAgency(id),
    onSuccess: () => {
      toast.success('Suspension levée avec succès')
      qc.invalidateQueries({ queryKey: ['agency', id] })
      qc.invalidateQueries({ queryKey: ['agencies'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (isLoading) {
    return (
      <div className="p-8 space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 rounded" />
        <div className="h-64 bg-slate-100 rounded-2xl" />
      </div>
    )
  }

  if (error || !agency) {
    return (
      <div className="p-8">
        <p className="text-red-600">Impossible de charger l&apos;agence.</p>
      </div>
    )
  }

  const agencyStatus = getAgencyStatus(agency)
  const isPending = agencyStatus === 'PENDING'
  const isVerified = agencyStatus === 'VERIFIED'
  const isSuspended = agencyStatus === 'SUSPENDED'

  function handleUnsuspend() {
    const ok = window.confirm('Confirmer la levée de la suspension de cette agence ?')
    if (!ok) return
    unsuspendMut.mutate()
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <button
          onClick={() => router.back()}
          className="text-sm text-proper-text-secondary hover:text-proper-text-primary flex items-center gap-1.5 transition"
        >
          ← Retour
        </button>

        <div className="flex items-center gap-3 flex-wrap">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
              agencyStatus === 'VERIFIED'
                ? 'bg-green-100 text-green-800 border-green-300'
                : agencyStatus === 'REJECTED'
                  ? 'bg-red-100 text-red-800 border-red-300'
                  : agencyStatus === 'SUSPENDED'
                    ? 'bg-orange-100 text-orange-800 border-orange-300'
                    : 'bg-amber-100 text-amber-800 border-amber-300'
            }`}
          >
            {agencyStatus === 'VERIFIED'
              ? 'Vérifiée'
              : agencyStatus === 'REJECTED'
                ? 'Rejetée'
                : agencyStatus === 'SUSPENDED'
                  ? 'Suspendue'
                  : 'En attente'}
          </span>

          {isPending && (
            <>
              <button
                onClick={() => {
                  setShowRejectModal(true)
                  setRejectNote('')
                }}
                className="px-4 py-2 border border-red-300 text-red-600 hover:bg-red-50 text-sm font-semibold rounded-xl transition"
              >
                Rejeter
              </button>
              <button
                onClick={() => verifyMut.mutate()}
                disabled={verifyMut.isPending}
                className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50"
              >
                {verifyMut.isPending ? 'En cours…' : '✓ Approuver'}
              </button>
            </>
          )}

          {isVerified && (
            <button
              onClick={() => {
                setShowSuspendModal(true)
                setSuspendNote('')
              }}
              className="px-4 py-2 border border-orange-300 text-orange-700 hover:bg-orange-50 text-sm font-semibold rounded-xl transition"
            >
              Suspendre
            </button>
          )}

          {isSuspended && (
            <button
              onClick={handleUnsuspend}
              disabled={unsuspendMut.isPending}
              className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50"
            >
              {unsuspendMut.isPending ? 'En cours…' : 'Lever la suspension'}
            </button>
          )}
        </div>
      </div>

      {/* Rejection note */}
      {agencyStatus === 'REJECTED' && agency.verification_note && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-5">
          <p className="text-sm font-semibold text-red-700 mb-1">Motif du rejet</p>
          <p className="text-sm text-red-600">{agency.verification_note}</p>
        </div>
      )}

      {/* Suspension note */}
      {isSuspended && (
        <div className="mb-6 bg-orange-50 border border-orange-200 rounded-2xl p-5">
          <p className="text-sm font-semibold text-orange-700 mb-1">
            Cette agence est suspendue
          </p>
          {agency.verification_note ? (
            <p className="text-sm text-orange-700">{agency.verification_note}</p>
          ) : (
            <p className="text-sm text-orange-700">Aucun motif renseigné.</p>
          )}
        </div>
      )}

      <div className="space-y-6">
        {/* Header card */}
        <div className="bg-white rounded-2xl border border-proper-gray shadow-sm p-6 flex items-start gap-5 flex-wrap">
          <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-proper-gray shrink-0">
            {agency.logo_url ? (
              <Image
                src={agency.logo_url}
                alt={agency.name}
                fill
                className="object-contain"
                sizes="80px"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-slate-400">
                {agency.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div>
            <h1 className="text-2xl font-bold text-proper-text-primary">{agency.name}</h1>
            <p className="text-proper-text-secondary text-sm mt-0.5">{agency.city}</p>
            <p className="text-xs text-slate-400 mt-1">Créée le {formatDate(agency.created_at)}</p>

            {agency.is_email_verified && (
              <span className="inline-flex items-center mt-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                Email vérifié
              </span>
            )}
          </div>
        </div>

        {/* Infos */}
        <div className="bg-white rounded-2xl border border-proper-gray shadow-sm p-6">
          <h2 className="text-sm font-bold text-proper-text-primary mb-4 pb-3 border-b border-proper-gray">
            Informations générales
          </h2>

          <dl className="grid grid-cols-2 md:grid-cols-3 gap-5">
            <InfoRow label="Email" value={agency.email} />
            <InfoRow label="Téléphone" value={agency.phone} />
            <InfoRow label="Ville" value={agency.city} />
            <InfoRow label="Adresse" value={agency.address} />
            <InfoRow label="RCCM" value={agency.rccm_number} />
            <InfoRow label="NIF" value={agency.nif_number} />
            {agency.verified_at && <InfoRow label="Vérifiée le" value={formatDate(agency.verified_at)} />}
          </dl>
        </div>

        {/* Documents */}
        {(agency.rccm_document_url || agency.license_document_url) && (
          <div className="bg-white rounded-2xl border border-proper-gray shadow-sm p-6">
            <h2 className="text-sm font-bold text-proper-text-primary mb-4 pb-3 border-b border-proper-gray">
              Documents officiels
            </h2>

            <div className="flex flex-col gap-3">
              {agency.rccm_document_url && (
                <a
                  href={agency.rccm_document_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 border border-proper-gray rounded-xl text-sm font-medium text-proper-text-primary transition w-fit"
                >
                  📄 Document RCCM
                  <span className="text-proper-text-secondary text-xs">↗</span>
                </a>
              )}

              {agency.license_document_url && (
                <a
                  href={agency.license_document_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 border border-proper-gray rounded-xl text-sm font-medium text-proper-text-primary transition w-fit"
                >
                  📋 Licence professionnelle
                  <span className="text-proper-text-secondary text-xs">↗</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Reject modal */}
      {showRejectModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowRejectModal(false)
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
              className="w-full rounded-xl border border-proper-gray px-4 py-3 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
            />

            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setShowRejectModal(false)}
                disabled={rejectMut.isPending}
                className="px-4 py-2 rounded-xl border border-proper-gray text-proper-text-secondary text-sm font-medium hover:bg-slate-50 transition disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  if (rejectNote.trim()) rejectMut.mutate(rejectNote.trim())
                }}
                disabled={rejectMut.isPending || !rejectNote.trim()}
                className="px-5 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition disabled:opacity-50"
              >
                {rejectMut.isPending ? 'En cours…' : 'Confirmer le rejet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Suspend modal */}
      {showSuspendModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSuspendModal(false)
          }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-proper-text-primary mb-1">
              Suspendre l&apos;agence
            </h2>
            <p className="text-sm text-proper-text-secondary mb-4">
              Ce motif sera visible par l&apos;agence.
            </p>

            <textarea
              value={suspendNote}
              onChange={(e) => setSuspendNote(e.target.value)}
              placeholder="Motif de la suspension…"
              rows={4}
              className="w-full rounded-xl border border-proper-gray px-4 py-3 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
            />

            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setShowSuspendModal(false)}
                disabled={suspendMut.isPending}
                className="px-4 py-2 rounded-xl border border-proper-gray text-proper-text-secondary text-sm font-medium hover:bg-slate-50 transition disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  if (suspendNote.trim()) suspendMut.mutate(suspendNote.trim())
                }}
                disabled={suspendMut.isPending || !suspendNote.trim()}
                className="px-5 py-2 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 transition disabled:opacity-50"
              >
                {suspendMut.isPending ? 'En cours…' : 'Confirmer la suspension'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}