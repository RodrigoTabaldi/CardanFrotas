import type { ResultadoCPK } from './tipos'

/**
 * Porta de persistência do snapshot mensal.
 *
 * O motor não conhece Postgres: quem implementa isto é o adapter do servidor
 * (`cpk_snapshot_mensal`) ou o adapter em memória do modo demo. Toda operação
 * exige `tenantId` explícito — não há default nem "tenant corrente" implícito,
 * porque esse é justamente o tipo de esquecimento que vaza dado entre contas.
 */
export interface RepositorioSnapshotCPK {
  buscar(tenantId: string, veiculoId: string, competencia: string): Promise<ResultadoCPK | null>
  salvar(snapshot: ResultadoCPK, versaoMotor: number): Promise<void>
  listarPorCompetencia(tenantId: string, competencia: string): Promise<ResultadoCPK[]>
}

/** Sobe quando a fórmula muda; snapshot de versão anterior é reprocessado. */
export const VERSAO_MOTOR_CPK = 1

/** Primeiro dia do mês, em ISO — chave de competência. */
export function competenciaDe(data: Date | string): string {
  const d = typeof data === 'string' ? new Date(data) : data
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10)
}

export function limitesDaCompetencia(competencia: string): { inicio: string; fim: string } {
  const [ano, mes] = competencia.split('-').map(Number)
  return {
    inicio: new Date(Date.UTC(ano, mes - 1, 1, 0, 0, 0)).toISOString(),
    // Último instante do mês: dia 0 do mês seguinte
    fim: new Date(Date.UTC(ano, mes, 0, 23, 59, 59, 999)).toISOString(),
  }
}

/**
 * Mês fechado é imutável — serve do snapshot. Mês corrente ainda recebe
 * lançamento, então é sempre recalculado.
 */
export function competenciaFechada(competencia: string, agora = new Date()): boolean {
  return competencia < competenciaDe(agora)
}

export interface OpcoesResolucaoSnapshot {
  tenantId: string
  veiculoId: string
  competencia: string
  repositorio: RepositorioSnapshotCPK
  calcular: (inicio: string, fim: string) => Promise<ResultadoCPK>
  agora?: Date
  /** Ignora o snapshot e recalcula — usado pelo job de reprocessamento. */
  forcar?: boolean
}

/**
 * Devolve o CPK da competência, preferindo o snapshot quando ele é válido.
 * Idempotente: chamar N vezes para o mesmo mês fechado grava no máximo uma vez.
 */
export async function resolverCPKDaCompetencia({
  tenantId,
  veiculoId,
  competencia,
  repositorio,
  calcular,
  agora = new Date(),
  forcar = false,
}: OpcoesResolucaoSnapshot): Promise<ResultadoCPK> {
  const fechada = competenciaFechada(competencia, agora)

  if (fechada && !forcar) {
    const salvo = await repositorio.buscar(tenantId, veiculoId, competencia)
    if (salvo) return salvo
  }

  const { inicio, fim } = limitesDaCompetencia(competencia)
  const resultado = await calcular(inicio, fim)

  // Só mês fechado vira snapshot: gravar o mês corrente criaria um número
  // que envelhece sozinho e diverge do que a tela mostra no dia seguinte.
  if (fechada) await repositorio.salvar(resultado, VERSAO_MOTOR_CPK)

  return resultado
}
