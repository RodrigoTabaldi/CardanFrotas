# Subir o FleetTrack no Supabase

Tudo aqui foi aplicado e testado num PostgreSQL 16 local antes de ser entregue:
as três migrations rodam limpas, o isolamento entre empresas foi verificado com
dois tenants reais, e o job diário é idempotente (roda três vezes, gera os
mesmos alertas).

## 1. Criar o projeto

No painel do Supabase: **New project**. Guarde a senha do Postgres — ela não
é exibida de novo.

## 2. Aplicar as migrations

**Pelo CLI** (recomendado, porque versiona):

```bash
npm i -g supabase
supabase link --project-ref <ref-do-projeto>
supabase db push
```

**Ou pelo SQL Editor**, colando na ordem:

1. `migrations/20260729000100_core.sql` — tabelas, enums, índices
2. `migrations/20260729000200_rls.sql` — RLS, políticas, grants
3. `migrations/20260729000300_views.sql` — views e funções de agregação
4. `../server/migrations/0001_cpk.up.sql` — módulo de CPK

> A ordem importa: a RLS referencia tabelas da primeira, e as views referenciam
> as duas anteriores.

## 3. Primeiro usuário

Autenticação é do Supabase Auth; a tabela `usuario` só amarra a conta ao tenant.

```sql
-- 1. Crie a empresa
insert into empresa (nome, cnpj)
values ('Sua Transportadora Ltda', '12345678000195')
returning id;

-- 2. Crie o usuário em Authentication → Users no painel, copie o UUID

-- 3. Ligue os dois
insert into usuario (id, empresa_id, email, nome, tipo)
values (
  '<uuid-do-auth-users>',
  '<uuid-da-empresa>',
  'voce@transportadora.com.br',
  'Seu Nome',
  'ADMIN'
);
```

Sem o passo 3 o login funciona mas o usuário não enxerga nada — `empresa_do_usuario()`
devolve `null` e a RLS bloqueia tudo. É o comportamento correto: conta sem
tenant não vê dado de tenant nenhum.

## 4. Agendar o job diário

No SQL Editor, com `pg_cron` habilitado (Database → Extensions):

```sql
select cron.schedule(
  'alertas-diarios',
  '0 9 * * *',                       -- 06:00 em Brasília (o cron roda em UTC)
  $$select fn_gerar_alertas_diarios()$$
);
```

## 5. Apontar a aplicação

`.env`:

```env
VITE_USE_MOCK_API=false
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```

```bash
npm i @supabase/supabase-js
```

A **anon key** é pública por desenho e pode ir para o bundle. A **service_role**
nunca — ela ignora RLS. Use-a só no servidor, para o receptor de GPS e os jobs.

---

## O que o esquema garante

**Isolamento por empresa.** Toda tabela de negócio tem `empresa_id`, RLS ligada
com `force row level security` (que vale até para o dono da tabela) e política
comparando com `empresa_do_usuario()`. Verificado: o admin da empresa B não lê
uma linha sequer da empresa A, e um `insert` cruzado é recusado pelo banco.

**Motorista vê só o que é dele.** A política de `rota` tem um ramo extra: o
perfil `MOTORISTA` só enxerga viagens em que ele é o condutor. Verificado com
duas rotas na mesma empresa — ele vê uma.

**Escrita por perfil.** `pode_escrever_frota()` (ADMIN, GERENTE_FROTA) e
`pode_escrever_financeiro()` (ADMIN, GERENTE_FINANCEIRO) governam o `for all`
das respectivas tabelas. Um motorista tentando alterar veículo afeta zero linhas.

**Dinheiro em centavos inteiros.** Toda coluna monetária é `bigint` com sufixo
`_centavos`. Nenhuma é `float`.

**GPS só entra pelo servidor.** `posicao_gps` teve `insert/update/delete`
revogados de `authenticated`: um browser não forja posição de caminhão.

**Job idempotente.** `alerta` tem índice único parcial em `chave_dedup`, e o job
usa `on conflict do nothing`. Rodar dez vezes no mesmo dia não duplica.

---

## Funções disponíveis

| Função | Devolve |
| --- | --- |
| `fn_resumo_financeiro(dias)` | receita, despesa, lucro, margem, variações vs. período anterior, km |
| `fn_serie_financeira(meses)` | série mensal de receita/despesa/lucro |
| `fn_custo_por_categoria(dias)` | rateio de custo por categoria, com percentual |
| `fn_consumo_por_veiculo(dias)` | L/100km, preço médio do litro, total por veículo |
| `fn_rentabilidade(agrupar)` | `veiculo` \| `motorista` \| `cliente` \| `rota` |
| `fn_resumo_operacional()` | contadores de frota, rotas e manutenção |
| `fn_gerar_alertas_diarios()` | executa o job; devolve quantos alertas criou |
| `vw_posicao_atual` | última posição de cada veículo, com flag `offline` |

Todas são `security invoker` — herdam a RLS de quem chama, então nenhuma
delas é rota de fuga para ler dado de outra empresa.

## Índices que importam

- `posicao_gps (empresa_id, veiculo_id, registrado_em desc)` — é a tabela mais
  quente do sistema, e toda leitura é "últimas posições do veículo X".
- `motorista (empresa_id, cnh_vencimento) where status = 'ativo'` — índice
  parcial, para o job de vencimentos não varrer motorista demitido.
- `rota (empresa_id, cte) unique where cte is not null` — reimportar o mesmo
  XML de CT-e atualiza a viagem em vez de duplicar.
