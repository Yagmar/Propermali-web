'use client'

import { use, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { fetchProperty, publishProperty, rejectProperty } from '@/lib/api'
import { formatFCFA, formatDate, PROPERTY_TYPE_LABELS, LISTING_TYPE_LABELS } from '@/lib/utils/formatters'
import {
  WATER_ACCESS_FR,
  ELECTRICITY_ACCESS_FR,
  AMENITY_FR,
} from '@/lib/utils/propertyLabels'

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-proper-text-secondary uppercase tracking-wide">{label}</dt>
      <dd className="text-sm font-medium text-proper-text-primary mt-0.5">{value ?? '—'}</dd>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-proper-gray shadow-sm p-6">
      <h2 className="text-sm font-bold text-proper-text-primary mb-4 pb-3 border-b border-proper-gray">{title}</h2>
      {children}
    </div>
  )
}

export default function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const qc = useQueryClient()
  const [activeImg, setActiveImg] = useState(0)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectNote, setRejectNote] = useState('')

  const { data: property, isLoading, error } = useQuery({
    queryKey: ['property', id],
    queryFn: () => fetchProperty(id),
  })

  const publishMut = useMutation({
    mutationFn: () => publishProperty(id),
    onSuccess: () => {
      toast.success('Bien publié avec succès')
      qc.invalidateQueries({ queryKey: ['property', id] })
      qc.invalidateQueries({ queryKey: ['properties'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
      router.push('/properties')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const rejectMut = useMutation({
    mutationFn: (note: string) => rejectProperty(id, note),
    onSuccess: () => {
      toast.success('Bien rejeté')
      setShowRejectModal(false)
      qc.invalidateQueries({ queryKey: ['property', id] })
      qc.invalidateQueries({ queryKey: ['properties'] })
      qc.invalidateQueries({ queryKey: ['stats'] })
      router.push('/properties')
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (isLoading) {
    return (
      <div className="p-8 space-y-4 animate-pulse">
        <div className="h-8 w-56 bg-slate-200 rounded" />
        <div className="h-80 bg-slate-100 rounded-2xl" />
        <div className="h-40 bg-slate-100 rounded-2xl" />
      </div>
    )
  }

  if (error || !property) {
    return <div className="p-8 text-red-600">Impossible de charger ce bien.</div>
  }

  const images = [...property.images].sort((a, b) => (b.is_main ? 1 : 0) - (a.is_main ? 1 : 0))
  const isUnderReview = property.publication_status === 'under_review'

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
          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
            property.publication_status === 'published' ? 'bg-green-100 text-green-800 border-green-300' :
            property.publication_status === 'rejected'  ? 'bg-red-100 text-red-800 border-red-300' :
            'bg-amber-100 text-amber-800 border-amber-300'
          }`}>
            {property.publication_status === 'published' ? 'Publié' :
             property.publication_status === 'rejected'  ? 'Rejeté' : 'En attente'}
          </span>

          {isUnderReview && (
            <>
              <button
                onClick={() => { setShowRejectModal(true); setRejectNote('') }}
                className="px-4 py-2 border border-red-300 text-red-600 hover:bg-red-50 text-sm font-semibold rounded-xl transition"
              >
                Rejeter
              </button>
              <button
                onClick={() => publishMut.mutate()}
                disabled={publishMut.isPending}
                className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl transition disabled:opacity-50"
              >
                {publishMut.isPending ? 'En cours…' : '✓ Publier'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Rejection note */}
      {property.publication_status === 'rejected' && property.publication_note && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-5">
          <p className="text-sm font-semibold text-red-700 mb-1">Motif du rejet</p>
          <p className="text-sm text-red-600">{property.publication_note}</p>
        </div>
      )}

      <div className="max-w-5xl space-y-6">
        {/* Gallery + title */}
        <div className="bg-white rounded-2xl border border-proper-gray shadow-sm overflow-hidden">
          {images.length > 0 ? (
            <div className="p-4 space-y-3">
              <div className="relative w-full h-80 rounded-xl overflow-hidden bg-slate-100">
                <Image
                  src={images[activeImg].image_url}
                  alt={property.title}
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 1024px) 100vw, 800px"
                />
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((img, i) => (
                    <button
                      key={img.id}
                      onClick={() => setActiveImg(i)}
                      className={`relative shrink-0 w-16 h-14 rounded-lg overflow-hidden border-2 transition-all ${
                        i === activeImg ? 'border-green-600 scale-105' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <Image src={img.image_url} alt="" fill className="object-cover" sizes="64px" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="h-48 bg-slate-100 flex items-center justify-center">
              <span className="text-slate-400 text-sm">Aucune photo</span>
            </div>
          )}

          <div className="px-6 py-5">
            <h1 className="text-2xl font-bold text-proper-text-primary">{property.title}</h1>
            <p className="text-proper-text-secondary text-sm mt-1">
              {[property.city, property.commune, property.quartier].filter(Boolean).join(' · ')}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Ajouté le {formatDate(property.created_at)}
              {property.views_count != null && ` · ${property.views_count} vues`}
            </p>
          </div>
        </div>

        {/* Description */}
        {property.description && (
          <Section title="Description">
            <p className="text-sm text-proper-text-secondary leading-relaxed whitespace-pre-line">
              {property.description}
            </p>
          </Section>
        )}

        {/* General info */}
        <Section title="Informations générales">
          <dl className="grid grid-cols-2 md:grid-cols-3 gap-5">
            <InfoRow label="Type de bien"   value={PROPERTY_TYPE_LABELS[property.property_type as keyof typeof PROPERTY_TYPE_LABELS] ?? property.property_type} />
            <InfoRow label="Type d'annonce" value={LISTING_TYPE_LABELS[property.listing_type as keyof typeof LISTING_TYPE_LABELS] ?? property.listing_type} />
            <InfoRow label="Prix"           value={formatFCFA(property.price)} />
            {property.area        != null && <InfoRow label="Surface habitable" value={`${property.area} m²`} />}
            {property.terrain_area != null && <InfoRow label="Surface terrain"   value={`${property.terrain_area} m²`} />}
            {property.bedrooms    != null && <InfoRow label="Chambres"           value={property.bedrooms} />}
            {property.bathrooms   != null && <InfoRow label="Salles de bain"     value={property.bathrooms} />}
            <InfoRow label="Meublé"   value={property.furnished != null ? (property.furnished ? 'Oui' : 'Non') : undefined} />
            {property.commune  && <InfoRow label="Commune"  value={property.commune} />}
            {property.quartier && <InfoRow label="Quartier" value={property.quartier} />}
          </dl>
        </Section>

        {/* Infrastructure */}
{/* Infrastructure */}
{(
  (property.water_access && property.water_access !== 'none') ||
  (property.electricity_access && property.electricity_access !== 'none') ||
  (property.amenities?.length ?? 0) > 0
) && (
  <Section title="Infrastructure & équipements">
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-5">
        {property.water_access && property.water_access !== 'none' && (
          <InfoRow
            label="Accès eau"
            value={WATER_ACCESS_FR[property.water_access] ?? property.water_access}
          />
        )}

        {property.electricity_access && property.electricity_access !== 'none' && (
          <InfoRow
            label="Accès électricité"
            value={
              ELECTRICITY_ACCESS_FR[property.electricity_access] ??
              property.electricity_access
            }
          />
        )}
      </dl>

      {property.amenities && property.amenities.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-proper-text-secondary uppercase tracking-wide mb-2">
            Équipements
          </p>

          <div className="flex flex-wrap gap-2">
            {property.amenities.map((a) => (
              <span
                key={a}
                className="px-3 py-1 bg-slate-100 text-proper-text-primary text-xs font-medium rounded-full border border-proper-gray"
              >
                {AMENITY_FR[a] ?? a}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  </Section>
)}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Owner */}
          <Section title="Propriétaire">
            {property.owner ? (
              <dl className="space-y-3">
                <InfoRow label="Nom"       value={property.owner.full_name} />
                <InfoRow label="Email"     value={property.owner.email} />
                <InfoRow label="Téléphone" value={property.owner.phone_number} />
              </dl>
            ) : (
              <p className="text-sm text-proper-text-secondary">—</p>
            )}
            {property.agency && (
              <div className="mt-4 pt-4 border-t border-proper-gray">
                <p className="text-xs font-semibold text-proper-text-secondary uppercase tracking-wide mb-1.5">Agence</p>
                <p className="text-sm font-semibold text-proper-text-primary">{property.agency.name}</p>
                <p className="text-xs text-proper-text-secondary">{property.agency.email}</p>
              </div>
            )}
          </Section>

          {/* Contact */}
          {property.whatsapp_number && (
            <Section title="Contact">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-xl shrink-0">💬</div>
                <div>
                  <p className="text-xs text-proper-text-secondary">WhatsApp</p>
                  <p className="text-sm font-semibold text-proper-text-primary mt-0.5">{property.whatsapp_number}</p>
                </div>
              </div>
            </Section>
          )}
        </div>
      </div>

      {/* Reject modal */}
      {showRejectModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowRejectModal(false) }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-proper-text-primary mb-1">Rejeter le bien</h2>
            <p className="text-sm text-proper-text-secondary mb-4">Ce motif sera visible par le propriétaire.</p>
            <textarea
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="Motif du rejet…"
              rows={5}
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
                onClick={() => { if (rejectNote.trim()) rejectMut.mutate(rejectNote.trim()) }}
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
