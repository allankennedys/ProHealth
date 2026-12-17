\set ON_ERROR_STOP on
begin;
create schema t;
create table t.res (n serial, ok boolean, nome text, detalhe text);
grant usage on schema t to public;
grant all on t.res to public;
grant usage on sequence t.res_n_seq to public;

create function t.login(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;
create function t.logout() returns void language plpgsql as $$
begin reset role; perform set_config('request.jwt.claims', '', true); end $$;

create function t.ok(p_sql text, p_nome text) returns void language plpgsql as $$
begin
  begin execute p_sql; insert into t.res(ok, nome) values (true, p_nome);
  exception when others then insert into t.res(ok, nome, detalhe) values (false, p_nome, 'falhou: ' || sqlerrm); end;
end $$;
create function t.nega(p_sql text, p_msg text, p_nome text) returns void language plpgsql as $$
begin
  begin execute p_sql; insert into t.res(ok, nome, detalhe) values (false, p_nome, 'deveria ter sido negado');
  exception when others then
    if sqlerrm like '%' || p_msg || '%' then insert into t.res(ok, nome) values (true, p_nome);
    else insert into t.res(ok, nome, detalhe) values (false, p_nome, 'erro inesperado: ' || sqlerrm); end if;
  end;
end $$;
create function t.linhas(p_sql text, p_n int, p_nome text) returns void language plpgsql as $$
declare c int;
begin
  begin
    if lower(ltrim(p_sql)) like 'select%' then execute 'select count(*) from (' || p_sql || ') q' into c;
    else execute p_sql; get diagnostics c = row_count; end if;
    insert into t.res(ok, nome, detalhe) values (c = p_n, p_nome, case when c = p_n then null else format('esperado %s, obtido %s', p_n, c) end);
  exception when others then insert into t.res(ok, nome, detalhe) values (false, p_nome, 'erro: ' || sqlerrm); end;
end $$;

insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000001', 'a@t', '{"full_name":"Idoso A","role":"idoso","terms_accepted":"true"}'),
 ('00000000-0000-0000-0000-000000000002', 'b@t', '{"full_name":"Idoso B","role":"idoso"}'),
 ('00000000-0000-0000-0000-000000000003', 'f@t', '{"full_name":"Familiar F","role":"familiar"}'),
 ('00000000-0000-0000-0000-000000000004', 'g@t', '{"full_name":"Familiar G","role":"familiar"}'),
 ('00000000-0000-0000-0000-000000000005', 'adm@t', '{"full_name":"Admin","role":"admin"}'),
 ('00000000-0000-0000-0000-000000000006', 'goo@t', '{"name":"Via Google"}');
insert into public.care_links (familiar_id, idoso_id) values ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001');
insert into public.glucose_logs (user_id, glucose_mgdl) values ('00000000-0000-0000-0000-000000000001', 100), ('00000000-0000-0000-0000-000000000002', 100);
insert into public.glucose_logs (user_id, glucose_mgdl) values ('00000000-0000-0000-0000-000000000001', 300);
insert into public.medicamentos (usuario, nome) values ('00000000-0000-0000-0000-000000000001', 'Losartana');

select t.ok($$select 1 from public.profiles where id = '00000000-0000-0000-0000-000000000006' and role = 'idoso' and not role_confirmed$$, 'setup');
select t.linhas($$select 1 from public.profiles where id = '00000000-0000-0000-0000-000000000006' and role = 'idoso' and role_confirmed = false$$, 1, 'trigger: login Google entra como idoso não confirmado');
select t.linhas($$select 1 from public.profiles where id = '00000000-0000-0000-0000-000000000001' and aceitou_termos$$, 1, 'cadastro: aceite dos termos gravado no perfil');
select t.linhas($$select 1 from public.consentimentos where usuario_id = '00000000-0000-0000-0000-000000000001' and tipo = 'termos_uso' and aceito and registrado_em is not null$$, 1, 'cadastro: consentimento com hora do servidor');
select t.linhas($$select 1 from public.alertas where paciente_id = '00000000-0000-0000-0000-000000000001' and estado = 'pendente'$$, 1, 'trigger: medição alta gera alerta pendente');

select t.login('00000000-0000-0000-0000-000000000001');
select t.linhas($$select 1 from public.profiles$$, 2, 'profiles: idoso A vê o próprio perfil e o do familiar vinculado (nenhum outro)');
select t.linhas($$select 1 from public.profiles where id in ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000005')$$, 0, 'profiles: idoso A NÃO vê idoso B, familiar sem vínculo nem admin');
select t.ok($$update public.profiles set full_name = 'Novo Nome' where id = auth.uid()$$, 'profiles: idoso edita o próprio nome');
select t.nega($$update public.profiles set role = 'admin' where id = auth.uid()$$, 'não pode alterar o próprio perfil', 'profiles: idoso NÃO vira admin');
select t.nega($$update public.profiles set role = 'familiar' where id = auth.uid()$$, 'não pode alterar o próprio perfil', 'profiles: idoso NÃO vira familiar');
select t.nega($$update public.profiles set codigo_vinculo = 'AAAAAA' where id = auth.uid()$$, 'não pode ser alterado', 'profiles: idoso NÃO troca o código de vínculo');
select t.nega($$update public.profiles set glucose_min = 200, glucose_max = 100 where id = auth.uid()$$, 'profiles_metas_validas', 'validação: meta mínima > máxima é recusada');
select t.nega($$insert into public.profiles (id, role) values (gen_random_uuid(), 'admin')$$, 'permission denied', 'profiles: cliente NÃO insere perfil direto');
select t.linhas($$update public.profiles set full_name = 'x' where id = '00000000-0000-0000-0000-000000000002'$$, 0, 'profiles: idoso NÃO edita o perfil de outro idoso');
select t.nega($$select public.definir_perfil('familiar')$$, 'já foi definido', 'perfil: quem já definiu NÃO redefine');
select t.nega($$select public.definir_perfil('admin')$$, 'Perfil inválido', 'perfil: admin não é escolhível');

select t.ok($$insert into public.glucose_logs (user_id, glucose_mgdl) values (auth.uid(), 110)$$, 'glucose_logs: idoso registra a própria');
select t.nega($$insert into public.glucose_logs (user_id, glucose_mgdl) values ('00000000-0000-0000-0000-000000000002', 110)$$, 'row-level security', 'glucose_logs: idoso NÃO registra para outro');
select t.nega($$insert into public.glucose_logs (user_id, glucose_mgdl) values (auth.uid(), 5)$$, 'glucose_logs_valor_valido', 'validação: glicemia absurda recusada');
select t.nega($$insert into public.blood_pressure_logs (user_id, systolic, diastolic) values (auth.uid(), 80, 120)$$, 'blood_pressure_logs_valor_valido', 'validação: sistólica < diastólica recusada');
select t.nega($$insert into public.glucose_logs (user_id, glucose_mgdl, measured_at) values (auth.uid(), 100, now() + interval '2 days')$$, 'no futuro', 'servidor: data de medição futura recusada');
select t.nega($$update public.glucose_logs set glucose_mgdl = 90 where user_id = auth.uid()$$, 'permission denied', 'glucose_logs: medição não é editável');
select t.linhas($$select 1 from public.glucose_logs$$, 3, 'glucose_logs: idoso A vê só as suas');
select t.linhas($$select 1 from public.glucose_logs where created_at is not null and created_at > now() - interval '1 minute'$$, 3, 'servidor: created_at preenchido pelo servidor');
select t.linhas($$delete from public.glucose_logs where user_id = '00000000-0000-0000-0000-000000000002'$$, 0, 'glucose_logs: idoso NÃO apaga dados de outro');

select t.linhas($$select 1 from public.alertas$$, 1, 'alertas: paciente lê os seus');
select t.linhas($$update public.alertas set estado = 'visto'$$, 0, 'alertas: paciente NÃO muda estado (só quem cuida)');
select t.nega($$insert into public.alertas (paciente_id, tipo, mensagem) values (auth.uid(), 'x', 'forjado')$$, 'permission denied', 'alertas: cliente NÃO cria alerta');
select t.nega($$delete from public.alertas$$, 'permission denied', 'alertas: cliente NÃO apaga alerta');
select t.logout();

select t.login('00000000-0000-0000-0000-000000000004');
select t.linhas($$select 1 from public.alertas$$, 0, 'alertas: familiar sem vínculo não vê nada');
select t.linhas($$select 1 from public.glucose_logs$$, 0, 'glucose_logs: familiar sem vínculo não vê nada');
select t.linhas($$select 1 from public.profiles where id = '00000000-0000-0000-0000-000000000001'$$, 0, 'profiles: familiar sem vínculo não vê o idoso');
select t.linhas($$update public.alertas set estado = 'visto'$$, 0, 'alertas: familiar sem vínculo NÃO altera');
select t.nega($$select public.criar_medicamento('00000000-0000-0000-0000-000000000001', 'X', null, '{08:00}')$$, 'não tem permissão', 'medicamentos: familiar sem vínculo NÃO cria remédio');
select t.logout();

select t.login('00000000-0000-0000-0000-000000000003');
select t.linhas($$select 1 from public.glucose_logs$$, 3, 'glucose_logs: familiar vinculado lê');
select t.nega($$insert into public.glucose_logs (user_id, glucose_mgdl) values ('00000000-0000-0000-0000-000000000001', 100)$$, 'row-level security', 'glucose_logs: familiar NÃO escreve medição do idoso');
select t.nega($$update public.alertas set estado = 'resolvido'$$, 'Marque o alerta como visto', 'ciclo: pendente -> resolvido é negado, com mensagem clara');
select t.ok($$update public.alertas set estado = 'visto'$$, 'ciclo: pendente -> visto permitido');
select t.linhas($$select 1 from public.alertas where estado = 'visto' and lido and visto_em is not null$$, 1, 'ciclo: visto grava hora do servidor e sincroniza "lido"');
select t.nega($$update public.alertas set estado = 'pendente'$$, 'não pode voltar para pendente', 'ciclo: visto -> pendente negado');
select t.ok($$update public.alertas set estado = 'resolvido'$$, 'ciclo: visto -> resolvido permitido');
select t.linhas($$select 1 from public.alertas where estado = 'resolvido' and resolvido_em is not null and resolvido_por = auth.uid()$$, 1, 'ciclo: resolvido grava quem e quando');
select t.nega($$update public.alertas set estado = 'pendente'$$, 'não pode ser reaberto', 'ciclo: resolvido -> pendente negado (sem reabrir)');
select t.nega($$update public.alertas set estado = 'visto'$$, 'não pode ser reaberto', 'ciclo: resolvido -> visto negado (sem reabrir)');
select t.nega($$update public.alertas set mensagem = 'adulterada'$$, 'Somente o estado', 'alertas: familiar NÃO edita o texto');
select t.ok($$update public.profiles set glucose_max = 160 where id = '00000000-0000-0000-0000-000000000001'$$, 'profiles: familiar edita metas do paciente');
select t.nega($$update public.profiles set full_name = 'Hackeado' where id = '00000000-0000-0000-0000-000000000001'$$, 'só pode alterar metas', 'profiles: familiar NÃO edita dados pessoais do paciente');
select t.nega($$update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-000000000001'$$, 'não pode alterar o próprio perfil', 'profiles: familiar NÃO muda role do paciente');
select t.ok($$select public.criar_medicamento('00000000-0000-0000-0000-000000000001', 'Metformina', '500mg', '{08:00,20:00}')$$, 'medicamentos: familiar vinculado cria (RPC atômica)');
select t.linhas($$select 1 from public.lembretes l join public.medicamentos m on m.id = l.medicamento_id where m.nome = 'Metformina'$$, 2, 'medicamentos: remédio + 2 lembretes criados juntos');
select t.nega($$select public.criar_medicamento('00000000-0000-0000-0000-000000000001', '', null, '{08:00}')$$, 'Nome do remédio inválido', 'validação: nome vazio recusado');
select t.linhas($$select 1 from public.medicamentos where nome = ''$$, 0, 'transação: nada fica gravado quando a RPC falha');
select t.ok($$select public.excluir_medicamento((select id from public.medicamentos where nome = 'Metformina'))$$, 'medicamentos: exclusão atômica');
select t.linhas($$select 1 from public.lembretes l join public.medicamentos m on m.id = l.medicamento_id where m.nome = 'Metformina'$$, 0, 'medicamentos: lembretes saem junto');
select t.nega($$insert into public.care_links (familiar_id, idoso_id) values (auth.uid(), '00000000-0000-0000-0000-000000000002')$$, 'permission denied', 'care_links: NÃO vincula direto (só pelo código)');
select t.linhas($$select 1 from public.audit_log where usuario_id is distinct from auth.uid()$$, 0, 'audit_log: familiar só vê a própria trilha');
select t.logout();

select t.login('00000000-0000-0000-0000-000000000006');
select t.ok($$select public.definir_perfil('familiar')$$, 'perfil: Google define o perfil na 1ª vez');
select t.linhas($$select 1 from public.profiles where id = auth.uid() and role = 'familiar' and role_confirmed$$, 1, 'perfil: definido e confirmado');
select t.nega($$select public.definir_perfil('idoso')$$, 'já foi definido', 'perfil: 2ª troca negada');
select t.logout();


-- papel de administrador removido
select t.nega($$update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-000000000005'$$, 'profiles_role_check', 'perfil: papel admin não existe mais (nem para superusuário)');
select t.linhas($$select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname in ('is_admin', 'admin_listar_usuarios', 'admin_definir_role')$$, 0, 'perfil: funções de administrador removidas');

-- Web Push
select t.login('00000000-0000-0000-0000-000000000003');
select t.ok($$select public.salvar_inscricao_push('https://push.exemplo/1', 'chave', 'segredo', 'Chrome')$$, 'push: familiar ativa no navegador');
select t.ok($$select public.salvar_inscricao_push('https://push.exemplo/1', 'chave2', 'segredo', 'Chrome')$$, 'push: ativar de novo não duplica');
select t.linhas($$select 1 from public.push_subscriptions where p256dh = 'chave2'$$, 1, 'push: familiar vê a própria inscrição');
select t.nega($$select public.salvar_inscricao_push('http://inseguro', 'c', 's')$$, 'push_subscriptions_endpoint_check', 'push: endpoint sem https recusado');
select t.nega($$insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values (auth.uid(), 'https://x', 'c', 's')$$, 'permission denied', 'push: NÃO grava direto na tabela');
select t.logout();
select t.login('00000000-0000-0000-0000-000000000004');
select t.linhas($$select 1 from public.push_subscriptions$$, 0, 'push: outro usuário NÃO vê a inscrição');
select t.linhas($$delete from public.push_subscriptions$$, 0, 'push: outro usuário NÃO remove a inscrição');
select t.ok($$select public.salvar_inscricao_push('https://push.exemplo/1', 'chave3', 'segredo', 'Chrome')$$, 'push: outra conta no mesmo navegador assume a inscrição');
select t.linhas($$select 1 from public.push_subscriptions$$, 1, 'push: inscrição agora é da conta nova');
select t.logout();
select t.login('00000000-0000-0000-0000-000000000003');
select t.linhas($$select 1 from public.push_subscriptions$$, 0, 'push: conta anterior deixa de receber naquele navegador');
select t.logout();
select t.login('00000000-0000-0000-0000-000000000004');
select t.linhas($$delete from public.push_subscriptions where endpoint = 'https://push.exemplo/1'$$, 1, 'push: dono desativa neste aparelho');
select t.logout();

select t.linhas($$select 1 from public.audit_log where acao = 'mudanca_estado' and detalhes ->> 'para' = 'resolvido'$$, 1, 'auditoria: mudança de estado do alerta registrada');
select t.linhas($$select 1 from public.audit_log where acao = 'cadastro'$$, 6, 'auditoria: cadastros registrados');
update auth.users set last_sign_in_at = now() where id = '00000000-0000-0000-0000-000000000001';
select t.linhas($$select 1 from public.audit_log where acao = 'login'$$, 1, 'auditoria: login registrado pelo servidor');
select t.nega($$update public.audit_log set acao = 'x'$$, 'não pode ser alterado nem apagado', 'auditoria: UPDATE bloqueado (mesmo superusuário)');
select t.nega($$delete from public.audit_log$$, 'não pode ser alterado nem apagado', 'auditoria: DELETE bloqueado (mesmo superusuário)');
select t.nega($$truncate public.audit_log$$, 'não pode ser alterado nem apagado', 'auditoria: TRUNCATE bloqueado');
select t.login('00000000-0000-0000-0000-000000000001');
select t.nega($$delete from public.audit_log$$, 'permission denied', 'auditoria: usuário NÃO apaga');
select t.nega($$insert into public.audit_log (acao, entidade) values ('forjado', 'x')$$, 'permission denied', 'auditoria: usuário NÃO insere');
select t.nega($$select public.audit_registrar('a','b','c')$$, 'permission denied', 'auditoria: função de escrita não é exposta');

select t.ok($$select public.registrar_consentimento('diagnostico', false, '1.0')$$, 'consentimento: revogação do diagnóstico registrada');
select t.ok($$select public.registrar_consentimento('termos_uso', false, '1.0')$$, 'consentimento: revogação dos termos registrada');
select t.linhas($$select 1 from public.profiles where id = auth.uid() and not aceitou_termos$$, 1, 'consentimento: perfil reflete a revogação dos termos');
select t.ok($$select public.registrar_consentimento('termos_uso', true, '1.0')$$, 'consentimento: termos aceitos de novo');
select t.ok($$select public.registrar_consentimento('diagnostico', true, '1.0')$$, 'consentimento: novo aceite registrado');
select t.linhas($$select 1 from public.consentimentos where tipo = 'diagnostico'$$, 2, 'consentimento: histórico preservado (aceite + revogação)');
select t.nega($$insert into public.consentimentos (usuario_id, tipo, aceito) values (auth.uid(), 'diagnostico', true)$$, 'permission denied', 'consentimento: NÃO grava direto (hora do servidor)');
select t.nega($$update public.consentimentos set aceito = true$$, 'permission denied', 'consentimento: histórico não editável');
select t.nega($$select public.registrar_consentimento('uso_ia', true)$$, 'inválido', 'consentimento: tipo removido recusado');
select t.nega($$select public.registrar_consentimento('outro', true)$$, 'inválido', 'consentimento: tipo inválido recusado');
select t.logout();
select t.linhas($$select 1 from public.consentimentos where registrado_em > now() - interval '1 minute'$$, 5, 'consentimento: hora do servidor');
select t.nega($$update public.consentimentos set aceito = true$$, 'não pode ser alterado', 'consentimento: UPDATE bloqueado até para superusuário');

select t.login('00000000-0000-0000-0000-000000000002');
select t.ok($$select public.registrar_evento('tela_aberta')$$, 'eventos: chamada sem consentimento não falha');
select t.linhas($$select 1 from public.eventos_uso$$, 0, 'eventos: nada gravado sem consentimento');
select t.ok($$select public.registrar_consentimento('diagnostico', true)$$, 'eventos: usuário B consente');
select t.ok($$select public.registrar_evento('tela_aberta')$$, 'eventos: registra com consentimento');
select t.linhas($$select 1 from public.eventos_uso$$, 1, 'eventos: gravado com consentimento');
select t.nega($$insert into public.eventos_uso (usuario_id, nome) values (auth.uid(), 'x')$$, 'permission denied', 'eventos: cliente NÃO insere direto');
select t.ok($$select public.registrar_consentimento('diagnostico', false)$$, 'eventos: usuário B revoga');
select t.ok($$select public.registrar_evento('tela_aberta')$$, 'eventos: chamada após revogação não falha');
select t.linhas($$select 1 from public.eventos_uso$$, 1, 'eventos: nada novo gravado após revogação');
select t.logout();

set local role anon;
select t.nega($$select 1 from public.profiles$$, 'permission denied', 'anon: sem acesso a profiles');
select t.nega($$select 1 from public.glucose_logs$$, 'permission denied', 'anon: sem acesso às medições');
select t.nega($$select 1 from public.alertas$$, 'permission denied', 'anon: sem acesso a alertas');
select t.nega($$select public.excluir_minha_conta()$$, 'permission denied', 'anon: NÃO exclui conta');
reset role;

insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values ('00000000-0000-0000-0000-000000000001', 'https://push.exemplo/a', 'k', 'a');
select t.login('00000000-0000-0000-0000-000000000001');
select t.ok($$select public.excluir_minha_conta()$$, 'conta: idoso A exclui a própria conta');
select t.logout();
select t.linhas($$select 1 from auth.users where id = '00000000-0000-0000-0000-000000000001'$$, 0, 'conta: usuário removido');
select t.linhas($$select 1 from public.profiles where id = '00000000-0000-0000-0000-000000000001'$$, 0, 'conta: perfil removido');
select t.linhas($$select 1 from public.glucose_logs where user_id = '00000000-0000-0000-0000-000000000001'$$, 0, 'conta: glicemias removidas');
select t.linhas($$select 1 from public.alertas where paciente_id = '00000000-0000-0000-0000-000000000001'$$, 0, 'conta: alertas removidos');
select t.linhas($$select 1 from public.medicamentos where usuario = '00000000-0000-0000-0000-000000000001'$$, 0, 'conta: medicamentos removidos');
select t.linhas($$select 1 from public.care_links where idoso_id = '00000000-0000-0000-0000-000000000001'$$, 0, 'conta: vínculos removidos');
select t.linhas($$select 1 from public.consentimentos where usuario_id = '00000000-0000-0000-0000-000000000001'$$, 0, 'conta: consentimentos removidos');
select t.linhas($$select 1 from public.push_subscriptions where user_id = '00000000-0000-0000-0000-000000000001'$$, 0, 'conta: inscrições push removidas');
select t.linhas($$select 1 from public.audit_log where acao = 'conta_excluida' and usuario_id = '00000000-0000-0000-0000-000000000001'$$, 1, 'conta: exclusão registrada na auditoria');
select t.linhas($$select 1 from public.glucose_logs where user_id = '00000000-0000-0000-0000-000000000002'$$, 1, 'conta: dados de outros usuários intactos');

select case when ok then 'PASS' else 'FAIL' end as resultado, nome, coalesce(detalhe, '') as detalhe from t.res order by n;
select count(*) filter (where ok) as passaram, count(*) filter (where not ok) as falharam from t.res;
do $$ begin
  if exists (select 1 from t.res where not ok) then raise exception 'Há testes de política falhando'; end if;
end $$;
rollback;
