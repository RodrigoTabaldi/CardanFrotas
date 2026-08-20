-- 0001_cpk.up.sql
-- Motor de CPK: parâmetros fixos por veículo, vida útil de pneu e snapshot mensal.
-- Incremental e reversível: só cria objetos novos, não altera nem renomeia nada
-- existente. O rollback está em 0001_cpk.down.sql.

BEGIN;

-- --------------------------------------------------------------------------
-- Parâmetros fixos do veículo
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cpk_parametros_veiculo (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id                   uuid NOT NULL,
  veiculo_id                  uuid NOT NULL,
  tipo_veiculo                text NOT NULL,

  -- Dinheiro sempre em centavos inteiros; bigint aguenta frota inteira em R$.
  valor_aquisicao_centavos    bigint NOT NULL CHECK (valor_aquisicao_centavos >= 0),
  valor_residual_centavos     bigint NOT NULL DEFAULT 0 CHECK (valor_residual_centavos >= 0),
  vida_util_meses             integer NOT NULL CHECK (vida_util_meses > 0),

  ipva_anual_centavos         bigint NOT NULL DEFAULT 0 CHECK (ipva_anual_centavos >= 0),
  licenciamento_anual_centavos bigint NOT NULL DEFAULT 0 CHECK (licenciamento_anual_centavos >= 0),
  seguro_mensal_centavos      bigint NOT NULL DEFAULT 0 CHECK (seguro_mensal_centavos >= 0),
  salario_encargos_mensal_centavos bigint NOT NULL DEFAULT 0 CHECK (salario_encargos_mensal_centavos >= 0),

  valor_atual_centavos        bigint NOT NULL DEFAULT 0 CHECK (valor_atual_centavos >= 0),
  taxa_custo_capital_anual    numeric(6,4) NOT NULL DEFAULT 0 CHECK (taxa_custo_capital_anual >= 0),

  vigencia_inicio             date NOT NULL DEFAULT CURRENT_DATE,
  vigencia_fim                date,
  criado_em                   timestamptz NOT NULL DEFAULT now(),
  atualizado_em               timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT cpk_param_residual_menor CHECK (valor_residual_centavos <= valor_aquisicao_centavos),
  CONSTRAINT cpk_param_vigencia CHECK (vigencia_fim IS NULL OR vigencia_fim >= vigencia_inicio)
);

-- Um parâmetro vigente por veículo. Reajuste fecha o anterior e abre outro,
-- preservando o histórico para recalcular CPK de meses passados.
CREATE UNIQUE INDEX IF NOT EXISTS cpk_parametros_vigente_uniq
  ON cpk_parametros_veiculo (tenant_id, veiculo_id)
  WHERE vigencia_fim IS NULL;

CREATE INDEX IF NOT EXISTS cpk_parametros_tenant_veiculo_idx
  ON cpk_parametros_veiculo (tenant_id, veiculo_id, vigencia_inicio DESC);

-- --------------------------------------------------------------------------
-- Jogos de pneu — rateio por vida útil em km
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cpk_jogo_pneu (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        uuid NOT NULL,
  veiculo_id       uuid NOT NULL,
  valor_centavos   bigint NOT NULL CHECK (valor_centavos >= 0),
  vida_util_km     integer NOT NULL CHECK (vida_util_km > 0),
  km_instalacao    integer NOT NULL CHECK (km_instalacao >= 0),
  data_instalacao  date NOT NULL,
  km_remocao       integer,
  data_remocao     date,
  criado_em        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cpk_jogo_pneu_tenant_veiculo_idx
  ON cpk_jogo_pneu (tenant_id, veiculo_id, data_instalacao DESC);

-- --------------------------------------------------------------------------
-- Snapshot mensal — evita recalcular meses fechados a cada abertura de tela
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cpk_snapshot_mensal (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id                uuid NOT NULL,
  veiculo_id               uuid NOT NULL,
  tipo_veiculo             text NOT NULL,
  competencia              date NOT NULL,          -- sempre o dia 1 do mês

  cpk_total                numeric(12,2) NOT NULL,  -- centavos por km
  cpk_fixo                 numeric(12,2) NOT NULL,
  cpk_variavel             numeric(12,2) NOT NULL,

  km_rodado                integer NOT NULL CHECK (km_rodado >= 0),
  custo_total_centavos     bigint NOT NULL CHECK (custo_total_centavos >= 0),
  custo_fixo_centavos      bigint NOT NULL CHECK (custo_fixo_centavos >= 0),
  custo_variavel_centavos  bigint NOT NULL CHECK (custo_variavel_centavos >= 0),

  breakdown                jsonb NOT NULL DEFAULT '[]'::jsonb,
  desvio_mediana_percentual numeric(8,1),
  mediana_frota_cpk        numeric(12,2),
  sem_quilometragem        boolean NOT NULL DEFAULT false,

  calculado_em             timestamptz NOT NULL DEFAULT now(),
  -- Versão do motor: quando a fórmula muda, o job reprocessa só o que ficou velho
  versao_motor             smallint NOT NULL DEFAULT 1,

  CONSTRAINT cpk_snapshot_competencia_dia1 CHECK (date_trunc('month', competencia) = competencia)
);

-- Idempotência do job mensal: reprocessar sobrescreve, nunca duplica.
CREATE UNIQUE INDEX IF NOT EXISTS cpk_snapshot_uniq
  ON cpk_snapshot_mensal (tenant_id, veiculo_id, competencia);

CREATE INDEX IF NOT EXISTS cpk_snapshot_tenant_competencia_idx
  ON cpk_snapshot_mensal (tenant_id, competencia DESC);

-- Suporta a mediana da frota por tipo sem varrer a tabela inteira
CREATE INDEX IF NOT EXISTS cpk_snapshot_tipo_idx
  ON cpk_snapshot_mensal (tenant_id, tipo_veiculo, competencia DESC);

-- --------------------------------------------------------------------------
-- Isolamento por tenant no próprio banco: mesmo uma query sem WHERE
-- tenant_id não enxerga outra transportadora.
-- --------------------------------------------------------------------------
ALTER TABLE cpk_parametros_veiculo ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpk_jogo_pneu          ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpk_snapshot_mensal    ENABLE ROW LEVEL SECURITY;

CREATE POLICY cpk_parametros_tenant ON cpk_parametros_veiculo
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
CREATE POLICY cpk_jogo_pneu_tenant ON cpk_jogo_pneu
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);
CREATE POLICY cpk_snapshot_tenant ON cpk_snapshot_mensal
  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);

COMMIT;
