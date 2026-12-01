
create or replace function public.chamada_de_cliente() returns boolean
language sql stable as $$
  select current_user in ('authenticated', 'anon');
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  ocorrido_em timestamptz not null default now(),
  usuario_id uuid,
  acao text not null,
  entidade text not null,
  entidade_id text,
  detalhes jsonb not null default '{}'::jsonb
);
create index if not exists audit_log_usuario_idx on public.audit_log (usuario_id, ocorrido_em desc);
create index if not exists audit_log_entidade_idx on public.audit_log (entidade, ocorrido_em desc);

create or replace function public.audit_imutavel() returns trigger
language plpgsql as $$
begin
  raise exception 'O registro de auditoria não pode ser alterado nem apagado'
    using errcode = 'insufficient_privilege';
end;
$$;
drop trigger if exists audit_log_sem_update_delete on public.audit_log;
create trigger audit_log_sem_update_delete before update or delete on public.audit_log
  for each row execute function public.audit_imutavel();
drop trigger if exists audit_log_sem_truncate on public.audit_log;
create trigger audit_log_sem_truncate before truncate on public.audit_log
  for each statement execute function public.audit_imutavel();

alter table public.audit_log enable row level security;
drop policy if exists "audit_log: admin lê" on public.audit_log;
create policy "audit_log: admin lê" on public.audit_log for select using (public.is_admin());
drop policy if exists "audit_log: usuário lê os próprios" on public.audit_log;
create policy "audit_log: usuário lê os próprios" on public.audit_log for select using (usuario_id = auth.uid());
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

create or replace function public.audit_registrar(p_acao text, p_entidade text, p_entidade_id text, p_detalhes jsonb default '{}')
returns void language sql security definer set search_path = public as $$
  insert into public.audit_log (usuario_id, acao, entidade, entidade_id, detalhes)
  values (auth.uid(), p_acao, p_entidade, p_entidade_id, coalesce(p_detalhes, '{}'));
$$;
revoke all on function public.audit_registrar(text, text, text, jsonb) from public, anon, authenticated;

create or replace function public.audit_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_row jsonb := to_jsonb(coalesce(new, old));
  v_acao text;
  v_det jsonb := '{}'::jsonb;
  v_dono text := v_row ->> coalesce(tg_argv[0], 'id');
begin
  if tg_op = 'INSERT' then
    v_acao := case when tg_table_name = 'profiles' then 'cadastro' else 'insercao' end;
  elsif tg_op = 'DELETE' then
    if tg_table_name <> 'profiles' and tg_argv[0] is not null
       and not exists (select 1 from public.profiles where id::text = v_dono) then
      return old;
    end if;
    v_acao := 'remocao';
  else
    v_acao := 'alteracao';
    if tg_table_name = 'alertas' and to_jsonb(new) ->> 'estado' is distinct from to_jsonb(old) ->> 'estado' then
      v_acao := 'mudanca_estado';
      v_det := jsonb_build_object('de', to_jsonb(old) ->> 'estado', 'para', to_jsonb(new) ->> 'estado');
    elsif tg_table_name = 'profiles' and to_jsonb(new) ->> 'role' is distinct from to_jsonb(old) ->> 'role' then
      v_det := jsonb_build_object('role_de', to_jsonb(old) ->> 'role', 'role_para', to_jsonb(new) ->> 'role');
    end if;
  end if;
  insert into public.audit_log (usuario_id, acao, entidade, entidade_id, detalhes)
  values (auth.uid(), v_acao, tg_table_name, v_row ->> 'id', v_det);
  return coalesce(new, old);
end;
$$;

create or replace function public.audit_login() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.last_sign_in_at is distinct from old.last_sign_in_at then
    insert into public.audit_log (usuario_id, acao, entidade, entidade_id)
    values (new.id, 'login', 'auth.users', new.id::text);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_audit_login on auth.users;
create trigger trg_audit_login after update on auth.users
  for each row execute function public.audit_login();

create table if not exists public.consentimentos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('termos_uso', 'uso_ia')),
  versao text not null default '1.0',
  aceito boolean not null,
  registrado_em timestamptz not null default now()
);
create index if not exists consentimentos_usuario_idx on public.consentimentos (usuario_id, tipo, registrado_em desc);
alter table public.consentimentos enable row level security;
drop policy if exists "consentimentos: ver os próprios" on public.consentimentos;
create policy "consentimentos: ver os próprios" on public.consentimentos for select using (usuario_id = auth.uid());
revoke all on public.consentimentos from anon, authenticated;
grant select on public.consentimentos to authenticated;

create or replace function public.consentimento_imutavel() returns trigger
language plpgsql as $$
begin
  raise exception 'O histórico de consentimento não pode ser alterado; registre uma nova revogação'
    using errcode = 'insufficient_privilege';
end;
$$;
drop trigger if exists consentimentos_append_only on public.consentimentos;
create trigger consentimentos_append_only before update on public.consentimentos
  for each row execute function public.consentimento_imutavel();

create or replace function public.registrar_consentimento(p_tipo text, p_aceito boolean, p_versao text default '1.0')
returns timestamptz language plpgsql security definer set search_path = public as $$
declare v_quando timestamptz;
begin
  if auth.uid() is null then raise exception 'Faça login para registrar o consentimento'; end if;
  if p_tipo not in ('termos_uso', 'uso_ia') then raise exception 'Tipo de consentimento inválido'; end if;
  insert into consentimentos (usuario_id, tipo, versao, aceito)
  values (auth.uid(), p_tipo, coalesce(p_versao, '1.0'), p_aceito)
  returning registrado_em into v_quando;

  if p_tipo = 'termos_uso' then update profiles set aceitou_termos = p_aceito where id = auth.uid();
  else update profiles set aceitou_uso_ia = p_aceito where id = auth.uid(); end if;

  perform public.audit_registrar('consentimento', 'consentimentos', p_tipo,
    jsonb_build_object('aceito', p_aceito, 'versao', p_versao));
  return v_quando;
end;
$$;
revoke all on function public.registrar_consentimento(text, boolean, text) from public, anon;
grant execute on function public.registrar_consentimento(text, boolean, text) to authenticated;

alter table public.profiles
  add column if not exists role_confirmed boolean not null default true;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('idoso', 'familiar', 'admin'));

alter table public.profiles drop constraint if exists profiles_metas_validas;
alter table public.profiles add constraint profiles_metas_validas check (
  glucose_min between 20 and 600 and glucose_max between 20 and 600 and glucose_min < glucose_max
  and sys_min between 50 and 300 and sys_max between 50 and 300 and sys_min < sys_max
  and dia_min between 30 and 200 and dia_max between 30 and 200 and dia_min < dia_max
) not valid;
alter table public.profiles drop constraint if exists profiles_texto_valido;
alter table public.profiles add constraint profiles_texto_valido check (
  char_length(coalesce(full_name, '')) <= 120 and char_length(coalesce(phone, '')) <= 30
  and char_length(coalesce(emergency_name, '')) <= 120 and char_length(coalesce(emergency_phone, '')) <= 30
  and char_length(coalesce(emergency_email, '')) <= 254
) not valid;

alter table public.glucose_logs drop constraint if exists glucose_logs_valor_valido;
alter table public.glucose_logs add constraint glucose_logs_valor_valido check (glucose_mgdl between 10 and 1000) not valid;
alter table public.blood_pressure_logs drop constraint if exists blood_pressure_logs_valor_valido;
alter table public.blood_pressure_logs add constraint blood_pressure_logs_valor_valido check (
  systolic between 40 and 300 and diastolic between 20 and 200 and systolic > diastolic
) not valid;

create or replace function public.profiles_proteger() returns trigger
language plpgsql as $$
begin
  if not public.chamada_de_cliente() then return new; end if;

  if tg_op = 'INSERT' then
    if new.id is distinct from auth.uid() then
      raise exception 'Não é permitido criar o perfil de outro usuário';
    end if;
    if new.role <> 'idoso' then
      raise exception 'Não é permitido escolher o perfil de acesso ao criar a conta';
    end if;
    return new;
  end if;

  if new.role is distinct from old.role then
    raise exception 'Você não pode alterar o próprio perfil de acesso';
  end if;
  if new.id is distinct from old.id
     or new.codigo_vinculo is distinct from old.codigo_vinculo
     or new.role_confirmed is distinct from old.role_confirmed then
    raise exception 'Este campo não pode ser alterado diretamente';
  end if;
  if old.id <> auth.uid() and not public.is_admin() then
    if (to_jsonb(new) - array['glucose_min','glucose_max','sys_min','sys_max','dia_min','dia_max','horarios_glicemia','horarios_pressao','updated_at'])
       is distinct from
       (to_jsonb(old) - array['glucose_min','glucose_max','sys_min','sys_max','dia_min','dia_max','horarios_glicemia','horarios_pressao','updated_at']) then
      raise exception 'O familiar só pode alterar metas e horários do paciente';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_profiles_proteger on public.profiles;
create trigger trg_profiles_proteger before insert or update on public.profiles
  for each row execute function public.profiles_proteger();

drop trigger if exists trg_audit_profiles on public.profiles;
create trigger trg_audit_profiles after insert or update or delete on public.profiles
  for each row execute function public.audit_trg('id');

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text := nullif(v_meta ->> 'role', '');
  v_confirmado boolean;
begin
  v_confirmado := coalesce(v_role in ('idoso', 'familiar'), false);
  if not v_confirmado then v_role := 'idoso'; end if;

  insert into public.profiles (id, full_name, role, role_confirmed, codigo_vinculo, birth_date, phone,
                               emergency_name, emergency_phone, emergency_email)
  values (
    new.id,
    left(coalesce(v_meta ->> 'full_name', v_meta ->> 'name'), 120),
    v_role, v_confirmado, public.gen_codigo_vinculo(),
    nullif(v_meta ->> 'birth_date', '')::date,
    left(nullif(v_meta ->> 'phone', ''), 30),
    left(nullif(v_meta ->> 'emergency_name', ''), 120),
    left(nullif(v_meta ->> 'emergency_phone', ''), 30),
    left(nullif(v_meta ->> 'emergency_email', ''), 254)
  )
  on conflict (id) do nothing;

  if (v_meta ->> 'terms_accepted') = 'true' then
    insert into public.consentimentos (usuario_id, tipo, aceito) values (new.id, 'termos_uso', true);
    update public.profiles set aceitou_termos = true where id = new.id;
  end if;
  return new;
end;
$$;

create or replace function public.definir_perfil(p_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_role not in ('idoso', 'familiar') then raise exception 'Perfil inválido'; end if;
  update profiles set role = p_role, role_confirmed = true
   where id = auth.uid() and role_confirmed = false;
  if not found then raise exception 'O perfil de acesso já foi definido e não pode ser alterado'; end if;
end;
$$;
revoke all on function public.definir_perfil(text) from public, anon;
grant execute on function public.definir_perfil(text) to authenticated;

drop policy if exists "profiles: admin lê todos" on public.profiles;
create policy "profiles: admin lê todos" on public.profiles for select using (public.is_admin());

create or replace function public.admin_listar_usuarios(p_limite int default 50, p_deslocamento int default 0)
returns table (id uuid, nome text, email text, role text, criado_em timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Acesso restrito a administradores' using errcode = 'insufficient_privilege'; end if;
  return query
    select p.id, p.full_name, u.email::text, p.role, u.created_at
      from profiles p join auth.users u on u.id = p.id
     order by u.created_at desc
     limit least(greatest(p_limite, 1), 200) offset greatest(p_deslocamento, 0);
end;
$$;
revoke all on function public.admin_listar_usuarios(int, int) from public, anon;
grant execute on function public.admin_listar_usuarios(int, int) to authenticated;

create or replace function public.admin_definir_role(p_usuario uuid, p_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Acesso restrito a administradores' using errcode = 'insufficient_privilege'; end if;
  if p_role not in ('idoso', 'familiar', 'admin') then raise exception 'Perfil inválido'; end if;
  if p_usuario = auth.uid() then raise exception 'O administrador não pode alterar o próprio perfil'; end if;
  update profiles set role = p_role, role_confirmed = true where id = p_usuario;
  if not found then raise exception 'Usuário não encontrado'; end if;
end;
$$;
revoke all on function public.admin_definir_role(uuid, text) from public, anon;
grant execute on function public.admin_definir_role(uuid, text) to authenticated;

drop policy if exists "profiles: familiar edita metas do paciente" on public.profiles;
create policy "profiles: familiar edita metas do paciente" on public.profiles
  for update using (public.is_caregiver_of(id)) with check (public.is_caregiver_of(id));

alter table public.alertas
  add column if not exists estado text not null default 'pendente',
  add column if not exists visto_em timestamptz,
  add column if not exists resolvido_em timestamptz,
  add column if not exists resolvido_por uuid;

update public.alertas set estado = 'visto', visto_em = created_at where lido and estado = 'pendente';
alter table public.alertas drop constraint if exists alertas_estado_check;
alter table public.alertas add constraint alertas_estado_check check (estado in ('pendente', 'visto', 'resolvido'));

create or replace function public.alertas_ciclo_de_vida() returns trigger
language plpgsql as $$
begin
  if new.estado = old.estado and new.lido and not old.lido then new.estado := 'visto'; end if;

  if public.chamada_de_cliente() and (new.paciente_id is distinct from old.paciente_id or new.tipo is distinct from old.tipo
     or new.mensagem is distinct from old.mensagem or new.chave is distinct from old.chave
     or new.created_at is distinct from old.created_at) then
    raise exception 'Somente o estado do alerta pode ser alterado';
  end if;

  if new.estado is distinct from old.estado then
    if old.estado = 'resolvido' then
      raise exception 'Este alerta já foi resolvido e não pode ser reaberto';
    elsif old.estado = 'pendente' and new.estado = 'resolvido' then
      raise exception 'Marque o alerta como visto antes de resolvê-lo';
    elsif old.estado = 'visto' and new.estado = 'pendente' then
      raise exception 'Um alerta visto não pode voltar para pendente';
    end if;
    if new.estado = 'visto' then new.visto_em := now(); end if;
    if new.estado = 'resolvido' then new.resolvido_em := now(); new.resolvido_por := auth.uid(); end if;
  end if;
  new.lido := new.estado <> 'pendente';
  return new;
end;
$$;
drop trigger if exists trg_alertas_ciclo on public.alertas;
create trigger trg_alertas_ciclo before update on public.alertas
  for each row execute function public.alertas_ciclo_de_vida();

drop trigger if exists trg_audit_alertas on public.alertas;
create trigger trg_audit_alertas after update on public.alertas
  for each row when (old.estado is distinct from new.estado) execute function public.audit_trg('paciente_id');

drop policy if exists "alertas: familiar marca como lido" on public.alertas;
drop policy if exists "alertas: familiar muda estado" on public.alertas;
create policy "alertas: familiar muda estado" on public.alertas
  for update using (public.is_caregiver_of(paciente_id)) with check (public.is_caregiver_of(paciente_id));

alter table public.glucose_logs add column if not exists created_at timestamptz not null default now();
alter table public.blood_pressure_logs add column if not exists created_at timestamptz not null default now();

create or replace function public.log_horario_servidor() returns trigger
language plpgsql as $$
begin
  new.created_at := now();
  new.measured_at := coalesce(new.measured_at, now());
  if new.measured_at > now() + interval '5 minutes' then
    raise exception 'A data da medição não pode estar no futuro';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_glucose_horario on public.glucose_logs;
create trigger trg_glucose_horario before insert on public.glucose_logs
  for each row execute function public.log_horario_servidor();
drop trigger if exists trg_pressao_horario on public.blood_pressure_logs;
create trigger trg_pressao_horario before insert on public.blood_pressure_logs
  for each row execute function public.log_horario_servidor();

create index if not exists glucose_logs_user_medido_idx on public.glucose_logs (user_id, measured_at desc);
create index if not exists blood_pressure_logs_user_medido_idx on public.blood_pressure_logs (user_id, measured_at desc);
create index if not exists care_links_idoso_idx on public.care_links (idoso_id);
create index if not exists medicamentos_usuario_idx on public.medicamentos (usuario);
create index if not exists lembretes_medicamento_idx on public.lembretes (medicamento_id);
create index if not exists alertas_abertos_idx on public.alertas (paciente_id, created_at desc) where estado <> 'resolvido';
create index if not exists alertas_push_pendente_idx on public.alertas (created_at) where not enviado_push;

do $$
declare t text;
begin
  foreach t in array array['glucose_logs', 'blood_pressure_logs'] loop
    execute format('drop trigger if exists trg_audit_%1$s on public.%1$s', t);
    execute format('create trigger trg_audit_%1$s after insert or delete on public.%1$s
                    for each row execute function public.audit_trg(%2$L)', t, 'user_id');
  end loop;
  execute 'drop trigger if exists trg_audit_medicamentos on public.medicamentos';
  execute 'create trigger trg_audit_medicamentos after insert or update or delete on public.medicamentos
           for each row execute function public.audit_trg(''usuario'')';
  execute 'drop trigger if exists trg_audit_care_links on public.care_links';
  execute 'create trigger trg_audit_care_links after insert or delete on public.care_links
           for each row execute function public.audit_trg(''idoso_id'')';
end $$;

create or replace function public.pode_gerir_paciente(p_idoso uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() = p_idoso or public.is_caregiver_of(p_idoso);
$$;

create or replace function public.criar_medicamento(p_usuario uuid, p_nome text, p_dosagem text, p_horarios time[])
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; h time;
begin
  if not public.pode_gerir_paciente(p_usuario) then
    raise exception 'Você não tem permissão para gerenciar os remédios deste paciente' using errcode = 'insufficient_privilege';
  end if;
  if char_length(trim(coalesce(p_nome, ''))) not between 1 and 120 then raise exception 'Nome do remédio inválido'; end if;
  insert into medicamentos (nome, dosagem, usuario)
  values (trim(p_nome), nullif(left(trim(coalesce(p_dosagem, '')), 120), ''), p_usuario) returning id into v_id;
  foreach h in array coalesce(p_horarios, '{}') loop
    insert into lembretes (medicamento_id, horario) values (v_id, h);
  end loop;
  return v_id;
end;
$$;
revoke all on function public.criar_medicamento(uuid, text, text, time[]) from public, anon;
grant execute on function public.criar_medicamento(uuid, text, text, time[]) to authenticated;

create or replace function public.excluir_medicamento(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_dono uuid;
begin
  select usuario into v_dono from medicamentos where id = p_id;
  if v_dono is null or not public.pode_gerir_paciente(v_dono) then
    raise exception 'Remédio não encontrado ou sem permissão' using errcode = 'insufficient_privilege';
  end if;
  delete from lembretes where medicamento_id = p_id;
  delete from medicamentos where id = p_id;
end;
$$;
revoke all on function public.excluir_medicamento(uuid) from public, anon;
grant execute on function public.excluir_medicamento(uuid) to authenticated;

create or replace function public.alertas_marcar_vistos(p_paciente uuid) returns int
language plpgsql security invoker as $$
declare n int;
begin
  update public.alertas set estado = 'visto' where paciente_id = p_paciente and estado = 'pendente';
  get diagnostics n = row_count;
  return n;
end;
$$;
grant execute on function public.alertas_marcar_vistos(uuid) to authenticated;

create or replace function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Faça login para excluir a conta'; end if;
  perform public.audit_registrar('conta_excluida', 'auth.users', v_uid::text);
  delete from auth.users where id = v_uid;
end;
$$;
revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;

revoke all on public.profiles, public.care_links, public.glucose_logs, public.blood_pressure_logs,
              public.alertas, public.medicamentos, public.lembretes from anon;
revoke insert, delete, truncate on public.alertas from authenticated;
revoke insert, delete, truncate on public.profiles from authenticated;
revoke insert, update, truncate on public.care_links from authenticated;
revoke update, truncate on public.glucose_logs, public.blood_pressure_logs from authenticated;
