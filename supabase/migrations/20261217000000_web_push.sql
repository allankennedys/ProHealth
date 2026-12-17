-- Inscrições Web Push: uma por navegador. A mesma pessoa pode ativar no celular e no computador.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 2000),
  p256dh text not null check (char_length(p256dh) between 1 and 300),
  auth text not null check (char_length(auth) between 1 and 100),
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
drop policy if exists "push_subscriptions: ver as próprias" on public.push_subscriptions;
create policy "push_subscriptions: ver as próprias" on public.push_subscriptions for select using (user_id = auth.uid());
drop policy if exists "push_subscriptions: remover as próprias" on public.push_subscriptions;
create policy "push_subscriptions: remover as próprias" on public.push_subscriptions for delete using (user_id = auth.uid());
revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;

-- A gravação passa por aqui porque o navegador pode já ter sido usado por outra conta:
-- nesse caso a inscrição muda de dono e a conta anterior deixa de receber avisos nele.
create or replace function public.salvar_inscricao_push(p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Faça login para ativar as notificações'; end if;
  insert into push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
        user_agent = excluded.user_agent, created_at = now();
end;
$$;
revoke all on function public.salvar_inscricao_push(text, text, text, text) from public, anon;
grant execute on function public.salvar_inscricao_push(text, text, text, text) to authenticated;
