-- SPORTPULSE initial schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create type public.app_role as enum ('visitor', 'committee', 'admin');
create type public.event_status as enum ('draft', 'published', 'ongoing', 'completed', 'cancelled');
create type public.transaction_type as enum ('income', 'expense');
create type public.scenario_kind as enum ('pessimistic', 'realistic', 'optimistic', 'custom');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role public.app_role not null default 'committee',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  event_date date,
  location text,
  organizer text,
  target_participants integer not null default 0 check (target_participants >= 0),
  estimated_participants integer not null default 0 check (estimated_participants >= 0),
  capacity integer check (capacity is null or capacity >= 0),
  status public.event_status not null default 'draft',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.event_members (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique(event_id, user_id)
);

create table public.event_invitations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  email text,
  invite_code text unique not null default upper(substr(encode(gen_random_bytes(8),'hex'),1,10)),
  invited_by uuid not null references auth.users(id),
  expires_at timestamptz,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.budget_categories (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete cascade,
  name text not null,
  type public.transaction_type not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.budget_transactions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  category_id uuid references public.budget_categories(id) on delete set null,
  name text not null,
  type public.transaction_type not null,
  amount numeric(16,2) not null check (amount >= 0),
  description text,
  transaction_date date not null default current_date,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.scenarios (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  kind public.scenario_kind not null default 'custom',
  participants integer not null default 0 check (participants >= 0),
  paid_participant_rate numeric(5,2) not null default 100 check (paid_participant_rate between 0 and 100),
  ticket_price numeric(16,2) not null default 0 check (ticket_price >= 0),
  sponsor_income numeric(16,2) not null default 0 check (sponsor_income >= 0),
  other_income numeric(16,2) not null default 0 check (other_income >= 0),
  fixed_cost numeric(16,2) not null default 0 check (fixed_cost >= 0),
  variable_cost_per_participant numeric(16,2) not null default 0 check (variable_cost_per_participant >= 0),
  other_cost numeric(16,2) not null default 0 check (other_cost >= 0),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.risk_alerts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  title text not null,
  description text,
  level text not null check (level in ('low','medium','high','critical')),
  cause text,
  status text not null default 'open' check (status in ('open','resolved','ignored')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.decision_notes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  title text not null,
  decision text not null,
  reason text,
  assumptions text,
  consequences text,
  responsible_person text,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.decision_note_history (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.decision_notes(id) on delete cascade,
  snapshot jsonb not null,
  changed_by uuid not null default auth.uid() references auth.users(id),
  changed_at timestamptz not null default now()
);

create index events_created_by_idx on public.events(created_by);
create index event_members_user_idx on public.event_members(user_id);
create index budget_transactions_event_idx on public.budget_transactions(event_id);
create index scenarios_event_idx on public.scenarios(event_id);
create index decision_notes_event_idx on public.decision_notes(event_id);

create or replace function public.is_event_member(target_event uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.event_members m where m.event_id = target_event and m.user_id = auth.uid()) $$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin') $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, full_name, role)
  values(new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'committee')
  on conflict(id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_members enable row level security;
alter table public.event_invitations enable row level security;
alter table public.budget_categories enable row level security;
alter table public.budget_transactions enable row level security;
alter table public.scenarios enable row level security;
alter table public.risk_alerts enable row level security;
alter table public.decision_notes enable row level security;
alter table public.decision_note_history enable row level security;

create policy "Profiles read self or admin" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "Profile update self" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Published events public read" on public.events for select using (status = 'published' or public.is_event_member(id) or public.is_admin());
create policy "Authenticated create event" on public.events for insert to authenticated with check (created_by = auth.uid());
create policy "Members update event" on public.events for update to authenticated using (public.is_event_member(id) or public.is_admin()) with check (public.is_event_member(id) or public.is_admin());
create policy "Members delete event" on public.events for delete to authenticated using (public.is_event_member(id) or public.is_admin());

create policy "Members read membership" on public.event_members for select to authenticated using (public.is_event_member(event_id) or public.is_admin());
create policy "User can join self" on public.event_members for insert to authenticated with check (user_id = auth.uid());
create policy "Members remove membership" on public.event_members for delete to authenticated using (user_id = auth.uid() or public.is_admin());

create policy "Members manage invitations" on public.event_invitations for all to authenticated using (public.is_event_member(event_id) or public.is_admin()) with check (public.is_event_member(event_id) or public.is_admin());
create policy "Members read categories" on public.budget_categories for select to authenticated using (event_id is null or public.is_event_member(event_id) or public.is_admin());
create policy "Members manage custom categories" on public.budget_categories for all to authenticated using ((event_id is not null and public.is_event_member(event_id) and not is_default) or public.is_admin()) with check ((event_id is not null and public.is_event_member(event_id) and not is_default) or public.is_admin());

create policy "Members manage transactions" on public.budget_transactions for all to authenticated using (public.is_event_member(event_id) or public.is_admin()) with check (public.is_event_member(event_id) or public.is_admin());
create policy "Members manage scenarios" on public.scenarios for all to authenticated using (public.is_event_member(event_id) or public.is_admin()) with check (public.is_event_member(event_id) or public.is_admin());
create policy "Members manage risks" on public.risk_alerts for all to authenticated using (public.is_event_member(event_id) or public.is_admin()) with check (public.is_event_member(event_id) or public.is_admin());
create policy "Members manage notes" on public.decision_notes for all to authenticated using (public.is_event_member(event_id) or public.is_admin()) with check (public.is_event_member(event_id) or public.is_admin());
create policy "Members read note history" on public.decision_note_history for select to authenticated using (
  exists(select 1 from public.decision_notes n where n.id = note_id and public.is_event_member(n.event_id)) or public.is_admin()
);
create policy "Members add note history" on public.decision_note_history for insert to authenticated with check (
  exists(select 1 from public.decision_notes n where n.id = note_id and public.is_event_member(n.event_id)) or public.is_admin()
);

-- Default global budget categories (read-only to regular users)
insert into public.budget_categories(event_id,name,type,is_default) values
(null,'Penjualan Tiket','income',true),(null,'Sponsor','income',true),(null,'Tenant','income',true),(null,'Pendapatan Lainnya','income',true),
(null,'Sewa Tempat','expense',true),(null,'Konsumsi','expense',true),(null,'Perlengkapan','expense',true),(null,'Transportasi','expense',true),
(null,'Publikasi','expense',true),(null,'Operasional','expense',true),(null,'Pengeluaran Lainnya','expense',true);
