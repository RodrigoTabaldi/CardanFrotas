-- 0001_cpk.down.sql
-- Reverte 0001_cpk.up.sql. Só derruba objetos criados por ela; nenhuma tabela
-- pré-existente é tocada, então o rollback é seguro com a aplicação no ar
-- (as telas de CPK deixam de responder, o resto do sistema segue).

BEGIN;

DROP POLICY IF EXISTS cpk_snapshot_tenant   ON cpk_snapshot_mensal;
DROP POLICY IF EXISTS cpk_jogo_pneu_tenant  ON cpk_jogo_pneu;
DROP POLICY IF EXISTS cpk_parametros_tenant ON cpk_parametros_veiculo;

DROP TABLE IF EXISTS cpk_snapshot_mensal;
DROP TABLE IF EXISTS cpk_jogo_pneu;
DROP TABLE IF EXISTS cpk_parametros_veiculo;

COMMIT;
