import axios from 'axios'
import type { ApiErro } from '@/types/api.types'
import { logger } from './logger'

const MENSAGENS_POR_STATUS: Record<number, string> = {
  400: 'Dados inválidos. Revise os campos e tente novamente.',
  401: 'Sua sessão expirou. Faça login novamente.',
  403: 'Você não tem permissão para esta ação.',
  404: 'Registro não encontrado.',
  409: 'Este registro já existe ou foi alterado por outro usuário.',
  422: 'Não foi possível processar os dados enviados.',
  429: 'Muitas tentativas. Aguarde alguns instantes.',
  500: 'Erro interno no servidor. Nossa equipe foi notificada.',
  502: 'Servidor indisponível no momento.',
  503: 'Serviço em manutenção. Tente novamente em instantes.',
}

/** Normaliza qualquer erro (Axios, Error, string) para uma forma exibível. */
export function normalizarErro(erro: unknown): ApiErro {
  if (axios.isAxiosError(erro)) {
    const status = erro.response?.status ?? 0
    const dados = erro.response?.data as Partial<ApiErro> | undefined

    if (!erro.response) {
      return {
        mensagem: 'Sem conexão com o servidor. Verifique sua internet.',
        codigo: 'REDE_INDISPONIVEL',
        status: 0,
      }
    }

    return {
      mensagem: dados?.mensagem ?? MENSAGENS_POR_STATUS[status] ?? 'Ocorreu um erro inesperado.',
      codigo: dados?.codigo ?? `HTTP_${status}`,
      status,
      campos: dados?.campos,
    }
  }

  if (erro instanceof Error) {
    return { mensagem: erro.message, codigo: 'ERRO_APLICACAO', status: 0 }
  }

  return { mensagem: 'Ocorreu um erro inesperado.', codigo: 'ERRO_DESCONHECIDO', status: 0 }
}

export function tratarErro(erro: unknown, contexto?: string): ApiErro {
  const normalizado = normalizarErro(erro)
  logger.error(contexto ? `${contexto}: ${normalizado.mensagem}` : normalizado.mensagem, normalizado)
  return normalizado
}
