create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text, birth_date date,
  aceitou_termos boolean not null default false,
  
  created_at timestamp default now(), updated_at timestamp default now()
);
create table if not exists public.glucose_logs (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete cascade,
  glucose_mgdl numeric not null,
  measured_at timestamp default now()
);
create table if not exists public.blood_pressure_logs (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete cascade,
  systolic numeric not null, diastolic numeric not null,
  measured_at timestamp default now()
);
create table if not exists public.medicamentos (
  id uuid primary key default gen_random_uuid(),
  usuario uuid references auth.users (id),
  nome text not null, dosagem text, created_at timestamp default now()
);
create table if not exists public.lembretes (
  id uuid primary key default gen_random_uuid(),
  medicamento_id uuid references public.medicamentos (id) on delete cascade,
  horario time not null, repetir boolean default true, criado_em timestamp default now()
);
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text unique not null, p256dh text not null, auth text not null,
  user_agent text, created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.glucose_logs enable row level security;
alter table public.blood_pressure_logs enable row level security;
alter table public.medicamentos enable row level security;
alter table public.lembretes enable row level security;

create policy "profiles: próprio lê" on public.profiles for select using (auth.uid() = id);
create policy "profiles: próprio atualiza" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "glucose_logs: próprio" on public.glucose_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "blood_pressure_logs: próprio" on public.blood_pressure_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "medicamentos: próprio" on public.medicamentos for all using (auth.uid() = usuario) with check (auth.uid() = usuario);
create policy "lembretes: próprio" on public.lembretes for all
  using (exists (select 1 from public.medicamentos m where m.id = medicamento_id and m.usuario = auth.uid()));
