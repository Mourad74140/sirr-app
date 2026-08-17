import Link from 'next/link';
import { getApprovedListings } from '@/lib/listings';

export const revalidate = 0; // toujours lire les données à jour

export default async function HomePage() {
  const listings = await getApprovedListings();

  return (
    <main>
      <section className="bg-duck text-white px-8 py-16 rounded-b-3xl">
        <p className="uppercase text-xs font-bold tracking-wide mb-3">Location de piscines privées · Tanger</p>
        <h1 className="text-4xl font-bold max-w-xl">Une piscine rien qu'à vous, quelque part à Tanger.</h1>
      </section>

      <section className="px-8 py-12">
        <h2 className="text-2xl font-bold mb-6">Piscines disponibles ({listings.length})</h2>

        {listings.length === 0 && (
          <p className="text-inkSoft">
            Aucune annonce approuvée pour l'instant — les nouvelles annonces publiées par les hôtes
            apparaissent ici automatiquement dès qu'un admin les valide.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {listings.map((l) => (
            <Link
              key={l.id}
              href={`/listing/${l.id}`}
              className="bg-white rounded-2xl shadow overflow-hidden hover:-translate-y-1 transition"
            >
              <div className="h-36 bg-gray-100 flex items-center justify-center text-inkSoft text-sm">
                {l.photos?.[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.photos[0]} alt={l.title} className="w-full h-full object-cover" />
                ) : (
                  'Photo à venir'
                )}
              </div>
              <div className="p-4">
                <p className="text-xs font-bold uppercase text-inkSoft">{l.neighborhood}</p>
                <p className="font-bold text-sm mt-1">{l.title}</p>
                <div className="flex justify-between items-center mt-3">
                  <span className="text-duckDeep font-bold text-sm">{l.price_per_hour} MAD/h</span>
                  {l.is_privacy_verified && (
                    <span className="text-[10px] font-bold bg-teal-50 text-duckDeep px-2 py-1 rounded-full">
                      Sans vis-à-vis
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
