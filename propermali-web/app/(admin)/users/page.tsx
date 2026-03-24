'use client'

import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import { fetchUsers } from '@/lib/api'
import { formatDate } from '@/lib/utils/formatters'

const ROLE_BADGE: Record<string, string> = {
  admin:  'bg-purple-100 text-purple-800 border-purple-300',
  agency: 'bg-blue-100 text-blue-800 border-blue-300',
  user:   'bg-slate-100 text-slate-700 border-slate-300',
}

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {[...Array(6)].map((_, i) => <div key={i} className="h-14 bg-slate-100 rounded-xl" />)}
    </div>
  )
}

export default function UsersPage() {
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  })

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-proper-text-primary">Utilisateurs</h1>
        <p className="text-proper-text-secondary text-sm mt-0.5">{users.length} utilisateur{users.length !== 1 ? 's' : ''}</p>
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
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Utilisateur</th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Email</th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Rôle</th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Inscrit le</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-proper-gray">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative w-9 h-9 rounded-full overflow-hidden bg-slate-200 shrink-0">
                          {user.profile_image ? (
                            <Image src={user.profile_image} alt={user.full_name} fill className="object-cover" sizes="36px" />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-500">
                              {user.full_name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <span className="font-semibold text-proper-text-primary">{user.full_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-proper-text-secondary">{user.email}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${ROLE_BADGE[user.role] ?? ROLE_BADGE.user}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-proper-text-secondary whitespace-nowrap">{formatDate(user.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
