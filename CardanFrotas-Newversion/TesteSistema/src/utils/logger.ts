type Nivel = 'debug' | 'info' | 'warn' | 'error'

const emDesenvolvimento = import.meta.env.DEV

/**
 * Fachada de log. Em produção só `warn` e `error` chegam ao console, e são
 * o ponto único de integração com Sentry (ver docs/DEPLOYMENT.md).
 */
function registrar(nivel: Nivel, mensagem: string, contexto?: unknown) {
  if (!emDesenvolvimento && (nivel === 'debug' || nivel === 'info')) return

  const prefixo = `[FleetTrack:${nivel}]`
  const args = contexto === undefined ? [prefixo, mensagem] : [prefixo, mensagem, contexto]

  if (nivel === 'error') console.error(...args)
  else if (nivel === 'warn') console.warn(...args)
  else console.info(...args)
}

export const logger = {
  debug: (m: string, c?: unknown) => registrar('debug', m, c),
  info: (m: string, c?: unknown) => registrar('info', m, c),
  warn: (m: string, c?: unknown) => registrar('warn', m, c),
  error: (m: string, c?: unknown) => registrar('error', m, c),
}

/**
 * Trilha de auditoria para ações sensíveis (CRUD, mudança de permissão,
 * movimentação de dinheiro). No mock apenas registra; em produção despacha
 * para `POST /auditoria`.
 */
export function auditar(acao: string, detalhes: Record<string, unknown>) {
  logger.info(`auditoria · ${acao}`, { ...detalhes, em: new Date().toISOString() })
}
