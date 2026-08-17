'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();
  const [role, setRole] = useState<'client' | 'host'>('client');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const email = String(form.get('email'));
    const password = String(form.get('password'));
    const fullName = String(form.get('full_name'));

    // 1. Crée le compte Auth
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } }
    });
    if (signUpError || !data.user) {
      setError(signUpError?.message ?? 'Erreur lors de la création du compte');
      setLoading(false);
      return;
    }

    // 2. Le trigger `handle_new_user` a déjà créé un profil "client" par défaut.
    //    Si la personne s'inscrit comme hôte, on met simplement à jour le rôle.
    if (role === 'host') {
      await supabase.from('profiles').update({ role: 'host' }).eq('id', data.user.id);
    }

    router.push(role === 'host' ? '/host' : '/');
    router.refresh();
  }

  return (
    <main className="max-w-md mx-auto mt-16 p-8 bg-white rounded-2xl shadow">
      <h1 className="text-xl font-bold mb-6">Créer un compte</h1>

      <div className="flex gap-2 mb-6">
        <button
          type="button"
          onClick={() => setRole('client')}
          className={`flex-1 py-2 rounded-lg font-semibold text-sm border ${
            role === 'client' ? 'bg-duck text-white border-duck' : 'border-gray-200 text-inkSoft'
          }`}
        >
          Voyageur
        </button>
        <button
          type="button"
          onClick={() => setRole('host')}
          className={`flex-1 py-2 rounded-lg font-semibold text-sm border ${
            role === 'host' ? 'bg-duck text-white border-duck' : 'border-gray-200 text-inkSoft'
          }`}
        >
          Propriétaire
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input name="full_name" placeholder="Nom complet" required className="w-full border rounded-lg px-3 py-2" />
        <input name="email" type="email" placeholder="Email" required className="w-full border rounded-lg px-3 py-2" />
        <input
          name="password"
          type="password"
          placeholder="Mot de passe"
          required
          minLength={6}
          className="w-full border rounded-lg px-3 py-2"
        />
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button
          disabled={loading}
          className="w-full bg-coral text-white font-bold py-3 rounded-lg disabled:opacity-50"
        >
          {loading ? 'Création…' : 'Créer mon compte'}
        </button>
      </form>
    </main>
  );
}
