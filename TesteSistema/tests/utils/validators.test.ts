import { describe, expect, it } from 'vitest'
import {
  validarCEP,
  validarCNH,
  validarCNPJ,
  validarCPF,
  validarCoordenadaBR,
  validarEmail,
  validarPlaca,
  validarRenavam,
  validarTelefone,
} from '@/utils/validators'

describe('validarPlaca', () => {
  it('aceita o padrão antigo, com e sem hífen', () => {
    expect(validarPlaca('ABC-1234')).toBe(true)
    expect(validarPlaca('ABC1234')).toBe(true)
    expect(validarPlaca('abc-1234')).toBe(true)
  })

  it('aceita o padrão Mercosul', () => {
    expect(validarPlaca('ABC1D23')).toBe(true)
    expect(validarPlaca('BRA2E19')).toBe(true)
  })

  it('rejeita comprimento e formato inválidos', () => {
    expect(validarPlaca('ABC-12345')).toBe(false)
    expect(validarPlaca('AB-1234')).toBe(false)
    expect(validarPlaca('1234ABC')).toBe(false)
    expect(validarPlaca('')).toBe(false)
  })
})

describe('validarCPF', () => {
  it('aceita CPFs com dígitos verificadores corretos', () => {
    expect(validarCPF('529.982.247-25')).toBe(true)
    expect(validarCPF('52998224725')).toBe(true)
    expect(validarCPF('111.444.777-35')).toBe(true)
  })

  it('rejeita dígito verificador incorreto', () => {
    expect(validarCPF('529.982.247-26')).toBe(false)
  })

  it('rejeita sequências repetidas, que passam no cálculo mas não são válidas', () => {
    expect(validarCPF('111.111.111-11')).toBe(false)
    expect(validarCPF('00000000000')).toBe(false)
  })

  it('rejeita comprimento errado', () => {
    expect(validarCPF('5299822472')).toBe(false)
    expect(validarCPF('')).toBe(false)
  })
})

describe('validarCNPJ', () => {
  it('aceita CNPJs válidos, formatados ou não', () => {
    expect(validarCNPJ('11.222.333/0001-81')).toBe(true)
    expect(validarCNPJ('11222333000181')).toBe(true)
  })

  it('rejeita dígito verificador incorreto', () => {
    expect(validarCNPJ('11.222.333/0001-82')).toBe(false)
  })

  it('rejeita sequências repetidas', () => {
    expect(validarCNPJ('11111111111111')).toBe(false)
  })
})

describe('validarRenavam', () => {
  it('aceita um RENAVAM com DV correto', () => {
    // Base 1234567890 · módulo 11 com pesos [3,2,9,8,7,6,5,4,3,2] → DV 0
    expect(validarRenavam('12345678900')).toBe(true)
  })

  it('rejeita DV incorreto', () => {
    expect(validarRenavam('12345678901')).toBe(false)
  })

  it('rejeita RENAVAM zerado', () => {
    expect(validarRenavam('00000000000')).toBe(false)
  })

  it('rejeita comprimento acima de 11 dígitos', () => {
    expect(validarRenavam('123456789012')).toBe(false)
  })
})

describe('validarCNH', () => {
  it('rejeita sequências repetidas e comprimento errado', () => {
    expect(validarCNH('11111111111')).toBe(false)
    expect(validarCNH('123456789')).toBe(false)
  })
})

describe('validarTelefone', () => {
  it('aceita fixo e celular com DDD', () => {
    expect(validarTelefone('(11) 3456-7890')).toBe(true)
    expect(validarTelefone('11987654321')).toBe(true)
  })

  it('rejeita celular que não começa com 9', () => {
    expect(validarTelefone('11887654321')).toBe(false)
  })

  it('rejeita DDD inválido', () => {
    expect(validarTelefone('(01) 98765-4321')).toBe(false)
  })
})

describe('validarCEP', () => {
  it('aceita com e sem máscara', () => {
    expect(validarCEP('01310-100')).toBe(true)
    expect(validarCEP('01310100')).toBe(true)
  })

  it('rejeita comprimento errado', () => {
    expect(validarCEP('0131010')).toBe(false)
  })
})

describe('validarEmail', () => {
  it('aceita endereços bem formados', () => {
    expect(validarEmail('joao.silva@transportadora.com.br')).toBe(true)
  })

  it('rejeita endereços malformados', () => {
    expect(validarEmail('joao@')).toBe(false)
    expect(validarEmail('joao silva@x.com')).toBe(false)
    expect(validarEmail('joao@dominio')).toBe(false)
  })
})

describe('validarCoordenadaBR', () => {
  it('aceita coordenadas dentro do território brasileiro', () => {
    expect(validarCoordenadaBR(-23.5505, -46.6333)).toBe(true)
  })

  it('rejeita coordenadas fora do bounding box', () => {
    expect(validarCoordenadaBR(48.8566, 2.3522)).toBe(false)
  })
})
