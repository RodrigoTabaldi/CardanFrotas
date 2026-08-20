-- ============================================================================
-- Row Level Security — isolamento entre transportadoras
--
-- A regra é uma só: a linha pertence à empresa do usuário autenticado.
-- Fica no banco, e não na aplicação, porque com o Supabase o cliente fala
-- direto com o Postgres pela anon key — sem RLS, qualquer navegador com a
-- chave pública leria a frota inteira de todo mundo.
--
-- `empresa_do_usuario()` é STABLE e SECURITY DEFINER: roda uma vez por query
-- em vez de uma vez por linha, e enxerga `usuario` mesmo com RLS ligada nela
-- (senão a política que consulta a tabela dependeria de si mesma).
-- ============================================================================

create or replace function empresa_do_usuario()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select empresa_id from usuario where id = auth.uid() and ativo
$$;

create or replace function perfil_do_usuario()
returns tipo_usuario
language sql
stable
security definer
set search_path = public
as $$
  select tipo from usuario where id = auth.uid() and ativo
$$;

/** Perfis com permissão de escrita operacional. */
create or replace function pode_escrever_frota()
returns boolean language sql stable as $$
  select perfil_do_usuario() in ('ADMIN','GERENTE_FROTA')
$$;

create or replace function pode_escrever_financeiro()
returns boolean language sql stable as $$
  select perfil_do_usuario() in ('ADMIN','GERENTE_FINANCEIRO')
$$;

-- ---------------------------------------------------------------------------
-- Ligar RLS em tudo. Sem exceção: tabela sem RLS num projeto Supabase é
-- tabela pública.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'empresa','usuario','veiculo','motorista','infracao','cliente','rota',
    'prova_entrega','ocorrencia','posicao_gps','despesa','abastecimento',
    'manutencao','manutencao_item','alerta'
  ]
  loop
    execute format('alter table %I enable row level security;', t);
    execute format('alter table %I force row level security;', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Empresa e usuário
-- ---------------------------------------------------------------------------
drop policy if exists empresa_leitura on empresa;
create policy empresa_leitura on empresa
  for select using (id = empresa_do_usuario());

drop policy if exists usuario_leitura on usuario;
create policy usuario_leitura on usuario
  for select using (empresa_id = empresa_do_usuario());

-- Só ADMIN mexe em usuário, e nunca fora da própria empresa
drop policy if exists usuario_escrita on usuario;
create policy usuario_escrita on usuario
  for all
  using (empresa_id = empresa_do_usuario() and perfil_do_usuario() = 'ADMIN')
  with check (empresa_id = empresa_do_usuario() and perfil_do_usuario() = 'ADMIN');

-- ---------------------------------------------------------------------------
-- Leitura: todo perfil autenticado lê o que é da sua empresa.
-- O MOTORISTA é o caso restrito e ganha política própria mais abaixo.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'veiculo','motorista','infracao','cliente','prova_entrega','ocorrencia',
    'posicao_gps','despesa','abastecimento','manutencao','manutencao_item','alerta'
  ]
  loop
    execute format('drop policy if exists %I_leitura on %I;', t, t);
    execute format(
      'create policy %I_leitura on %I for select using (empresa_id = empresa_do_usuario());',
      t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Rota: o motorista só enxerga as próprias viagens; os demais perfis veem tudo
-- da empresa. Sem isso, um motorista com o app aberto leria o frete de toda a
-- concorrência interna.
-- ---------------------------------------------------------------------------
drop policy if exists rota_leitura on rota;
create policy rota_leitura on rota
  for select using (
    empresa_id = empresa_do_usuario()
    and (
      perfil_do_usuario() <> 'MOTORISTA'
      or motorista_id in (select id from motorista where usuario_id = auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Escrita por domínio
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['veiculo','motorista','infracao','manutencao','manutencao_item']
  loop
    execute format('drop policy if exists %I_escrita on %I;', t, t);
    execute format(
      'create policy %I_escrita on %I for all
         using (empresa_id = empresa_do_usuario() and pode_escrever_frota())
         with check (empresa_id = empresa_do_usuario() and pode_escrever_frota());',
      t, t);
  end loop;

  foreach t in array array['despesa','abastecimento']
  loop
    execute format('drop policy if exists %I_escrita on %I;', t, t);
    execute format(
      'create policy %I_escrita on %I for all
         using (empresa_id = empresa_do_usuario() and pode_escrever_financeiro())
         with check (empresa_id = empresa_do_usuario() and pode_escrever_financeiro());',
      t, t);
  end loop;
end $$;

-- Rota e cliente: frota e admin escrevem
drop policy if exists rota_escrita on rota;
create policy rota_escrita on rota
  for all
  using (empresa_id = empresa_do_usuario() and pode_escrever_frota())
  with check (empresa_id = empresa_do_usuario() and pode_escrever_frota());

drop policy if exists cliente_escrita on cliente;
create policy cliente_escrita on cliente
  for all
  using (empresa_id = empresa_do_usuario() and pode_escrever_frota())
  with check (empresa_id = empresa_do_usuario() and pode_escrever_frota());

-- Motorista comprova a própria entrega e abre ocorrência na própria rota:
-- é o único caso em que ele escreve.
drop policy if exists prova_entrega_escrita on prova_entrega;
create policy prova_entrega_escrita on prova_entrega
  for insert
  with check (
    empresa_id = empresa_do_usuario()
    and (
      pode_escrever_frota()
      or rota_id in (
        select r.id from rota r
        join motorista m on m.id = r.motorista_id
        where m.usuario_id = auth.uid()
      )
    )
  );

drop policy if exists ocorrencia_escrita on ocorrencia;
create policy ocorrencia_escrita on ocorrencia
  for insert
  with check (
    empresa_id = empresa_do_usuario()
    and (
      pode_escrever_frota()
      or rota_id in (
        select r.id from rota r
        join motorista m on m.id = r.motorista_id
        where m.usuario_id = auth.uid()
      )
    )
  );

-- Posição GPS entra pelo rastreador (service_role) e por ninguém mais.
-- Não há política de insert para `authenticated` de propósito.
drop policy if exists alerta_marcar_lido on alerta;
create policy alerta_marcar_lido on alerta
  for update
  using (empresa_id = empresa_do_usuario())
  with check (empresa_id = empresa_do_usuario());

-- ---------------------------------------------------------------------------
-- Tabelas do módulo de CPK (migration 0001_cpk do pacote server/)
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['cpk_parametros_veiculo','cpk_jogo_pneu','cpk_snapshot_mensal']
  loop
    if to_regclass(t) is not null then
      execute format('alter table %I enable row level security;', t);
      execute format('drop policy if exists %I_tenant on %I;', t, t);
      -- Aqui a coluna chama tenant_id; no esquema Supabase o tenant é empresa_id
      execute format(
        'create policy %I_tenant on %I for all
           using (tenant_id = empresa_do_usuario())
           with check (tenant_id = empresa_do_usuario());',
        t, t);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- GRANTs
--
-- RLS decide QUAIS linhas; o GRANT decide SE a tabela é acessível. Sem os dois,
-- ou ninguém lê nada, ou a política nunca chega a ser avaliada.
--
-- O Supabase costuma conceder isso por default privileges no schema public,
-- mas deixamos explícito: privilégio herdado de configuração de projeto é o
-- tipo de coisa que some numa restauração de backup.
--
-- `anon` (usuário deslogado) não recebe nada. A aplicação exige login.
-- ---------------------------------------------------------------------------
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- O rastreador e os jobs entram por service_role, que ignora RLS por desenho
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Tabelas criadas depois desta migration já nascem com o mesmo acesso
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
alter default privileges in schema public
  grant execute on functions to authenticated;

-- `empresa` é só leitura para o app: criar transportadora é operação de
-- backoffice, feita com service_role.
revoke insert, update, delete on empresa from authenticated;

-- Posição de GPS é escrita pelo rastreador (service_role), nunca pelo browser
revoke insert, update, delete on posicao_gps from authenticated;
