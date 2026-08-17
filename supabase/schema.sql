-- ============================================================
-- SIRR — Schéma Supabase
-- Une seule base de données partagée par les 3 espaces :
-- public (recherche/réservation), hôte (dashboard), admin (modération)
-- ============================================================

-- ------------------------------------------------------------
-- 1. PROFILES — étend auth.users avec un rôle
-- ------------------------------------------------------------
create type user_role as enum ('client', 'host', 'admin');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  role user_role not null default 'client',
  created_at timestamptz not null default now()
);

-- Crée automatiquement un profil "client" à l'inscription
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', 'Utilisateur'), 'client');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ------------------------------------------------------------
-- 2. LISTINGS — les piscines
-- ------------------------------------------------------------
create type listing_status as enum ('pending', 'approved', 'rejected', 'paused');
create type listing_type as enum ('privee', 'residentielle', 'pro');

create table listings (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  neighborhood text not null,        -- quartier de Tanger
  listing_type listing_type not null default 'privee',
  price_per_hour numeric not null,
  capacity int not null default 10,
  is_privacy_verified boolean not null default false,  -- "sans vis-à-vis"
  amenities text[] not null default '{}',
  photos text[] not null default '{}',                 -- URLs Supabase Storage
  status listing_status not null default 'pending',
  submitted_at timestamptz not null default now(),
  moderated_at timestamptz,
  moderated_by uuid references profiles(id),
  rating numeric not null default 5.0,
  created_at timestamptz not null default now()
);

create index listings_status_idx on listings(status);
create index listings_host_idx on listings(host_id);
create index listings_neighborhood_idx on listings(neighborhood);

-- Tarifs par période (ex: prix majoré en été)
create table listing_price_rules (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  price_per_hour numeric not null
);

-- Jours bloqués manuellement par l'hôte
create table listing_blocked_dates (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  blocked_date date not null,
  unique(listing_id, blocked_date)
);

-- ------------------------------------------------------------
-- 3. BOOKINGS — demandes / réservations
-- ------------------------------------------------------------
create type booking_status as enum ('pending', 'accepted', 'declined', 'cancelled');

create table bookings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  client_id uuid not null references profiles(id) on delete cascade,
  booking_date date not null,
  start_time time not null,
  end_time time not null,
  guests int not null default 2,
  amount numeric not null,
  status booking_status not null default 'pending',
  created_at timestamptz not null default now()
);

create index bookings_listing_idx on bookings(listing_id);
create index bookings_client_idx on bookings(client_id);

-- ------------------------------------------------------------
-- 4. MESSAGES — conversations hôte <-> client
-- ------------------------------------------------------------
create table conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  client_id uuid not null references profiles(id) on delete cascade,
  host_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(listing_id, client_id)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

-- ------------------------------------------------------------
-- 5. REVIEWS
-- ------------------------------------------------------------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  client_id uuid not null references profiles(id) on delete cascade,
  booking_id uuid references bookings(id),
  stars int not null check (stars between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY — c'est ce qui relie proprement les 3 espaces :
-- chacun ne voit que ce à quoi il a droit, dans LA MÊME base.
-- ============================================================

alter table profiles enable row level security;
alter table listings enable row level security;
alter table listing_price_rules enable row level security;
alter table listing_blocked_dates enable row level security;
alter table bookings enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table reviews enable row level security;

-- Fonction utilitaire : le rôle de l'utilisateur connecté
create function public.current_role()
returns user_role as $$
  select role from profiles where id = auth.uid();
$$ language sql stable security definer;

-- ---- PROFILES ----
create policy "Un utilisateur voit et modifie son propre profil"
  on profiles for select using (auth.uid() = id or current_role() = 'admin');
create policy "Un utilisateur modifie son propre profil"
  on profiles for update using (auth.uid() = id);

-- ---- LISTINGS ----
-- Public : uniquement les annonces approuvées
create policy "Le public voit les annonces approuvées"
  on listings for select using (status = 'approved');
-- L'hôte voit et gère ses propres annonces, quel que soit leur statut
create policy "L'hôte voit ses propres annonces"
  on listings for select using (auth.uid() = host_id);
create policy "L'hôte crée ses propres annonces"
  on listings for insert with check (auth.uid() = host_id);
create policy "L'hôte modifie ses propres annonces (hors statut de modération)"
  on listings for update using (auth.uid() = host_id);
-- L'admin voit et modère tout
create policy "L'admin voit toutes les annonces"
  on listings for select using (current_role() = 'admin');
create policy "L'admin modère toutes les annonces"
  on listings for update using (current_role() = 'admin');

-- ---- PRICE RULES / BLOCKED DATES ----
create policy "Lecture publique des tarifs (annonces approuvées)"
  on listing_price_rules for select using (
    exists (select 1 from listings l where l.id = listing_id and l.status = 'approved')
  );
create policy "L'hôte gère les tarifs de ses annonces"
  on listing_price_rules for all using (
    exists (select 1 from listings l where l.id = listing_id and l.host_id = auth.uid())
  );
create policy "L'hôte gère le calendrier de ses annonces"
  on listing_blocked_dates for all using (
    exists (select 1 from listings l where l.id = listing_id and l.host_id = auth.uid())
  );

-- ---- BOOKINGS ----
create policy "Le client voit ses propres réservations"
  on bookings for select using (auth.uid() = client_id);
create policy "Le client crée une réservation"
  on bookings for insert with check (auth.uid() = client_id);
create policy "L'hôte voit les réservations de ses annonces"
  on bookings for select using (
    exists (select 1 from listings l where l.id = listing_id and l.host_id = auth.uid())
  );
create policy "L'hôte accepte/refuse les réservations de ses annonces"
  on bookings for update using (
    exists (select 1 from listings l where l.id = listing_id and l.host_id = auth.uid())
  );
create policy "L'admin voit toutes les réservations"
  on bookings for select using (current_role() = 'admin');

-- ---- MESSAGES / CONVERSATIONS ----
create policy "Participants d'une conversation"
  on conversations for select using (auth.uid() = client_id or auth.uid() = host_id);
create policy "Créer une conversation"
  on conversations for insert with check (auth.uid() = client_id or auth.uid() = host_id);
create policy "Lire les messages de ses conversations"
  on messages for select using (
    exists (select 1 from conversations c where c.id = conversation_id and (c.client_id = auth.uid() or c.host_id = auth.uid()))
  );
create policy "Envoyer un message dans ses conversations"
  on messages for insert with check (
    auth.uid() = sender_id and
    exists (select 1 from conversations c where c.id = conversation_id and (c.client_id = auth.uid() or c.host_id = auth.uid()))
  );

-- ---- REVIEWS ----
create policy "Avis publics en lecture"
  on reviews for select using (true);
create policy "Le client poste un avis sur sa réservation"
  on reviews for insert with check (auth.uid() = client_id);
