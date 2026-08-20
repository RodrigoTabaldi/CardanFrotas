/**
 * Validações de documentos brasileiros.
 * Todas aceitam entrada formatada ou crua — a limpeza é interna.
 */

export const somenteDigitos = (v: string) => v.replace(/\D/g, '')

/**
 * Placa brasileira, nos dois padrões vigentes:
 *   antigo   ABC-1234
 *   Mercosul ABC1D23
 */
export function validarPlaca(placa: string): boolean {
  const v = placa.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return /^[A-Z]{3}\d{4}$/.test(v) || /^[A-Z]{3}\d[A-Z]\d{2}$/.test(v)
}

export function validarCPF(cpf: string): boolean {
  const limpo = somenteDigitos(cpf)
  if (limpo.length !== 11) return false
  // 11111111111 e afins passam no cálculo dos dígitos, mas não são CPFs válidos
  if (/^(\d)\1{10}$/.test(limpo)) return false

  let soma = 0
  for (let i = 0; i < 9; i++) soma += Number(limpo[i]) * (10 - i)
  let resto = (soma * 10) % 11
  if (resto >= 10) resto = 0
  if (resto !== Number(limpo[9])) return false

  soma = 0
  for (let i = 0; i < 10; i++) soma += Number(limpo[i]) * (11 - i)
  resto = (soma * 10) % 11
  if (resto >= 10) resto = 0
  return resto === Number(limpo[10])
}

export function validarCNPJ(cnpj: string): boolean {
  const limpo = somenteDigitos(cnpj)
  if (limpo.length !== 14) return false
  if (/^(\d)\1{13}$/.test(limpo)) return false

  const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]

  let soma = 0
  for (let i = 0; i < 12; i++) soma += Number(limpo[i]) * pesos1[i]
  let resto = soma % 11
  const dv1 = resto < 2 ? 0 : 11 - resto
  if (dv1 !== Number(limpo[12])) return false

  soma = 0
  for (let i = 0; i < 13; i++) soma += Number(limpo[i]) * pesos2[i]
  resto = soma % 11
  const dv2 = resto < 2 ? 0 : 11 - resto
  return dv2 === Number(limpo[13])
}

/** RENAVAM: 11 dígitos com dígito verificador módulo 11. */
export function validarRenavam(renavam: string): boolean {
  const limpo = somenteDigitos(renavam).padStart(11, '0')
  if (limpo.length !== 11) return false
  if (/^0{11}$/.test(limpo)) return false

  const base = limpo.slice(0, 10)
  const pesos = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const soma = base.split('').reduce((acc, d, i) => acc + Number(d) * pesos[i], 0)
  const resto = (soma * 10) % 11
  const dv = resto === 10 ? 0 : resto
  return dv === Number(limpo[10])
}

/** CNH: 11 dígitos, dois dígitos verificadores. */
export function validarCNH(cnh: string): boolean {
  const limpo = somenteDigitos(cnh)
  if (limpo.length !== 11) return false
  if (/^(\d)\1{10}$/.test(limpo)) return false

  let soma = 0
  for (let i = 0, peso = 9; i < 9; i++, peso--) soma += Number(limpo[i]) * peso
  let dv1 = soma % 11
  // Quando o primeiro DV estoura, o segundo é calculado com um deslocamento
  let deslocamento = 0
  if (dv1 >= 10) {
    dv1 = 0
    deslocamento = 2
  }

  soma = 0
  for (let i = 0, peso = 1; i < 9; i++, peso++) soma += Number(limpo[i]) * peso
  let dv2 = soma % 11
  if (dv2 >= 10) dv2 = 0
  dv2 = Math.max(dv2 - deslocamento, 0)

  return dv1 === Number(limpo[9]) && dv2 === Number(limpo[10])
}

/** Telefone brasileiro, fixo ou celular, com DDD. */
export function validarTelefone(telefone: string): boolean {
  const limpo = somenteDigitos(telefone)
  if (limpo.length !== 10 && limpo.length !== 11) return false
  const ddd = Number(limpo.slice(0, 2))
  if (ddd < 11 || ddd > 99) return false
  // Celular (11 dígitos) sempre inicia com 9
  if (limpo.length === 11 && limpo[2] !== '9') return false
  return true
}

export function validarCEP(cep: string): boolean {
  return /^\d{8}$/.test(somenteDigitos(cep))
}

export function validarEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
}

/** Coordenada dentro do bounding box aproximado do território brasileiro. */
export function validarCoordenadaBR(lat: number, lng: number): boolean {
  return lat >= -34 && lat <= 6 && lng >= -74 && lng <= -33
}
