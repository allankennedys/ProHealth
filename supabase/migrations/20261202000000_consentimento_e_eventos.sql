alter table public.consentimentos alter column registrado_em set default clock_timestamp();

alter table public.consentimentos drop constraint if exists consentimentos_tipo_check;
alter table public.consentimentos add constraint consentimentos_tipo_check
  check (tipo in ('termos_uso', 'uso_ia', 'diagnostico'));

-- O gatilho do antigo recurso de IA (criado antes das migrations) depende da coluna e sai junto com ela.
drop trigger if exists trigger_delete_relatorios_on_ia_optout on public.profiles;
drop function if exists public.delete_relatorios_on_ia_optout();
alter table public.profiles drop column if exists aceitou_uso_ia;

create or replace function public.registrar_consentimento(p_tipo text, p_aceito boolean, p_versao text default '1.0')
returns timestamptz language plpgsql security definer set search_path = public as $$
declare v_quando timestamptz;
begin
  if auth.uid() is null then raise exception 'Faça login para registrar o consentimento'; end if;
  if p_tipo not in ('termos_uso', 'diagnostico') then raise exception 'Tipo de consentimento inválido'; end if;
  insert into consentimentos (usuario_id, tipo, versao, aceito)
  values (auth.uid(), p_tipo, coalesce(p_versao, '1.0'), p_aceito)
  returning registrado_em into v_quando;

  if p_tipo = 'termos_uso' then
    update profiles set aceitou_termos = p_aceito where id = auth.uid();
  end if;

  perform public.audit_registrar('consentimento', 'consentimentos', p_tipo,
    jsonb_build_object('aceito', p_aceito, 'versao', p_versao));
  return v_quando;
end;
$$;
revoke all on function public.registrar_consentimento(text, boolean, text) from public, anon;
grant execute on function public.registrar_consentimento(text, boolean, text) to authenticated;

create table if not exists public.eventos_uso (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  criado_em timestamptz not null default now()
);
create index if not exists eventos_uso_usuario_idx on public.eventos_uso (usuario_id, criado_em desc);
alter table public.eventos_uso enable row level security;
drop policy if exists "eventos_uso: ver os próprios" on public.eventos_uso;
create policy "eventos_uso: ver os próprios" on public.eventos_uso for select using (usuario_id = auth.uid());
revoke all on public.eventos_uso from anon, authenticated;
grant select on public.eventos_uso to authenticated;

create or replace function public.registrar_evento(p_nome text) returns void
language plpgsql security definer set search_path = public as $$
declare v_aceito boolean;
begin
  if auth.uid() is null then return; end if;
  select aceito into v_aceito from consentimentos
   where usuario_id = auth.uid() and tipo = 'diagnostico'
   order by registrado_em desc limit 1;
  if coalesce(v_aceito, false) is not true then return; end if;
  insert into eventos_uso (usuario_id, nome) values (auth.uid(), left(p_nome, 60));
end;
$$;
revoke all on function public.registrar_evento(text) from public, anon;
grant execute on function public.registrar_evento(text) to authenticated;
