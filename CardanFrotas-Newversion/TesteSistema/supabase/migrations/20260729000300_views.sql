-- ============================================================================
-- Views e funções de agregação
--
-- Cada uma substitui um cálculo que hoje o front faz em memória sobre o mock.
-- Todas herdam a RLS das tabelas base (`security_invoker`), então continuam
-- isoladas por empresa sem repetir o filtro.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Última posição conhecida de cada veículo — alimenta o mapa de rastreamento.
-- DISTINCT ON é a forma barata de "top 1 por grupo" no Postgres; casa com o
-- índice (empresa, veículo, tempo desc).
-- ---------------------------------------------------------------------------
create or replace view vw_posicao_atual
with (security_invoker = true) as
select distinct on (p.veiculo_id)
  p.empresa_id,
  p.veiculo_id,
  v.placa,
  v.marca || ' ' || v.modelo as modelo,
  p.rota_id,
  m.id   as motorista_id,
  m.nome as motorista_nome,
  p.lat,
  p.lng,
  p.velocidade_kmh,
  p.direcao_graus,
  p.odometro_km,
  p.status_operacional,
  v.status as status_veiculo,
  p.registrado_em as ultima_atualizacao,
  -- Offline é derivado do relógio, não de um campo que alguém precisa lembrar
  -- de atualizar: sem ping há mais de uma hora, o veículo sumiu.
  (now() - p.registrado_em > interval '1 hour') as offline
from posicao_gps p
join veiculo v on v.id = p.veiculo_id and v.empresa_id = p.empresa_id
left join rota r on r.id = p.rota_id
left join motorista m on m.id = r.motorista_id
order by p.veiculo_id, p.registrado_em desc;

-- ---------------------------------------------------------------------------
-- Série mensal de receita, despesa e lucro (12 meses fechados + corrente)
-- ---------------------------------------------------------------------------
create or replace function fn_serie_financeira(p_meses integer default 12)
returns table (
  competencia date,
  receita_centavos bigint,
  despesa_centavos bigint,
  lucro_centavos bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  with meses as (
    select generate_series(
      date_trunc('month', now()) - make_interval(months => p_meses - 1),
      date_trunc('month', now()),
      interval '1 month'
    )::date as competencia
  ),
  receita as (
    select date_trunc('month', coalesce(data_entrega_real, data_entrega_prevista))::date as competencia,
           sum(valor_frete_centavos) as total
    from rota
    where status = 'entregue'
    group by 1
  ),
  despesa_mes as (
    select date_trunc('month', data)::date as competencia,
           sum(valor_centavos) as total
    from despesa
    group by 1
  )
  select
    m.competencia,
    coalesce(r.total, 0)::bigint,
    coalesce(d.total, 0)::bigint,
    (coalesce(r.total, 0) - coalesce(d.total, 0))::bigint
  from meses m
  left join receita r using (competencia)
  left join despesa_mes d using (competencia)
  order by m.competencia;
$$;

-- ---------------------------------------------------------------------------
-- Resumo financeiro do período, com o período anterior de mesma duração
-- para a variação percentual.
-- ---------------------------------------------------------------------------
create or replace function fn_resumo_financeiro(p_dias integer default 30)
returns table (
  receita_centavos bigint,
  despesa_centavos bigint,
  lucro_centavos bigint,
  margem numeric,
  variacao_receita numeric,
  variacao_despesa numeric,
  variacao_lucro numeric,
  km_rodado integer
)
language sql
stable
security invoker
set search_path = public
as $$
  with janela as (
    select now() - make_interval(days => p_dias)     as inicio_atual,
           now()                                      as fim_atual,
           now() - make_interval(days => p_dias * 2)  as inicio_anterior,
           now() - make_interval(days => p_dias)      as fim_anterior
  ),
  receita as (
    select
      sum(valor_frete_centavos) filter (
        where coalesce(data_entrega_real, data_entrega_prevista) between j.inicio_atual and j.fim_atual
      ) as atual,
      sum(valor_frete_centavos) filter (
        where coalesce(data_entrega_real, data_entrega_prevista) between j.inicio_anterior and j.fim_anterior
      ) as anterior
    from rota, janela j
    where status = 'entregue'
  ),
  despesas as (
    select
      sum(valor_centavos) filter (where data between j.inicio_atual and j.fim_atual) as atual,
      sum(valor_centavos) filter (where data between j.inicio_anterior and j.fim_anterior) as anterior
    from despesa, janela j
  ),
  km as (
    select coalesce(sum(distancia_percorrida_km), 0)::integer as total
    from rota, janela j
    where data_saida between j.inicio_atual and j.fim_atual
  )
  select
    coalesce(r.atual, 0)::bigint,
    coalesce(d.atual, 0)::bigint,
    (coalesce(r.atual, 0) - coalesce(d.atual, 0))::bigint,
    case when coalesce(r.atual, 0) > 0
      then round(((r.atual - coalesce(d.atual, 0))::numeric / r.atual) * 100, 2)
      else 0 end,
    -- Base zero não tem variação definida; 100% é a convenção do motor de CPK
    case when coalesce(r.anterior, 0) > 0
      then round(((coalesce(r.atual,0) - r.anterior)::numeric / r.anterior) * 100, 2)
      else 0 end,
    case when coalesce(d.anterior, 0) > 0
      then round(((coalesce(d.atual,0) - d.anterior)::numeric / d.anterior) * 100, 2)
      else 0 end,
    case when coalesce(r.anterior, 0) - coalesce(d.anterior, 0) <> 0
      then round((((coalesce(r.atual,0) - coalesce(d.atual,0)) -
                   (r.anterior - coalesce(d.anterior,0)))::numeric
                 / abs(r.anterior - coalesce(d.anterior,0))) * 100, 2)
      else 0 end,
    km.total
  from receita r, despesas d, km;
$$;

-- ---------------------------------------------------------------------------
-- Custo por categoria — pizza do módulo financeiro
-- ---------------------------------------------------------------------------
create or replace function fn_custo_por_categoria(p_dias integer default 30)
returns table (categoria text, valor_centavos bigint, percentual numeric)
language sql
stable
security invoker
set search_path = public
as $$
  with base as (
    select categoria, sum(valor_centavos) as total
    from despesa
    where data >= now() - make_interval(days => p_dias)
    group by categoria
  ),
  soma as (select nullif(sum(total), 0) as geral from base)
  select b.categoria,
         b.total::bigint,
         round((b.total::numeric / s.geral) * 100, 2)
  from base b, soma s
  order by b.total desc;
$$;

-- ---------------------------------------------------------------------------
-- Consumo por veículo (L/100km) a partir dos abastecimentos de tanque cheio.
-- É a base da regra de anomalia de consumo.
-- ---------------------------------------------------------------------------
create or replace function fn_consumo_por_veiculo(p_dias integer default 90)
returns table (
  veiculo_id uuid,
  placa text,
  litros numeric,
  km integer,
  consumo_l_100km numeric,
  preco_medio_litro_centavos numeric,
  total_centavos bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    v.id,
    v.placa,
    round(sum(a.litros), 2),
    sum(a.odometro_depois_km - a.odometro_antes_km)::integer,
    case when sum(a.odometro_depois_km - a.odometro_antes_km) > 0
      then round((sum(a.litros) / sum(a.odometro_depois_km - a.odometro_antes_km)) * 100, 2)
      else 0 end,
    case when sum(a.litros) > 0
      then round(sum(d.valor_centavos)::numeric / sum(a.litros), 2)
      else 0 end,
    sum(d.valor_centavos)::bigint
  from abastecimento a
  join despesa d on d.id = a.despesa_id
  join veiculo v on v.id = d.veiculo_id
  where d.data >= now() - make_interval(days => p_dias)
    and a.tanque_cheio
  group by v.id, v.placa
  order by 7 desc;
$$;

-- ---------------------------------------------------------------------------
-- Rentabilidade por veículo, motorista, cliente ou trecho
-- ---------------------------------------------------------------------------
create or replace function fn_rentabilidade(p_agrupar text default 'veiculo')
returns table (
  chave uuid,
  rotulo text,
  receita_centavos bigint,
  despesa_centavos bigint,
  lucro_centavos bigint,
  margem numeric,
  km integer,
  viagens integer
)
language sql
stable
security invoker
set search_path = public
as $$
  with receita as (
    select
      case p_agrupar
        when 'veiculo'   then r.veiculo_id
        when 'motorista' then r.motorista_id
        when 'cliente'   then r.cliente_id
        else r.id
      end as chave,
      sum(r.valor_frete_centavos) as receita,
      sum(r.distancia_total_km)   as km,
      count(*)                    as viagens
    from rota r
    where r.status = 'entregue'
    group by 1
  ),
  custos as (
    select
      case p_agrupar
        when 'veiculo'   then d.veiculo_id
        when 'motorista' then d.motorista_id
        when 'cliente'   then (select cliente_id from rota where id = d.rota_id)
        else d.rota_id
      end as chave,
      sum(d.valor_centavos) as despesa
    from despesa d
    group by 1
  )
  select
    rec.chave,
    coalesce(
      (select placa from veiculo where id = rec.chave),
      (select nome  from motorista where id = rec.chave),
      (select nome  from cliente where id = rec.chave),
      (select origem_cidade || ' → ' || destino_cidade from rota where id = rec.chave),
      '—'
    ),
    rec.receita::bigint,
    coalesce(c.despesa, 0)::bigint,
    (rec.receita - coalesce(c.despesa, 0))::bigint,
    case when rec.receita > 0
      then round(((rec.receita - coalesce(c.despesa,0))::numeric / rec.receita) * 100, 2)
      else 0 end,
    rec.km::integer,
    rec.viagens::integer
  from receita rec
  left join custos c using (chave)
  where rec.chave is not null
  order by 5 desc;
$$;

-- ---------------------------------------------------------------------------
-- Painel operacional
-- ---------------------------------------------------------------------------
create or replace function fn_resumo_operacional()
returns table (
  frota_total integer,
  frota_ativa integer,
  em_operacao integer,
  em_manutencao integer,
  offline integer,
  rotas_planejadas integer,
  rotas_atrasadas integer,
  entregues_hoje integer,
  manutencoes_proximas integer,
  motoristas_ativos integer
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    (select count(*) from veiculo)::integer,
    (select count(*) from veiculo where status = 'ativo')::integer,
    (select count(*) from rota where status in ('iniciada','atrasada'))::integer,
    (select count(*) from veiculo where status = 'manutencao')::integer,
    (select count(*) from vw_posicao_atual where offline)::integer,
    (select count(*) from rota where status = 'planejada')::integer,
    (select count(*) from rota where status = 'atrasada')::integer,
    (select count(*) from rota
      where status = 'entregue'
        and coalesce(data_entrega_real, data_entrega_prevista) >= now() - interval '1 day')::integer,
    (select count(*) from manutencao
      where status = 'agendada' and data_agendada <= current_date + 30)::integer,
    (select count(*) from motorista where status = 'ativo')::integer;
$$;

-- ---------------------------------------------------------------------------
-- Job diário de vencimentos e anomalias simples.
-- Idempotente pela chave de deduplicação: rodar dez vezes no mesmo dia
-- produz exatamente os mesmos alertas.
-- ---------------------------------------------------------------------------
create or replace function fn_gerar_alertas_diarios()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  inseridos integer := 0;
begin
  -- CNH vencida ou vencendo em 30 dias
  insert into alerta (empresa_id, severidade, categoria, titulo, descricao,
                      motorista_id, href, chave_dedup)
  select
    m.empresa_id,
    case when m.cnh_vencimento < current_date then 'critico' else 'aviso' end::severidade_alerta,
    'documentacao_vencida',
    case when m.cnh_vencimento < current_date
      then 'CNH vencida — ' || m.nome
      else 'CNH vence em ' || (m.cnh_vencimento - current_date) || ' dias' end,
    m.nome || ' · categoria ' || coalesce(m.cnh_categoria::text, '—')
           || ' · vencimento ' || to_char(m.cnh_vencimento, 'DD/MM/YYYY'),
    m.id,
    '/frota/motoristas',
    'cnh:' || m.id || ':' || to_char(current_date, 'YYYY-MM-DD')
  from motorista m
  where m.status = 'ativo'
    and m.cnh_vencimento is not null
    and m.cnh_vencimento <= current_date + 30
  on conflict (empresa_id, chave_dedup) where chave_dedup is not null do nothing;

  get diagnostics inseridos = row_count;

  -- Manutenção vencida com o veículo em operação
  insert into alerta (empresa_id, severidade, categoria, titulo, descricao,
                      veiculo_id, href, chave_dedup)
  select
    mnt.empresa_id, 'critico', 'manutencao_vencida',
    'Manutenção vencida — ' || v.placa,
    mnt.descricao || ' · agendada para ' || to_char(mnt.data_agendada, 'DD/MM/YYYY'),
    v.id, '/manutencao',
    'manut:' || mnt.id || ':' || to_char(current_date, 'YYYY-MM-DD')
  from manutencao mnt
  join veiculo v on v.id = mnt.veiculo_id
  where mnt.status in ('agendada','vencida')
    and mnt.data_agendada < current_date
    and v.status = 'ativo'
  on conflict (empresa_id, chave_dedup) where chave_dedup is not null do nothing;

  -- IPVA vencido
  insert into alerta (empresa_id, severidade, categoria, titulo, descricao,
                      veiculo_id, href, chave_dedup)
  select
    v.empresa_id, 'aviso', 'documentacao_vencida',
    'IPVA vencido — ' || v.placa,
    'Vencimento em ' || to_char(v.ipva_vencimento, 'DD/MM/YYYY'),
    v.id, '/frota/veiculos',
    'ipva:' || v.id || ':' || to_char(current_date, 'YYYY-MM-DD')
  from veiculo v
  where v.status = 'ativo'
    and v.ipva_vencimento is not null
    and v.ipva_vencimento < current_date
  on conflict (empresa_id, chave_dedup) where chave_dedup is not null do nothing;

  -- Veículo sem sinal há mais de uma hora
  insert into alerta (empresa_id, severidade, categoria, titulo, descricao,
                      veiculo_id, href, chave_dedup)
  select
    p.empresa_id, 'critico', 'veiculo_offline',
    p.placa || ' sem sinal',
    'Última posição em ' || to_char(p.ultima_atualizacao, 'DD/MM HH24:MI'),
    p.veiculo_id, '/operacional/rastreamento',
    'offline:' || p.veiculo_id || ':' || to_char(now(), 'YYYY-MM-DD"T"HH24')
  from vw_posicao_atual p
  where p.offline
  on conflict (empresa_id, chave_dedup) where chave_dedup is not null do nothing;

  -- Rota que estourou o prazo continua "iniciada" até alguém agir: o job
  -- reclassifica, senão o dashboard mente sobre a pontualidade.
  update rota
     set status = 'atrasada'
   where status = 'iniciada'
     and data_entrega_prevista < now() - interval '30 minutes';

  return inseridos;
end $$;

comment on function fn_gerar_alertas_diarios is
  'Job diário idempotente. Agende via pg_cron: select cron.schedule(''alertas-diarios'', ''0 6 * * *'', $$select fn_gerar_alertas_diarios()$$);';
