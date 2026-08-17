import { getPendingListings, getAllListingsForAdmin } from '@/lib/listings';
import { moderateListing } from '@/app/actions';

export const revalidate = 0;

export default async function AdminPage() {
  const pending = await getPendingListings();
  const all = await getAllListingsForAdmin();

  return (
    <main className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold">Tableau de bord admin</h1>
      <p className="text-inkSoft mb-8">{all.length} annonces au total · {pending.length} en attente</p>

      <section className="bg-white rounded-2xl shadow p-6 mb-10">
        <h2 className="font-bold mb-4">Annonces à valider</h2>
        {pending.length === 0 && <p className="text-inkSoft text-sm">Aucune annonce en attente. 🎉</p>}
        <div className="space-y-3">
          {pending.map((l: any) => (
            <div key={l.id} className="flex items-center justify-between border-b pb-3">
              <div>
                <p className="font-bold text-sm">{l.title}</p>
                <p className="text-xs text-inkSoft">
                  {l.profiles?.full_name} · {l.neighborhood} · {l.price_per_hour} MAD/h
                </p>
              </div>
              <div className="flex gap-2">
                <form action={moderateListing.bind(null, l.id, 'approved')}>
                  <button className="text-xs font-bold bg-duck text-white px-3 py-1.5 rounded-lg">Approuver</button>
                </form>
                <form action={moderateListing.bind(null, l.id, 'rejected')}>
                  <button className="text-xs font-bold bg-gray-100 px-3 py-1.5 rounded-lg">Refuser</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow p-6">
        <h2 className="font-bold mb-4">Toutes les annonces</h2>
        <div className="space-y-3">
          {all.map((l: any) => (
            <div key={l.id} className="flex items-center justify-between border-b pb-3">
              <div>
                <p className="font-bold text-sm">{l.title}</p>
                <p className="text-xs text-inkSoft">{l.profiles?.full_name} · {l.neighborhood}</p>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-gray-100">{l.status}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
