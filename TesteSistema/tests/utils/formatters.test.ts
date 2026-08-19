import { describe, expect, it } from 'vitest'
import {
  desmascararMoeda,
  formatarDistancia,
  formatarDuracao,
  formatarMoeda,
  formatarPercentual,
  formatarPeso,
  formatarVariacao,
  iniciais,
  mascararCEP,
  mascararCNPJ,
  mascararCPF,
  mascararMoeda,
  mascararPlaca,
  mascararTelefone,
} from '@/utils/formatters'

/** Intl usa espaço não separável no pt-BR; normalizamos para comparar. */
const normalizar = (s: string) => s.replace(/ /g, ' ')

describe('formatarMoeda', () => {
  it('formata no padrão brasileiro', () => {
    expect(normalizar(formatarMoeda(1234.5))).toBe('R$ 1.234,50')
    expect(normalizar(formatarMoeda(0))).toBe('R$ 0,00')
  })

  it('mantém o sinal em valores negativos', () => {
    expect(normalizar(formatarMoeda(-250))).toContain('250,00')
  })
})

describe('formatarPercentual e formatarVariacao', () => {
  it('usa vírgula decimal', () => {
    expect(formatarPercentual(41.25)).toBe('41,3%')
  })

  it('sempre mostra o sinal na variação', () => {
    expect(formatarVariacao(12.3)).toBe('+12,3%')
    expect(formatarVariacao(-8)).toBe('-8,0%')
    expect(formatarVariacao(0)).toBe('0,0%')
  })
})

describe('formatarDistancia', () => {
  it('usa metros abaixo de 1 km', () => {
    expect(formatarDistancia(0.4)).toBe('400 m')
  })

  it('usa uma casa decimal abaixo de 100 km', () => {
    expect(formatarDistancia(45.67)).toBe('45,7 km')
  })

  it('arredonda acima de 100 km', () => {
    expect(formatarDistancia(1234.5)).toBe('1.235 km')
  })
})

describe('formatarPeso', () => {
  it('usa toneladas a partir de 1000 kg', () => {
    expect(formatarPeso(2400)).toBe('2,4 t')
  })

  it('mantém kg abaixo de uma tonelada', () => {
    expect(formatarPeso(850)).toBe('850 kg')
  })
})

describe('formatarDuracao', () => {
  it('mostra minutos abaixo de uma hora', () => {
    expect(formatarDuracao(45)).toBe('45 min')
  })

  it('combina horas e minutos', () => {
    expect(formatarDuracao(150)).toBe('2h 30min')
  })

  it('omite os minutos quando são zero', () => {
    expect(formatarDuracao(120)).toBe('2h')
  })
})

describe('máscaras de documento', () => {
  it('formata placa antiga com hífen e Mercosul sem', () => {
    expect(mascararPlaca('abc1234')).toBe('ABC-1234')
    expect(mascararPlaca('abc1d23')).toBe('ABC1D23')
  })

  it('trunca a placa em 7 caracteres', () => {
    expect(mascararPlaca('ABC12345678')).toBe('ABC-1234')
  })

  it('formata CPF, CNPJ, telefone e CEP', () => {
    expect(mascararCPF('52998224725')).toBe('529.982.247-25')
    expect(mascararCNPJ('11222333000181')).toBe('11.222.333/0001-81')
    expect(mascararTelefone('11987654321')).toBe('(11) 98765-4321')
    expect(mascararTelefone('1134567890')).toBe('(11) 3456-7890')
    expect(mascararCEP('01310100')).toBe('01310-100')
  })

  it('tolera entradas parciais durante a digitação', () => {
    expect(mascararCPF('529')).toBe('529')
    expect(mascararCPF('529982')).toBe('529.982')
    expect(mascararTelefone('11')).toBe('11')
  })
})

describe('máscara monetária', () => {
  it('preenche a partir dos centavos', () => {
    expect(normalizar(mascararMoeda('1234'))).toBe('R$ 12,34')
    expect(normalizar(mascararMoeda('7'))).toBe('R$ 0,07')
  })

  it('devolve string vazia sem dígitos', () => {
    expect(mascararMoeda('abc')).toBe('')
  })

  it('faz o caminho de volta', () => {
    expect(desmascararMoeda('R$ 1.234,56')).toBe(1234.56)
    expect(desmascararMoeda('')).toBe(0)
  })
})

describe('iniciais', () => {
  it('usa o primeiro e o último nome', () => {
    expect(iniciais('João da Silva')).toBe('JS')
  })

  it('usa as duas primeiras letras de um nome único', () => {
    expect(iniciais('Ana')).toBe('AN')
  })
})
