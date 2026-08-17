'use server';

import { createClient, getCurrentProfile } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

// ------------------------------------------------------------
// HÔTE : publier une annonce -> statut "pending" par défaut.
// Elle apparaîtra instantanément dans la file de l'admin (même table),
// et sur le site public dès qu'elle sera approuvée.
// ------------------------------------------------------------
export async function publishListing(formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== 'host' && profile.role !== 'admin')) {
    throw new Error('Non autorisé');
  }

  const supabase = createClient();
  const { error } = await supabase.from('listings').insert({
    host_id: profile.id,
    title: String(formData.get('title')),
    description: String(formData.get('description') || ''),
    neighborhood: String(formData.get('neighborhood')),
    listing_type: String(formData.get('listing_type') || 'privee'),
    price_per_hour: Number(formData.get('price_per_hour')),
    capacity: Number(formData.get('capacity') || 10),
    is_privacy_verified: formData.get('is_privacy_verified') === 'on',
    amenities: String(formData.get('amenities') || '')
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean),
    status: 'pending'
  });

  if (error) throw error;

  revalidatePath('/host');
  revalidatePath('/admin');
}

// ------------------------------------------------------------
// ADMIN : modération d'une annonce
// ------------------------------------------------------------
export async function moderateListing(listingId: string, decision: 'approved' | 'rejected') {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== 'admin') throw new Error('Non autorisé');

  const supabase = createClient();
  const { error } = await supabase
    .from('listings')
    .update({ status: decision, moderated_at: new Date().toISOString(), moderated_by: profile.id })
    .eq('id', listingId);

  if (error) throw error;

  // Ces trois chemins étaient jusqu'ici 3 fichiers HTML séparés qui ne se voyaient pas.
  // Ici, une seule mise à jour en base + ces trois revalidations suffisent à les synchroniser.
  revalidatePath('/');
  revalidatePath('/search');
  revalidatePath('/admin');
  revalidatePath('/host');
}

export async function toggleListingPause(listingId: string, pause: boolean) {
  const profile = await getCurrentProfile();
  if (!profile) throw new Error('Non autorisé');

  const supabase = createClient();
  const { error } = await supabase
    .from('listings')
    .update({ status: pause ? 'paused' : 'approved' })
    .eq('id', listingId)
    .eq('host_id', profile.id); // RLS protège aussi ça, mais on le vérifie explicitement

  if (error) throw error;
  revalidatePath('/host');
  revalidatePath('/');
}

// ------------------------------------------------------------
// CLIENT : demande de réservation (sans paiement pour l'instant —
// statut "pending", confirmée manuellement par l'hôte ou via WhatsApp)
// ------------------------------------------------------------
export async function requestBooking(formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile) throw new Error('Vous devez être connecté pour réserver');

  const listingId = String(formData.get('listing_id'));
  const pricePerHour = Number(formData.get('price_per_hour'));
  const hours = Number(formData.get('hours') || 2);

  const supabase = createClient();
  const { error } = await supabase.from('bookings').insert({
    listing_id: listingId,
    client_id: profile.id,
    booking_date: String(formData.get('booking_date')),
    start_time: String(formData.get('start_time')),
    end_time: String(formData.get('end_time')),
    guests: Number(formData.get('guests') || 2),
    amount: pricePerHour * hours,
    status: 'pending'
  });

  if (error) throw error;
  revalidatePath('/host');
  revalidatePath('/account');
}

// ------------------------------------------------------------
// HÔTE : accepter / refuser une demande de réservation
// ------------------------------------------------------------
export async function respondToBooking(bookingId: string, decision: 'accepted' | 'declined') {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== 'host') throw new Error('Non autorisé');

  const supabase = createClient();
  const { error } = await supabase.from('bookings').update({ status: decision }).eq('id', bookingId);
  if (error) throw error;

  revalidatePath('/host');
  revalidatePath('/account');
}
