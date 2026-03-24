export function formatFCFA(amount: number): string {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' FCFA'
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(dateStr))
}

export const PROPERTY_TYPE_LABELS: Record<string, string> = {
  house:     'Maison',
  apartment: 'Appartement',
  land:      'Terrain',
  office:    'Bureau',
  shop:      'Commerce',
  other:     'Autre',
}

export const LISTING_TYPE_LABELS: Record<string, string> = {
  sale:       'Vente',
  rent_long:  'Location longue durée',
  rent_short: 'Location courte durée',
}
