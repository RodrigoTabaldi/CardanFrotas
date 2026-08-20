-- ============================================================================
-- FleetTrack Pro — esquema base
--
-- Multi-tenant por `empresa_id`. Todo dado de negócio carrega a coluna, e a
-- RLS (migration 20260729000200) é quem garante o isolamento — a aplicação
-- nunca é a única linha de defesa.
--
-- Dinheiro em centavos inteiros (bigint). Nenhuma coluna monetária usa float:
-- 0.1 + 0.2 não fecha caixa.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums — o domínio já era fechado no TypeScript; aqui ele também é no banco
-- ---------------------------------------------------------------------------
do $$ begin
  create type tipo_usuario as enum
    ('ADMIN','GERENTE_FROTA','GERENTE_FINANCEIRO','MOTORISTA','VISUALIZADOR');
  create type tipo_carga as enum ('seco','refrigerado','tanque','container');
  create type status_veiculo as enum ('ativo','manutencao','parado','sucata');
  create type status_motorista as enum ('ativo','afastado','demitido','ferias');
  create type tipo_contrato as enum ('CLT','PJ','Terceirizado');
  create type categoria_cnh as enum ('C','D','E');
  create type status_rota as enum ('planejada','iniciada','entregue','atrasada','cancelada');
  create type tipo_despesa as enum
    ('abastecimento','pedagio','hospedagem','refeicao','reparo','lavagem',
     'multa','seguro','licenciamento','outro');
  create type forma_pagamento as enum ('dinheiro','debito','credito','cheque','deposito');
  create type tipo_manutencao as enum
    ('preventiva','corretiva','revisao','pneus','oleo','freios');
  create type status_manutencao as enum
    ('agendada','em_andamento','concluida','vencida','cancelada');
  create type severidade_alerta as enum ('critico','aviso','info');
  create type status_operacional as enum
    ('em_transito','parado','carregando','descarregando','offline','manutencao');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Empresa (tenant) e usuários
-- ---------------------------------------------------------------------------
create table if not exists empresa (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  cnpj        text not null unique,
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now()
);

-- Espelha auth.users do Supabase e amarra o usuário ao tenant.
-- O id é o mesmo de auth.users, então `auth.uid()` resolve o tenant num join só.
create table if not exists usuario (
  id           uuid primary key references auth.users(id) on delete cascade,
  empresa_id   uuid not null references empresa(id) on delete cascade,
  email        text not null,
  nome         text not null,
  tipo         tipo_usuario not null default 'VISUALIZADOR',
  ativo        boolean not null default true,
  avatar_url   text,
  ultimo_login timestamptz,
  criado_em    timestamptz not null default now(),
  unique (empresa_id, email)
);

create index if not exists usuario_empresa_idx on usuario (empresa_id);

-- ---------------------------------------------------------------------------
-- Frota
-- ---------------------------------------------------------------------------
create table if not exists veiculo (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references empresa(id) on delete cascade,
  placa              text not null,
  marca              text not null,
  modelo             text not null,
  ano                smallint not null check (ano between 1950 and 2100),
  tipo_carga         tipo_carga not null default 'seco',
  capacidade_carga_kg integer not null check (capacidade_carga_kg > 0),
  peso_vazio_kg      integer not null check (peso_vazio_kg > 0),
  comprimento_m      numeric(5,2),
  largura_m          numeric(5,2),
  altura_m           numeric(5,2),
  status             status_veiculo not null default 'ativo',
  odometro_km        integer not null default 0 check (odometro_km >= 0),
  renavam            text,
  ipva_vencimento    date,
  rastreador_id      text,
  rastreador_modelo  text,
  rastreador_operadora text,
  data_aquisicao     date,
  valor_aquisicao_centavos bigint not null default 0 check (valor_aquisicao_centavos >= 0),
  condicao_aquisicao text,
  -- L/100km: média móvel realimentada a cada abastecimento de tanque cheio
  consumo_medio      numeric(6,2) not null default 0,
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now(),

  -- Placa é única dentro da transportadora, não globalmente: duas empresas
  -- podem ter fretado o mesmo veículo em épocas diferentes.
  unique (empresa_id, placa)
);

create index if not exists veiculo_empresa_status_idx on veiculo (empresa_id, status);
create index if not exists veiculo_empresa_tipo_idx on veiculo (empresa_id, tipo_carga);

create table if not exists motorista (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references empresa(id) on delete cascade,
  usuario_id     uuid references usuario(id) on delete set null,
  nome           text not null,
  cpf            text not null,
  email          text,
  telefone       text,
  cnh_numero     text,
  cnh_categoria  categoria_cnh,
  cnh_vencimento date,
  logradouro     text,
  numero         text,
  complemento    text,
  bairro         text,
  cidade         text,
  estado         char(2),
  cep            text,
  salario_base_centavos bigint not null default 0 check (salario_base_centavos >= 0),
  tipo_contrato  tipo_contrato not null default 'CLT',
  status         status_motorista not null default 'ativo',
  rating         numeric(3,2) not null default 5 check (rating between 0 and 5),
  foto_url       text,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  unique (empresa_id, cpf)
);

create index if not exists motorista_empresa_status_idx on motorista (empresa_id, status);
-- Alimenta o alerta de CNH vencendo sem varrer a tabela
create index if not exists motorista_cnh_venc_idx
  on motorista (empresa_id, cnh_vencimento)
  where status = 'ativo';

create table if not exists infracao (
  id           uuid primary key default gen_random_uuid(),
  empresa_id   uuid not null references empresa(id) on delete cascade,
  motorista_id uuid not null references motorista(id) on delete cascade,
  data         date not null,
  descricao    text not null,
  penalidade   text,
  pontos       smallint not null default 0,
  valor_centavos bigint not null default 0 check (valor_centavos >= 0),
  criado_em    timestamptz not null default now()
);

create index if not exists infracao_motorista_idx on infracao (empresa_id, motorista_id, data desc);

-- ---------------------------------------------------------------------------
-- Clientes e rotas
-- ---------------------------------------------------------------------------
create table if not exists cliente (
  id         uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresa(id) on delete cascade,
  nome       text not null,
  cnpj       text not null,
  criado_em  timestamptz not null default now(),
  unique (empresa_id, cnpj)
);

create table if not exists rota (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references empresa(id) on delete cascade,
  numero        text not null,

  origem_endereco text not null,
  origem_cidade   text not null,
  origem_estado   char(2) not null,
  origem_lat      numeric(9,6) not null,
  origem_lng      numeric(9,6) not null,

  destino_endereco text not null,
  destino_cidade   text not null,
  destino_estado   char(2) not null,
  destino_lat      numeric(9,6) not null,
  destino_lng      numeric(9,6) not null,

  carga_tipo      tipo_carga not null,
  carga_peso_kg   integer not null check (carga_peso_kg >= 0),
  carga_volume_m3 numeric(8,2),
  carga_descricao text,

  cliente_id   uuid references cliente(id) on delete set null,
  veiculo_id   uuid references veiculo(id) on delete set null,
  motorista_id uuid references motorista(id) on delete set null,

  valor_frete_centavos    bigint not null default 0 check (valor_frete_centavos >= 0),
  distancia_total_km      integer not null default 0 check (distancia_total_km >= 0),
  distancia_percorrida_km integer not null default 0 check (distancia_percorrida_km >= 0),

  data_saida            timestamptz not null,
  data_entrega_prevista timestamptz not null,
  data_entrega_real     timestamptz,
  status                status_rota not null default 'planejada',

  cte  text,
  mdfe text,
  nfe  text,
  observacoes text,
  criado_em timestamptz not null default now(),

  -- CT-e é chave natural do documento fiscal: reimportar o mesmo XML atualiza,
  -- não duplica. Parcial porque nem toda rota tem CT-e emitido.
  constraint rota_percorrida_menor check (distancia_percorrida_km <= distancia_total_km)
);

create unique index if not exists rota_numero_uniq on rota (empresa_id, numero);
create unique index if not exists rota_cte_uniq on rota (empresa_id, cte) where cte is not null;
create index if not exists rota_empresa_status_idx on rota (empresa_id, status, data_saida desc);
create index if not exists rota_veiculo_idx on rota (empresa_id, veiculo_id, data_saida desc);
create index if not exists rota_motorista_idx on rota (empresa_id, motorista_id, data_saida desc);

create table if not exists prova_entrega (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references empresa(id) on delete cascade,
  rota_id       uuid not null unique references rota(id) on delete cascade,
  foto_carga    text not null,
  assinatura    text not null,
  foto_documento text,
  recebedor     text not null,
  odometro_km   integer,
  lat           numeric(9,6),
  lng           numeric(9,6),
  observacoes   text,
  registrado_em timestamptz not null default now()
);

create table if not exists ocorrencia (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references empresa(id) on delete cascade,
  rota_id       uuid not null references rota(id) on delete cascade,
  tipo          text not null,
  descricao     text not null,
  gravidade     text not null default 'media',
  custo_estimado_centavos bigint check (custo_estimado_centavos >= 0),
  resolvida     boolean not null default false,
  data          timestamptz not null default now()
);

create index if not exists ocorrencia_rota_idx on ocorrencia (empresa_id, rota_id);

-- ---------------------------------------------------------------------------
-- Rastreamento
-- ---------------------------------------------------------------------------
create table if not exists posicao_gps (
  id          bigserial primary key,
  empresa_id  uuid not null references empresa(id) on delete cascade,
  veiculo_id  uuid not null references veiculo(id) on delete cascade,
  rota_id     uuid references rota(id) on delete set null,
  lat         numeric(9,6) not null,
  lng         numeric(9,6) not null,
  velocidade_kmh smallint not null default 0,
  direcao_graus  smallint,
  odometro_km    integer,
  status_operacional status_operacional not null default 'em_transito',
  registrado_em  timestamptz not null default now()
);

-- Tabela mais quente do sistema: um ping por veículo a cada poucos segundos.
-- O índice é (veículo, tempo desc) porque toda leitura é "últimas posições de X".
create index if not exists posicao_gps_veiculo_tempo_idx
  on posicao_gps (empresa_id, veiculo_id, registrado_em desc);

-- ---------------------------------------------------------------------------
-- Financeiro
-- ---------------------------------------------------------------------------
create table if not exists despesa (
  id           uuid primary key default gen_random_uuid(),
  empresa_id   uuid not null references empresa(id) on delete cascade,
  tipo         tipo_despesa not null,
  descricao    text not null,
  valor_centavos bigint not null check (valor_centavos >= 0),
  data         timestamptz not null,
  veiculo_id   uuid references veiculo(id) on delete set null,
  motorista_id uuid references motorista(id) on delete set null,
  rota_id      uuid references rota(id) on delete set null,
  comprovante_url text,
  forma_pagamento forma_pagamento not null default 'credito',
  bandeira     text,
  categoria    text not null,
  criado_por   uuid references usuario(id) on delete set null,
  criado_em    timestamptz not null default now()
);

create index if not exists despesa_empresa_data_idx on despesa (empresa_id, data desc);
create index if not exists despesa_veiculo_idx on despesa (empresa_id, veiculo_id, data desc);
create index if not exists despesa_rota_idx on despesa (empresa_id, rota_id);
create index if not exists despesa_categoria_idx on despesa (empresa_id, categoria, data desc);

-- Abastecimento é 1:1 com despesa, em tabela própria: só ele tem litros,
-- odômetro e posto, e deixar essas colunas nulas em toda despesa polui a base.
create table if not exists abastecimento (
  despesa_id        uuid primary key references despesa(id) on delete cascade,
  empresa_id        uuid not null references empresa(id) on delete cascade,
  litros            numeric(8,2) not null check (litros > 0),
  valor_litro_centavos integer not null check (valor_litro_centavos > 0),
  odometro_antes_km integer not null check (odometro_antes_km >= 0),
  odometro_depois_km integer not null check (odometro_depois_km >= 0),
  posto             text,
  lat               numeric(9,6),
  lng               numeric(9,6),
  tanque_cheio      boolean not null default true,
  nota_fiscal       text,

  -- Odômetro que anda para trás é erro de digitação ou fraude; o banco recusa
  constraint abastecimento_odometro_crescente check (odometro_depois_km >= odometro_antes_km)
);

create index if not exists abastecimento_empresa_idx on abastecimento (empresa_id);

-- ---------------------------------------------------------------------------
-- Manutenção
-- ---------------------------------------------------------------------------
create table if not exists manutencao (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references empresa(id) on delete cascade,
  veiculo_id    uuid not null references veiculo(id) on delete cascade,
  tipo          tipo_manutencao not null,
  descricao     text not null,
  status        status_manutencao not null default 'agendada',
  data_agendada date not null,
  data_conclusao date,
  odometro_alvo_km integer not null default 0,
  odometro_execucao_km integer,
  custo_estimado_centavos bigint not null default 0 check (custo_estimado_centavos >= 0),
  custo_real_centavos     bigint check (custo_real_centavos >= 0),
  fornecedor_nome     text,
  fornecedor_telefone text,
  observacoes   text,
  criado_em     timestamptz not null default now()
);

create index if not exists manutencao_empresa_status_idx
  on manutencao (empresa_id, status, data_agendada);
create index if not exists manutencao_veiculo_idx on manutencao (empresa_id, veiculo_id, data_agendada desc);

create table if not exists manutencao_item (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references empresa(id) on delete cascade,
  manutencao_id uuid not null references manutencao(id) on delete cascade,
  descricao     text not null,
  custo_centavos bigint not null default 0 check (custo_centavos >= 0)
);

create index if not exists manutencao_item_idx on manutencao_item (empresa_id, manutencao_id);

-- ---------------------------------------------------------------------------
-- Alertas
-- ---------------------------------------------------------------------------
create table if not exists alerta (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresa(id) on delete cascade,
  severidade  severidade_alerta not null,
  categoria   text not null,
  titulo      text not null,
  descricao   text,
  veiculo_id  uuid references veiculo(id) on delete cascade,
  motorista_id uuid references motorista(id) on delete cascade,
  rota_id     uuid references rota(id) on delete cascade,
  href        text,
  lido        boolean not null default false,
  -- Chave de deduplicação: o job diário é idempotente, então o mesmo alerta
  -- do mesmo dia não vira 30 linhas.
  chave_dedup text,
  criado_em   timestamptz not null default now()
);

create unique index if not exists alerta_dedup_uniq
  on alerta (empresa_id, chave_dedup)
  where chave_dedup is not null;

create index if not exists alerta_empresa_idx
  on alerta (empresa_id, lido, criado_em desc);

-- ---------------------------------------------------------------------------
-- atualizado_em automático
-- ---------------------------------------------------------------------------
create or replace function tocar_atualizado_em()
returns trigger language plpgsql as $$
begin
  new.atualizado_em = now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['veiculo','motorista']
  loop
    execute format(
      'drop trigger if exists %I_atualizado_em on %I;
       create trigger %I_atualizado_em before update on %I
       for each row execute function tocar_atualizado_em();',
      t, t, t, t);
  end loop;
end $$;
