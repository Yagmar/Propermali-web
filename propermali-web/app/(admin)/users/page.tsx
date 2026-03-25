'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { fetchUsers, banUser, unbanUser } from '@/lib/api'
import { formatDate } from '@/lib/utils/formatters'

const ROLE_BADGE: Record<string, string> = {
  admin: 'bg-purple-100 text-purple-800 border-purple-300',
  agency: 'bg-blue-100 text-blue-800 border-blue-300',
  user: 'bg-slate-100 text-slate-700 border-slate-300',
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

export default function UsersPage() {
  const router = useRouter()
  const qc = useQueryClient()
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [selectedUserName, setSelectedUserName] = useState<string>('')
  const [banReason, setBanReason] = useState('')
  const [showBanModal, setShowBanModal] = useState(false)

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  })

  const banMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => banUser(id, reason),
    onSuccess: () => {
      toast.success('Utilisateur banni avec succès')
      setShowBanModal(false)
      setSelectedUserId(null)
      setSelectedUserName('')
      setBanReason('')
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
      qc.invalidateQueries({ queryKey: ['user'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const unbanMut = useMutation({
    mutationFn: (id: string) => unbanUser(id),
    onSuccess: () => {
      toast.success('Utilisateur débanni avec succès')
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
      qc.invalidateQueries({ queryKey: ['user'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  function openBanModal(id: string, fullName: string) {
    setSelectedUserId(id)
    setSelectedUserName(fullName)
    setBanReason('')
    setShowBanModal(true)
  }

  function closeBanModal() {
    if (banMut.isPending) return
    setShowBanModal(false)
    setSelectedUserId(null)
    setSelectedUserName('')
    setBanReason('')
  }

  function handleBanConfirm() {
    if (!selectedUserId || !banReason.trim()) return
    banMut.mutate({ id: selectedUserId, reason: banReason.trim() })
  }

  function handleUnban(id: string, fullName: string) {
    const ok = window.confirm(`Confirmer le débannissement de ${fullName} ?`)
    if (!ok) return
    unbanMut.mutate(id)
  }

  const bannedCount = users.filter((u) => u.is_banned).length

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-proper-text-primary">Utilisateurs</h1>
          <p className="text-proper-text-secondary text-sm mt-0.5">
            {users.length} utilisateur{users.length !== 1 ? 's' : ''}
            {bannedCount > 0 && (
              <span className="text-red-600 font-medium">
                {' '}· {bannedCount} banni{bannedCount > 1 ? 's' : ''}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-proper-gray shadow-sm overflow-hidden">
        {isLoading ? (
          <TableSkeleton />
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-3xl mb-2">👥</p>
            <p className="text-proper-text-primary font-semibold">Aucun utilisateur</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-proper-gray bg-slate-50 text-left">
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Utilisateur
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Email
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Rôle
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Statut
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">
                    Inscrit le
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-proper-gray">
                {users.map((user) => {
                  const isBanned = Boolean(user.is_banned)
                  const isActionLoading =
                    (banMut.isPending && selectedUserId === user.id) || unbanMut.isPending

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                      onClick={() => router.push(`/users/${user.id}`)}
                    >
                      <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                        <Link href={`/users/${user.id}`} className="flex items-center gap-3 min-w-[220px]">
                          <div className="relative w-9 h-9 rounded-full overflow-hidden bg-slate-200 shrink-0">
                            {user.profile_image ? (
                              <Image
                                src={user.profile_image}
                                alt={user.full_name}
                                fill
                                className="object-cover"
                                sizes="36px"
                              />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-500">
                                {user.full_name.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="font-semibold text-proper-text-primary truncate hover:underline">
                              {user.full_name}
                            </p>
                            {isBanned && user.ban_reason && (
                              <p className="text-xs text-red-600 truncate mt-0.5">
                                Motif : {user.ban_reason}
                              </p>
                            )}
                          </div>
                        </Link>
                      </td>

                      <td className="px-5 py-4 text-proper-text-secondary whitespace-nowrap">
                        {user.email}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            ROLE_BADGE[user.role] ?? ROLE_BADGE.user
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            isBanned
                              ? 'bg-red-100 text-red-700 border-red-300'
                              : 'bg-green-100 text-green-700 border-green-300'
                          }`}
                        >
                          {isBanned ? 'Banni' : 'Actif'}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-proper-text-secondary whitespace-nowrap">
                        {formatDate(user.created_at)}
                      </td>

                      <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end">
                          {isBanned ? (
                            <button
                              onClick={() => handleUnban(user.id, user.full_name)}
                              disabled={isActionLoading}
                              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-green-300 text-green-700 bg-green-50 hover:bg-green-100 transition disabled:opacity-50"
                            >
                              {unbanMut.isPending ? 'En cours…' : 'Débannir'}
                            </button>
                          ) : (
                            <button
                              onClick={() => openBanModal(user.id, user.full_name)}
                              disabled={isActionLoading}
                              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-red-300 text-red-700 bg-red-50 hover:bg-red-100 transition disabled:opacity-50"
                            >
                              Bannir
                            </button>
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

      {showBanModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeBanModal()
          }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-proper-text-primary mb-1">Bannir l’utilisateur</h2>
            <p className="text-sm text-proper-text-secondary mb-4">
              Cette action bloquera l’accès de <span className="font-semibold">{selectedUserName}</span>.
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
                onClick={closeBanModal}
                disabled={banMut.isPending}
                className="px-4 py-2 rounded-xl border border-proper-gray text-proper-text-secondary text-sm font-medium hover:bg-slate-50 transition disabled:opacity-50"
              >
                Annuler
              </button>

              <button
                onClick={handleBanConfirm}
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