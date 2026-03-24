'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { fetchPendingProperties, publishProperty, rejectProperty } from '@/lib/api'
import { formatFCFA, formatDate, PROPERTY_TYPE_LABELS, LISTING_TYPE_LABELS } from '@/lib/utils/formatters'

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="h-16 bg-slate-100 rounded-xl" />
      ))}
    </div>
  )
}

export default function PropertiesPage() {
  const [rejectTarget, setRejectTarget] = useState<string | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const qc = useQueryClient()

  const { data: properties = [], isLoading } = useQuery({
    queryKey: ['properties', 'pending'],
    queryFn: fetchPendingProperties,
  })

  const publishMut = useMutation({
    mutationFn: publishProperty,
    onSuccess: () => {
      toast.success('Bien publié avec succès')
      qc.invalidateQueries({ queryKey: ['properties'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const rejectMut = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => rejectProperty(id, note),
    onSuccess: () => {
      toast.success('Bien rejeté')
      setRejectTarget(null)
      setRejectNote('')
      qc.invalidateQueries({ queryKey: ['properties'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-proper-text-primary">Propriétés en attente</h1>
        <p className="text-proper-text-secondary text-sm mt-0.5">
          {properties.length} bien{properties.length !== 1 ? 's' : ''} à valider
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-proper-gray shadow-sm overflow-hidden">
        {isLoading ? (
          <TableSkeleton />
        ) : properties.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-3xl mb-2">✅</p>
            <p className="text-proper-text-primary font-semibold">Tout est à jour</p>
            <p className="text-proper-text-secondary text-sm mt-1">Aucun bien en attente de validation.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-proper-gray bg-slate-50 text-left">
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Bien</th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Type</th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Prix</th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Ville</th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Publié par</th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Date</th>
                  <th className="px-5 py-3 text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-proper-gray">
                {properties.map((p) => {
                  const thumb = p.images.find(i => i.is_main) ?? p.images[0]
                  const publisher = p.agency?.name ?? p.owner?.full_name ?? '—'
                  return (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4">
                        <Link href={`/properties/${p.id}`} className="flex items-center gap-3">
                          <div className="relative w-12 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-proper-gray">
                            {thumb ? (
                              <Image src={thumb.image_url} alt={p.title} fill className="object-cover" sizes="48px" />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center text-slate-300 text-lg">🏠</span>
                            )}
                          </div>
                          <span className="font-semibold text-proper-text-primary hover:underline line-clamp-1 max-w-[160px]">
                            {p.title}
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-proper-text-secondary">
                        <div>{PROPERTY_TYPE_LABELS[p.property_type as keyof typeof PROPERTY_TYPE_LABELS] ?? p.property_type}</div>
                        <div className="text-xs text-slate-400">{LISTING_TYPE_LABELS[p.listing_type as keyof typeof LISTING_TYPE_LABELS] ?? p.listing_type}</div>
                      </td>
                      <td className="px-5 py-4 font-semibold text-proper-text-primary whitespace-nowrap">{formatFCFA(p.price)}</td>
                      <td className="px-5 py-4 text-proper-text-secondary">{p.city}</td>
                      <td className="px-5 py-4 text-proper-text-secondary">{publisher}</td>
                      <td className="px-5 py-4 text-proper-text-secondary whitespace-nowrap">{formatDate(p.created_at)}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => publishMut.mutate(p.id)}
                            disabled={publishMut.isPending}
                            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
                          >
                            Publier
                          </button>
                          <button
                            onClick={() => { setRejectTarget(p.id); setRejectNote('') }}
                            className="px-3 py-1.5 border border-red-300 text-red-600 hover:bg-red-50 text-xs font-semibold rounded-lg transition"
                          >
                            Rejeter
                          </button>
                          <Link
                            href={`/properties/${p.id}`}
                            className="px-3 py-1.5 border border-proper-gray text-proper-text-secondary hover:bg-slate-50 text-xs font-semibold rounded-lg transition"
                          >
                            Voir
                          </Link>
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

      {/* Reject modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setRejectTarget(null) }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-proper-text-primary mb-1">Rejeter le bien</h2>
            <p className="text-sm text-proper-text-secondary mb-4">Ce motif sera visible par le propriétaire.</p>
            <textarea
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="Motif du rejet (ex : photos insuffisantes, informations incorrectes…)"
              rows={4}
              className="w-full rounded-xl border border-proper-gray px-4 py-3 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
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
                onClick={() => { if (rejectNote.trim() && rejectTarget) rejectMut.mutate({ id: rejectTarget, note: rejectNote.trim() }) }}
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
