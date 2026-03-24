'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { login, setUser } from '@/lib/api'
import { saveTokens } from '@/lib/auth'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await login(email, password)
      if (res.user.role !== 'admin') {
        setError("Accès refusé : votre compte n'a pas les droits administrateur.")
        return
      }
      saveTokens({ access_token: res.access_token, refresh_token: res.refresh_token })
      setUser(res.user)
      router.replace('/dashboard')
    } catch (err: unknown) {
      setError((err as Error).message || 'Email ou mot de passe incorrect.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-proper-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold">
            <span className="text-amber-500">Proper</span>
            <span className="text-proper-text-primary">Mali</span>
          </h1>
          <p className="text-proper-text-secondary text-sm mt-1">Administration</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-proper-gray p-8">
          <h2 className="text-xl font-bold text-proper-text-primary mb-6">Connexion</h2>

          {error && (
            <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-proper-text-secondary uppercase tracking-wide mb-1.5">
                Adresse email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@propermali.ml"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-proper-gray text-sm text-proper-text-primary placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-proper-text-secondary uppercase tracking-wide mb-1.5">
                Mot de passe
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-proper-gray text-sm text-proper-text-primary placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400 transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl text-sm transition disabled:opacity-60 mt-2"
            >
              {loading ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
