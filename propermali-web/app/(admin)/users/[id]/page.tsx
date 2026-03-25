'use client'

import { use, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { fetchUser, banUser, unbanUser } from '@/lib/api'
import { formatDate } from '@/lib/utils/formatters'

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
        {label}
      </dt>
      <dd className="text-sm font-medium text-proper-text-primary mt-0.5">
        {value || '—'}
      </dd>
    </div>
  )
}

const ROLE_BADGE: Record<string, string> = {
  admin: 'bg-purple-100 text-purple-800 border-purple-300',
  agency: 'bg-blue-100 text-blue-800 border-blue-300',
  user: 'bg-slate-100 text-slate-700 border-slate-300',
}

export default function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const qc = useQueryClient()

  const [showBanModal, setShowBanModal] = useState(false)
  const [banReason, setBanReason] = useState('')

  const { data: user, isLoading, error } = useQuery({
    queryKey: ['user', id],
    queryFn: () => fetchUser(id),
  })

  const banMut = useMutation({
    mutationFn: (reason: string) => banUser(id, reason),
    onSuccess: () => {
      toast.success('Utilisateur banni avec succès')
      setShowBanModal(false)
      setBanReason('')
      qc.invalidateQueries({ queryKey: ['user', id] })
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const unbanMut = useMutation({
    mutationFn: () => unbanUser(id),
    onSuccess: () => {
      toast.success('Utilisateur débanni avec succès')
      qc.invalidateQueries({ queryKey: ['user', id] })
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (isLoading) {
    return (
      <div className="p-8 space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 rounded" />
        <div className="h-56 bg-slate-100 rounded-2xl" />
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="p-8">
        <p className="text-red-600">Impossible de charger cet utilisateur.</p>
      </div>
    )
  }

  const isBanned = Boolean(user.is_banned)

  function handleUnban() {
    if (!user) return
  
    const ok = window.confirm(`Confirmer le débannissement de ${user.full_name} ?`)
    if (!ok) return
  
    unbanMut.mutate()
  }

  return (
    <div className="p-6 lg:p-8">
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
              isBanned
                ? 'bg-red-100 text-red-800 border-red-300'
                : 'bg-green-100 text-green-800 border-green-300'
            }`}
          >
            {isBanned ? 'Banni' : 'Actif'}
          </span>

          {isBanned ? (
            <button
              onClick={handleUnban}
              disabled={unbanMut.isPending}
              className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50"
            >
              {unbanMut.isPending ? 'En cours…' : 'Débannir'}
            </button>
          ) : (
            <button
              onClick={() => {
                setShowBanModal(true)
                setBanReason('')
              }}
              className="px-4 py-2 border border-red-300 text-red-600 hover:bg-red-50 text-sm font-semibold rounded-xl transition"
            >
              Bannir
            </button>
          )}
        </div>
      </div>

      {isBanned && user.ban_reason && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-5">
          <p className="text-sm font-semibold text-red-700 mb-1">Motif du bannissement</p>
          <p className="text-sm text-red-600">{user.ban_reason}</p>
        </div>
      )}

      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-proper-gray shadow-sm p-6 flex items-start gap-5 flex-wrap">
          <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-proper-gray shrink-0">
            {user.profile_image ? (
              <Image
                src={user.profile_image}
                alt={user.full_name}
                fill
                className="object-cover"
                sizes="80px"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-slate-400">
                {user.full_name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div>
            <h1 className="text-2xl font-bold text-proper-text-primary">{user.full_name}</h1>
            <p className="text-proper-text-secondary text-sm mt-0.5">{user.email}</p>
            <p className="text-xs text-slate-400 mt-1">Inscrit le {formatDate(user.created_at)}</p>

            <span
              className={`inline-flex items-center mt-2 text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                ROLE_BADGE[user.role] ?? ROLE_BADGE.user
              }`}
            >
              {user.role}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-proper-gray shadow-sm p-6">
          <h2 className="text-sm font-bold text-proper-text-primary mb-4 pb-3 border-b border-proper-gray">
            Informations générales
          </h2>

          <dl className="grid grid-cols-2 md:grid-cols-3 gap-5">
            <InfoRow label="Nom complet" value={user.full_name} />
            <InfoRow label="Email" value={user.email} />
            <InfoRow label="Rôle" value={user.role} />
            <InfoRow label="Statut" value={isBanned ? 'Banni' : 'Actif'} />
            <InfoRow label="Inscrit le" value={formatDate(user.created_at)} />
          </dl>
        </div>
      </div>

      {showBanModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowBanModal(false)
          }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-proper-text-primary mb-1">Bannir l’utilisateur</h2>
            <p className="text-sm text-proper-text-secondary mb-4">
              Cette action bloquera l’accès de <span className="font-semibold">{user.full_name}</span>.
            </p>

            <textarea
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder="Motif du bannissement…"
              rows={5}
              className="w-full rounded-xl border border-proper-gray px-4 py-3 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
            />

            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setShowBanModal(false)}
                disabled={banMut.isPending}
                className="px-4 py-2 rounded-xl border border-proper-gray text-proper-text-secondary text-sm font-medium hover:bg-slate-50 transition disabled:opacity-50"
              >
                Annuler
              </button>

              <button
                onClick={() => {
                  if (banReason.trim()) banMut.mutate(banReason.trim())
                }}
                disabled={banMut.isPending || !banReason.trim()}
                className="px-5 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition disabled:opacity-50"
              >
                {banMut.isPending ? 'En cours…' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}