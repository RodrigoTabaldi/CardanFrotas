import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const moedaBRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
})

const moedaCompacta = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
})

const numero = new Intl.NumberFormat('pt-BR')

export function formatarMoeda(valor: number): string {
  return moedaBRL.format(valor)
}

/** R$ 78,4 mil — para KPIs, onde os centavos só roubam espaço. */
export function formatarMoedaCompacta(valor: number): string {
  return moedaCompacta.format(valor)
}

export function formatarNumero(valor: number, casas = 0): string {
  return numero.format(Number(valor.toFixed(casas)))
}

export function formatarPercentual(valor: number, casas = 1): string {
  return `${valor.toFixed(casas).replace('.', ',')}%`
}

/** Sempre com sinal — a direção é a informação principal num delta. */
export function formatarVariacao(valor: number, casas = 1): string {
  const sinal = valor > 0 ? '+' : ''
  return `${sinal}${valor.toFixed(casas).replace('.', ',')}%`
}

export function formatarDistancia(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`
  return `${formatarNumero(km, km < 100 ? 1 : 0)} km`
}

export function formatarPeso(kg: number): string {
  if (kg >= 1000) return `${formatarNumero(kg / 1000, 1)} t`
  return `${formatarNumero(kg)} kg`
}

export function formatarLitros(litros: number): string {
  return `${formatarNumero(litros, 1)} L`
}

export function formatarConsumo(litrosPor100km: number): string {
  return `${formatarNumero(litrosPor100km, 1)} L/100km`
}

export function formatarVelocidade(kmh: number): string {
  return `${Math.round(kmh)} km/h`
}

/** Aceita ISO ou Date; devolve '—' para entradas inválidas em vez de "Invalid Date". */
function paraData(valor: string | Date | undefined | null): Date | null {
  if (!valor) return null
  const d = typeof valor === 'string' ? parseISO(valor) : valor
  return isValid(d) ? d : null
}

export function formatarData(valor: string | Date | undefined | null): string {
  const d = paraData(valor)
  return d ? format(d, 'dd/MM/yyyy', { locale: ptBR }) : '—'
}

export function formatarDataHora(valor: string | Date | undefined | null): string {
  const d = paraData(valor)
  return d ? format(d, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : '—'
}

export function formatarHora(valor: string | Date | undefined | null): string {
  const d = paraData(valor)
  return d ? format(d, 'HH:mm', { locale: ptBR }) : '—'
}

export function formatarDataCurta(valor: string | Date | undefined | null): string {
  const d = paraData(valor)
  return d ? format(d, "dd MMM", { locale: ptBR }).toUpperCase() : '—'
}

/** "há 12 minutos" — para carimbos de tempo real. */
export function formatarTempoRelativo(valor: string | Date | undefined | null): string {
  const d = paraData(valor)
  if (!d) return '—'
  return formatDistanceToNowStrict(d, { locale: ptBR, addSuffix: true })
}

export function formatarDuracao(minutos: number): string {
  if (minutos < 60) return `${Math.round(minutos)} min`
  const h = Math.floor(minutos / 60)
  const m = Math.round(minutos % 60)
  return m === 0 ? `${h}h` : `${h}h ${m}min`
}

/* --------------------------------------------------------------------------
   Máscaras — aplicadas conforme o usuário digita, por isso toleram
   entradas parciais.
   -------------------------------------------------------------------------- */

export function mascararPlaca(valor: string): string {
  const v = valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7)
  // Mercosul (4º caractere é letra) não leva hífen
  if (v.length > 4 && /[A-Z]/.test(v[4])) return v
  return v.length > 3 ? `${v.slice(0, 3)}-${v.slice(3)}` : v
}

export function mascararCPF(valor: string): string {
  const v = valor.replace(/\D/g, '').slice(0, 11)
  return v
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

export function mascararCNPJ(valor: string): string {
  const v = valor.replace(/\D/g, '').slice(0, 14)
  return v
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

export function mascararTelefone(valor: string): string {
  const v = valor.replace(/\D/g, '').slice(0, 11)
  if (v.length <= 10) {
    return v.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d{1,4})$/, '$1-$2')
  }
  return v.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2')
}

export function mascararCEP(valor: string): string {
  return valor.replace(/\D/g, '').slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2')
}

/** Máscara monetária centavos-primeiro: digitar "1234" produz "R$ 12,34". */
export function mascararMoeda(valor: string): string {
  const digitos = valor.replace(/\D/g, '')
  if (!digitos) return ''
  return formatarMoeda(Number(digitos) / 100)
}

export function desmascararMoeda(valor: string): number {
  const digitos = valor.replace(/\D/g, '')
  return digitos ? Number(digitos) / 100 : 0
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/)
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
}
