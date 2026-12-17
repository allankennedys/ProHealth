-- O sistema tem dois perfis: idoso e familiar. Sai o papel de administrador e tudo o que dependia dele.
-- Se ainda existir alguma conta 'admin', a restrição abaixo falha e nada é alterado: defina o perfil dela antes.
begin;
drop policy if exists "audit_log: admin lê" on public.audit_log;
drop policy if exists "profiles: admin lê todos" on public.profiles;
drop function if exists public.admin_listar_usuarios(int, int);
drop function if exists public.admin_definir_role(uuid, text);

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('idoso', 'familiar'));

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
  if old.id <> auth.uid() then
    if (to_jsonb(new) - array['glucose_min','glucose_max','sys_min','sys_max','dia_min','dia_max','horarios_glicemia','horarios_pressao','updated_at'])
       is distinct from
       (to_jsonb(old) - array['glucose_min','glucose_max','sys_min','sys_max','dia_min','dia_max','horarios_glicemia','horarios_pressao','updated_at']) then
      raise exception 'O familiar só pode alterar metas e horários do paciente';
    end if;
  end if;
  return new;
end;
$$;

drop function if exists public.is_admin();
commit;
