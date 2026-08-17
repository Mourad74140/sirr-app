import { getListingById } from '@/lib/listings';
import { requestBooking } from '@/app/actions';
import { getCurrentProfile } from '@/lib/supabase/server';

export const revalidate = 0;

export default async function ListingPage({ params }: { params: { id: string } }) {
  const listing = await getListingById(params.id);
  const profile = await getCurrentProfile();

  return (
    <main className="max-w-4xl mx-auto px-6 py-10 grid md:grid-cols-3 gap-10">
      <div className="md:col-span-2">
        <h1 className="text-2xl font-bold">{listing.title}</h1>
        <p className="text-inkSoft mt-1">{listing.neighborhood}</p>
        {listing.is_privacy_verified && (
          <span className="inline-block mt-3 text-xs font-bold bg-teal-50 text-duckDeep px-3 py-1 rounded-full">
            Sans vis-à-vis vérifié
          </span>
        )}
        <p className="mt-6 text-sm leading-relaxed text-inkSoft">{listing.description}</p>

        <h3 className="font-bold mt-8 mb-2">Équipements</h3>
        <ul className="text-sm text-inkSoft grid grid-cols-2 gap-2">
          {listing.amenities.map((a: string) => (
            <li key={a}>✓ {a}</li>
          ))}
        </ul>
      </div>

      <div className="bg-white rounded-2xl shadow p-6 h-fit sticky top-6">
        <p className="text-2xl font-bold text-duckDeep">{listing.price_per_hour} MAD <span className="text-sm text-inkSoft font-medium">/ heure</span></p>

        {!profile && (
          <p className="text-sm text-inkSoft mt-4">
            <a href="/login" className="text-duckDeep font-bold">Connectez-vous</a> pour envoyer une demande de réservation.
          </p>
        )}

        {profile && (
          <form action={requestBooking} className="space-y-3 mt-4">
            <input type="hidden" name="listing_id" value={listing.id} />
            <input type="hidden" name="price_per_hour" value={listing.price_per_hour} />
            <div>
              <label className="text-xs font-bold text-inkSoft uppercase">Date</label>
              <input name="booking_date" type="date" required className="w-full border rounded-lg px-3 py-2" />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="text-xs font-bold text-inkSoft uppercase">Début</label>
                <input name="start_time" type="time" required className="w-full border rounded-lg px-3 py-2" />
              </div>
              <div className="flex-1">
                <label className="text-xs font-bold text-inkSoft uppercase">Fin</label>
                <input name="end_time" type="time" required className="w-full border rounded-lg px-3 py-2" />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-inkSoft uppercase">Personnes</label>
              <input name="guests" type="number" defaultValue={2} min={1} max={listing.capacity} className="w-full border rounded-lg px-3 py-2" />
            </div>
            <input type="hidden" name="hours" value={2} />
            <button className="w-full bg-coral text-white font-bold py-3 rounded-lg">
              Envoyer la demande
            </button>
            <p className="text-xs text-inkSoft">
              Pas de paiement en ligne pour l'instant — l'hôte confirme la demande, le règlement se fait
              directement avec lui (WhatsApp, CashPlus...).
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
