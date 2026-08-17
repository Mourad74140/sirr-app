# Sirr — App Next.js + Supabase

Base de code réelle qui remplace les 3 maquettes HTML séparées (site public, dashboard hôte,
admin) par **une seule application connectée à une seule base de données Supabase**.

## Ce que ça résout par rapport à la maquette HTML
Dans la maquette, approuver une annonce dans l'admin ne se répercutait pas sur le site public,
et publier une annonce côté hôte n'apparaissait pas dans l'admin — chaque fichier vivait dans
son coin. Ici, les trois espaces lisent/écrivent la **même table `listings`** en base, avec des
règles de sécurité (RLS) qui décident qui voit quoi. Approuver une annonce dans `/admin` la fait
apparaître instantanément sur `/` (site public) et dans `/host` (le dashboard de l'hôte qui l'a
publiée) — sans aucune synchronisation manuelle.

## Démarrage

1. **Créer un projet Supabase** sur https://supabase.com (gratuit pour démarrer).
2. Dans l'éditeur SQL du projet, exécuter le contenu de `supabase/schema.sql` — ça crée toutes
   les tables, les rôles (client/hôte/admin) et les règles de sécurité.
3. Copier `.env.local.example` vers `.env.local` et renseigner l'URL et la clé "anon" du projet
   (Project Settings → API dans le dashboard Supabase).
4. `npm install`
5. `npm run dev` puis ouvrir http://localhost:3000

## Devenir admin (pour tester la modération)
Après inscription, dans l'éditeur SQL Supabase :
```sql
update profiles set role = 'admin' where id = 'l-uuid-de-votre-utilisateur';
```
(trouvable dans Authentication → Users)

## Ce qui est construit
- **Auth** avec rôles (client / hôte / admin) via Supabase Auth + table `profiles`
- **Site public** (`/`) : annonces approuvées uniquement
- **Fiche piscine** (`/listing/[id]`) : demande de réservation **sans paiement** (statut
  "pending", confirmée par l'hôte — comme discuté, le paiement est à décider plus tard)
- **Dashboard hôte** (`/host`, protégé) : publier une annonce, voir ses annonces, accepter/refuser
  les demandes de réservation, mettre en pause une annonce
- **Admin** (`/admin`, protégé) : file d'annonces à valider, approuver/refuser, vue de toutes les
  annonces

## Ce qui reste à construire (pas encore porté depuis la maquette)
- Messagerie hôte ↔ client
- Calendrier de disponibilité + tarifs par période (le schéma SQL les prévoit déjà :
  `listing_price_rules`, `listing_blocked_dates` — il manque l'interface)
- Upload de photos (prévoir Supabase Storage)
- Avis clients (table `reviews` déjà prête)
- Le flux de paiement, volontairement laissé de côté

## Déploiement
Le plus simple : [Vercel](https://vercel.com) (gratuit pour démarrer), en connectant le repo et
en renseignant les mêmes variables d'environnement que `.env.local`.
