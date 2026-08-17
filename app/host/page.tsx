import { getCurrentProfile } from '@/lib/supabase/server';
import { getMyListings } from '@/lib/listings';
import { publishListing, respondToBooking, toggleListingPause } from '@/app/actions';

export const revalidate = 0;

const statusLabel: Record<string, string> = {
  pending: 'En attente de validation',
  approved: 'Active',
  rejected: 'Refusée',
  paused: 'En pause'
};

export default async function HostDashboard() {
  const profile = await getCurrentProfile();
  const listings = await getMyListings(profile!.id);

  return (
    <main className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold">Bienvenue, {profile?.full_name} 👋</h1>
      <p className="text-inkSoft mb-8">Votre espace hôte</p>

      <section className="bg-white rounded-2xl shadow p-6 mb-10">
        <h2 className="font-bold mb-4">Mes annonces</h2>
        {listings.length === 0 && <p className="text-inkSoft text-sm">Aucune annonce pour l'instant.</p>}
        <div className="space-y-3">
          {listings.map((l: any) => (
            <div key={l.id} className="flex items-center justify-between border-b pb-3">
              <div>
                <p className="font-bold text-sm">{l.title}</p>
                <p className="text-xs text-inkSoft">{l.neighborhood} · {l.price_per_hour} MAD/h</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-gray-100">
                  {statusLabel[l.status]}
                </span>
                {(l.status === 'approved' || l.status === 'paused') && (
                  <form action={toggleListingPause.bind(null, l.id, l.status === 'approved')}>
                    <button className="text-xs font-bold underline">
                      {l.status === 'approved' ? 'Mettre en pause' : 'Réactiver'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow p-6 mb-10">
        <h2 className="font-bold mb-4">Demandes de réservation reçues</h2>
        {listings.every((l: any) => !l.bookings?.length) && (
          <p className="text-inkSoft text-sm">Aucune demande pour l'instant.</p>
        )}
        <div className="space-y-3">
          {listings.flatMap((l: any) =>
            (l.bookings || []).map((b: any) => (
              <div key={b.id} className="flex items-center justify-between border-b pb-3">
                <div>
                  <p className="font-bold text-sm">{l.title}</p>
                  <p className="text-xs text-inkSoft">
                    {b.booking_date} · {b.start_time}–{b.end_time} · {b.amount} MAD
                  </p>
                </div>
                {b.status === 'pending' ? (
                  <div className="flex gap-2">
                    <form action={respondToBooking.bind(null, b.id, 'accepted')}>
                      <button className="text-xs font-bold bg-duck text-white px-3 py-1.5 rounded-lg">Accepter</button>
                    </form>
                    <form action={respondToBooking.bind(null, b.id, 'declined')}>
                      <button className="text-xs font-bold bg-gray-100 px-3 py-1.5 rounded-lg">Refuser</button>
                    </form>
                  </div>
                ) : (
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-teal-50 text-duckDeep">
                    {b.status === 'accepted' ? 'Acceptée' : 'Refusée'}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow p-6">
        <h2 className="font-bold mb-4">Publier une nouvelle annonce</h2>
        <form action={publishListing} className="grid grid-cols-2 gap-4">
          <input name="title" placeholder="Titre" required className="border rounded-lg px-3 py-2 col-span-2" />
          <input name="neighborhood" placeholder="Quartier" required className="border rounded-lg px-3 py-2" />
          <select name="listing_type" className="border rounded-lg px-3 py-2">
            <option value="privee">Privée</option>
            <option value="residentielle">Résidentielle</option>
            <option value="pro">Professionnelle</option>
          </select>
          <input name="price_per_hour" type="number" placeholder="Prix / heure (MAD)" required className="border rounded-lg px-3 py-2" />
          <input name="capacity" type="number" placeholder="Capacité max" className="border rounded-lg px-3 py-2" />
          <textarea name="description" placeholder="Description" className="border rounded-lg px-3 py-2 col-span-2" />
          <input name="amenities" placeholder="Équipements (séparés par des virgules)" className="border rounded-lg px-3 py-2 col-span-2" />
          <label className="flex items-center gap-2 col-span-2 text-sm">
            <input type="checkbox" name="is_privacy_verified" /> Ma piscine est sans vis-à-vis
          </label>
          <button className="col-span-2 bg-coral text-white font-bold py-3 rounded-lg">
            Publier (soumis à validation)
          </button>
        </form>
      </section>
    </main>
  );
}
