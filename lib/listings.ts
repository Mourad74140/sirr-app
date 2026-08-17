import { createClient } from '@/lib/supabase/server';

// ---- Utilisé par le site public (app/page.tsx, app/search) ----
export async function getApprovedListings(filters?: { neighborhood?: string; privacyOnly?: boolean }) {
  const supabase = createClient();
  let query = supabase.from('listings').select('*').eq('status', 'approved');

  if (filters?.neighborhood) query = query.eq('neighborhood', filters.neighborhood);
  if (filters?.privacyOnly) query = query.eq('is_privacy_verified', true);

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getListingById(id: string) {
  const supabase = createClient();
  const { data, error } = await supabase.from('listings').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

// ---- Utilisé par le dashboard hôte (app/host) ----
export async function getMyListings(hostId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('listings')
    .select('*, bookings(*)')
    .eq('host_id', hostId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

// ---- Utilisé par l'admin (app/admin) ----
// Comme l'admin lit la MÊME table `listings` (juste sans filtre de statut,
// autorisé par la policy RLS "L'admin voit toutes les annonces"), toute
// annonce créée côté hôte apparaît ici automatiquement, sans synchronisation
// manuelle entre espaces.
export async function getPendingListings() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('listings')
    .select('*, profiles!listings_host_id_fkey(full_name)')
    .eq('status', 'pending')
    .order('submitted_at', { ascending: true });
  if (error) throw error;
  return data;
}

export async function getAllListingsForAdmin() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('listings')
    .select('*, profiles!listings_host_id_fkey(full_name)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}
