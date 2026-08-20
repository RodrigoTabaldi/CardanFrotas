import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { logger } from '@/utils/logger'

/**
 * Cliente Supabase.
 *
 * Usa a **anon key**, que é pública por desenho — o que protege os dados é a
 * RLS do banco, não o segredo da chave. A `service_role` nunca entra num
 * bundle de browser: ela ignora RLS e leria a frota de todas as empresas.
 * Jobs e o receptor de GPS usam service_role no servidor, fora daqui.
 */

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const SUPABASE_CONFIGURADO = Boolean(url && anonKey)

let cliente: SupabaseClient | null = null

export function supabase(): SupabaseClient {
  if (!SUPABASE_CONFIGURADO) {
    throw new Error(
      'Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY, ' +
        'ou mantenha VITE_USE_MOCK_API=true para rodar em modo demonstração.',
    )
  }

  cliente ??= createClient(url!, anonKey!, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      // O token vem na URL depois do magic link / OAuth
      detectSessionInUrl: true,
    },
    global: {
      headers: { 'x-application-name': 'fleettrack-pro' },
    },
  })

  return cliente
}

/**
 * Converte o erro do PostgREST na mesma forma que `normalizarErro` já entende,
 * para que as telas não precisem saber de onde o erro veio.
 *
 * O código `42501` é violação de RLS: significa que a linha existe mas não é
 * desta empresa — a mensagem para o usuário é "sem permissão", nunca
 * "não encontrado", que vazaria a existência do registro.
 */
export function traduzirErroSupabase(erro: { code?: string; message: string }): never {
  const mapa: Record<string, { mensagem: string; status: number }> = {
    '42501': { mensagem: 'Você não tem permissão para esta operação.', status: 403 },
    '23505': { mensagem: 'Já existe um registro com estes dados.', status: 409 },
    '23503': { mensagem: 'Registro vinculado a outro cadastro; remova o vínculo antes.', status: 409 },
    '23514': { mensagem: 'Dados fora das regras do cadastro.', status: 400 },
    PGRST116: { mensagem: 'Registro não encontrado.', status: 404 },
  }

  const traduzido = mapa[erro.code ?? ''] ?? {
    mensagem: erro.message || 'Erro ao comunicar com o banco de dados.',
    status: 500,
  }

  logger.error('Erro do Supabase', { code: erro.code, message: erro.message })

  throw Object.assign(new Error(traduzido.mensagem), {
    isAxiosError: true,
    response: {
      status: traduzido.status,
      data: { mensagem: traduzido.mensagem, codigo: erro.code ?? 'SUPABASE' },
    },
  })
}
