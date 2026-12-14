-- ============================================================
-- VADILION DIGITAL — ESPACE COMMERCIAL
-- ------------------------------------------------------------
-- À exécuter une fois dans Supabase : SQL Editor → New query →
-- coller ce fichier → Run. Ré-exécutable sans risque.
--
-- Contenu :
--   1. Tables        profiles, catalog_items, sales, messages
--   2. Fonctions     is_admin(), is_active(), dm_channel()
--   3. Règles RLS    qui peut lire / écrire quoi
--   4. Admin         création / suppression des comptes en SQL
--   5. Temps réel    messagerie
--   6. Catalogue     données de départ (prix à compléter)
--
-- Le premier compte admin se crée ensuite avec (dans le SQL Editor) :
--   select admin_create_user('admin', 'MotDePasseSolide', 'Prénom', 'Nom', 'admin');
-- ============================================================

create extension if not exists pgcrypto;

-- ============================================================
-- 1. TABLES
-- ============================================================

-- Un profil par compte (commercial ou admin)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  login       text not null unique,
  role        text not null default 'commercial' check (role in ('admin', 'commercial')),
  active      boolean not null default true,
  first_name  text not null default '',
  last_name   text not null default '',
  email       text not null default '',
  phone       text not null default '',
  address     text not null default '',
  vat_number  text not null default '',
  iban        text not null default '',
  created_at  timestamptz not null default now()
);

-- Ce que les commerciaux vendent : apps publiées et services sur mesure
create table if not exists public.catalog_items (
  id              uuid primary key default gen_random_uuid(),
  kind            text not null check (kind in ('app', 'service')),
  name            text not null,
  tagline         text not null default '',
  description     text not null default '',
  url             text not null default '',
  price           numeric(12, 2),            -- prix de vente HT (null = sur devis)
  price_note      text not null default '',  -- ex. « à partir de », « / mois »
  commission_pct  numeric(5, 2),             -- % gagné par le commercial
  sort            int not null default 100,
  published       boolean not null default true,
  created_at      timestamptz not null default now()
);

-- Ventes, saisies par l'admin
create table if not exists public.sales (
  id                uuid primary key default gen_random_uuid(),
  commercial_id     uuid references public.profiles (id) on delete set null,
  commercial_name   text not null default '',          -- conservé si le compte est supprimé
  item_id           uuid references public.catalog_items (id) on delete set null,
  kind              text not null check (kind in ('app', 'service')),
  label             text not null,                     -- ce qui a été vendu
  client            text not null default '',
  amount            numeric(12, 2) not null check (amount >= 0),   -- montant HT
  commission_pct    numeric(5, 2) not null default 0,
  commission_amount numeric(12, 2) generated always as (round(amount * commission_pct / 100, 2)) stored,
  status            text not null default 'signee' check (status in ('signee', 'commission_payee')),
  sold_at           date not null default current_date,
  created_at        timestamptz not null default now()
);

-- Messagerie : canal 'general' ou 'dm:<uuid>:<uuid>' (uuids triés)
create table if not exists public.messages (
  id          bigint generated always as identity primary key,
  channel     text not null,
  sender_id   uuid references public.profiles (id) on delete set null,
  sender_name text not null default '',
  body        text not null check (char_length(body) between 1 and 4000),
  created_at  timestamptz not null default now()
);

create index if not exists messages_channel_idx on public.messages (channel, created_at);
create index if not exists sales_commercial_idx on public.sales (commercial_id, sold_at);

-- ============================================================
-- 2. FONCTIONS D'AIDE
-- ============================================================

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and active);
$$;

create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and active);
$$;

-- Nom du canal privé entre deux personnes (ordre indifférent)
create or replace function public.dm_channel(a uuid, b uuid) returns text
language sql immutable as $$
  select 'dm:' || least(a::text, b::text) || ':' || greatest(a::text, b::text);
$$;

-- Un commercial ne peut pas changer son rôle, son statut ni son identifiant
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() and auth.uid() is not null then
    new.role   := old.role;
    new.active := old.active;
    new.login  := old.login;
  end if;
  return new;
end $$;

drop trigger if exists protect_profile on public.profiles;
create trigger protect_profile before update on public.profiles
  for each row execute function public.protect_profile();

-- Nom de l'expéditeur figé au moment de l'envoi
create or replace function public.stamp_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.sender_id := auth.uid();
  select trim(first_name || ' ' || last_name) into new.sender_name from profiles where id = auth.uid();
  new.created_at := now();
  return new;
end $$;

drop trigger if exists stamp_message on public.messages;
create trigger stamp_message before insert on public.messages
  for each row execute function public.stamp_message();

-- ============================================================
-- 3. RÈGLES D'ACCÈS (RLS)
-- ============================================================

alter table public.profiles      enable row level security;
alter table public.catalog_items enable row level security;
alter table public.sales         enable row level security;
alter table public.messages      enable row level security;

-- Profils : tout compte actif voit l'annuaire ; chacun modifie le sien ; l'admin gère tout
drop policy if exists profiles_read   on public.profiles;
drop policy if exists profiles_update on public.profiles;
drop policy if exists profiles_admin  on public.profiles;
create policy profiles_read   on public.profiles for select using (is_active());
create policy profiles_update on public.profiles for update using (id = auth.uid() and is_active()) with check (id = auth.uid());
create policy profiles_admin  on public.profiles for all    using (is_admin()) with check (is_admin());

-- Catalogue : lecture des fiches publiées ; écriture admin
drop policy if exists catalog_read  on public.catalog_items;
drop policy if exists catalog_admin on public.catalog_items;
create policy catalog_read  on public.catalog_items for select using (is_active() and published);
create policy catalog_admin on public.catalog_items for all    using (is_admin()) with check (is_admin());

-- Ventes : chacun voit les siennes ; l'admin voit et saisit tout
drop policy if exists sales_read  on public.sales;
drop policy if exists sales_admin on public.sales;
create policy sales_read  on public.sales for select using (commercial_id = auth.uid() and is_active());
create policy sales_admin on public.sales for all    using (is_admin()) with check (is_admin());

-- Messages : canal général pour tous ; messages privés pour les deux participants ;
-- l'admin lit tout, y compris les échanges entre commerciaux
drop policy if exists messages_read   on public.messages;
drop policy if exists messages_write  on public.messages;
drop policy if exists messages_delete on public.messages;
create policy messages_read on public.messages for select using (
  is_active() and (
    channel = 'general'
    or is_admin()
    or (channel like 'dm:%' and position(auth.uid()::text in channel) > 0)
  )
);
create policy messages_write on public.messages for insert with check (
  is_active() and (
    channel = 'general'
    or (channel like 'dm:%' and position(auth.uid()::text in channel) > 0)
  )
);
create policy messages_delete on public.messages for delete using (is_admin());

-- ============================================================
-- 4. ADMINISTRATION DES COMPTES
-- ------------------------------------------------------------
-- Appelables depuis l'espace admin, ou directement dans le SQL Editor.
-- Les inscriptions publiques restent fermées (Authentication →
-- Providers → Email → « Allow new users to sign up » désactivé).
-- ============================================================

-- Identifiant → adresse e-mail technique utilisée par Supabase Auth
create or replace function public.login_email(p_login text) returns text
language sql immutable as $$
  select case when position('@' in p_login) > 0 then lower(trim(p_login))
              else lower(trim(p_login)) || '@commercial.vadiliondigital.be' end;
$$;

create or replace function public.admin_create_user(
  p_login text, p_password text, p_first_name text default '', p_last_name text default '',
  p_role text default 'commercial', p_email text default '', p_phone text default ''
) returns uuid
language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  v_id    uuid := gen_random_uuid();
  v_email text := login_email(p_login);
begin
  -- Admin connecté, ou exécution directe dans le SQL Editor (pas de session)
  if not (is_admin() or auth.uid() is null) then
    raise exception 'Réservé à l''administrateur';
  end if;
  if char_length(coalesce(p_password, '')) < 8 then
    raise exception 'Mot de passe : 8 caractères minimum';
  end if;
  if exists (select 1 from auth.users where email = v_email) then
    raise exception 'Identifiant déjà utilisé : %', p_login;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    crypt(p_password, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
          jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
          'email', now(), now(), now());

  insert into public.profiles (id, login, role, first_name, last_name, email, phone)
  values (v_id, lower(trim(p_login)), p_role, p_first_name, p_last_name, p_email, p_phone);

  return v_id;
end $$;

create or replace function public.admin_set_password(p_user uuid, p_password text) returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  if not (is_admin() or auth.uid() is null) then
    raise exception 'Réservé à l''administrateur';
  end if;
  if char_length(coalesce(p_password, '')) < 8 then
    raise exception 'Mot de passe : 8 caractères minimum';
  end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now()
  where id = p_user;
end $$;

create or replace function public.admin_delete_user(p_user uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not (is_admin() or auth.uid() is null) then
    raise exception 'Réservé à l''administrateur';
  end if;
  if p_user = auth.uid() then
    raise exception 'Impossible de supprimer son propre compte';
  end if;
  delete from auth.users where id = p_user;   -- le profil suit (cascade)
end $$;

revoke all on function public.admin_create_user(text, text, text, text, text, text, text) from public, anon;
revoke all on function public.admin_set_password(uuid, text) from public, anon;
revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_create_user(text, text, text, text, text, text, text) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- ============================================================
-- 5. TEMPS RÉEL (messagerie)
-- ============================================================

do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;

-- ============================================================
-- 6. CATALOGUE DE DÉPART
-- ------------------------------------------------------------
-- Prix et commissions à compléter depuis l'espace admin.
-- N'insère rien si le catalogue contient déjà des fiches.
-- ============================================================

insert into public.catalog_items (kind, name, tagline, description, url, sort)
select * from (values
  ('app', 'AKTAM', 'La plateforme de coursiers en ville.',
   'Un colis à récupérer, un document à déposer ? Commandez un retrait et une livraison, de n''importe où à n''importe où dans votre ville : un coursier s''en charge.',
   'https://aktam.eu', 10),
  ('app', 'Smart-In', 'L''outil d''intelligence territoriale.',
   'Une adresse suffit pour analyser le quartier : qui y vit, qui y passe, qui y consomme, et quelle concurrence est déjà présente.',
   'https://smartinapp.eu', 20),
  ('app', 'Prospection Tool', 'L''outil des tournées commerciales.',
   'Les visites du jour sont classées dans l''ordre de la route, lancées dans Waze et suivies jusqu''à la relance. Le commercial retrouve sa progression sur tous ses appareils.',
   'https://demo.vadiliondigital.be/af-prospection', 30),
  ('app', 'City by Night', 'L''essentiel, livré la nuit.',
   'Quand tout est fermé, City by Night prend le relais : repas, pharmacie, courses et produits du quotidien livrés à domicile, de 18h à 8h du matin.',
   '', 40),
  ('app', 'Wasabi', 'La commande directe pour restaurants.',
   'Les clients fidèles commandent en direct via Wasabi, et le restaurant économise l''essentiel des commissions des grandes plateformes.',
   'https://platform-for-restaurants-omega.vercel.app/', 50),
  ('app', 'Dolce', 'La réservation directe pour hôtels.',
   'Les clients fidèles réservent en direct via Dolce, et l''hôtel économise l''essentiel des commissions des grandes plateformes.',
   '', 60),
  ('service', 'Applications & sites', 'Applications web et mobiles, espaces clients.',
   'Des applications pour l''équipe ou pour les clients de l''entreprise, conçues autour de son métier.', '', 110),
  ('service', 'Site vitrine', 'La présence en ligne de l''entreprise.',
   'Un site clair, rapide et à l''image de l''entreprise, pensé pour être trouvé et contacté.', '', 120),
  ('service', 'Outils internes', 'Planning, suivi, gestion.',
   'Des outils métier adaptés aux process de l''entreprise, à la place des tableurs et des logiciels mal ajustés.', '', 130),
  ('service', 'Automatisation', 'Moins de tâches répétitives.',
   'Les saisies, relances et transferts de données faits automatiquement : moins d''erreurs, plus de temps.', '', 140),
  ('service', 'Programme de fidélité', 'Faire revenir les clients.',
   'Carte, points, avantages : un programme sur mesure pour récompenser les clients réguliers.', '', 150),
  ('service', 'Tableaux de bord', 'Les chiffres en temps réel.',
   'Les données de l''entreprise centralisées, les indicateurs clés suivis en temps réel.', '', 160)
) as v(kind, name, tagline, description, url, sort)
where not exists (select 1 from public.catalog_items);
