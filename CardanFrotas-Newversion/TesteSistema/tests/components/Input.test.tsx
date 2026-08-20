import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Input } from '@/components/ui/Input'

describe('Input', () => {
  it('associa o rótulo ao campo', async () => {
    render(<Input rotulo="Placa" />)

    const campo = screen.getByLabelText('Placa')
    await userEvent.type(campo, 'ABC1234')
    expect(campo).toHaveValue('ABC1234')
  })

  it('marca o campo como inválido e anuncia o erro', () => {
    render(<Input rotulo="CPF" erro="CPF inválido" />)

    const campo = screen.getByLabelText('CPF')
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('CPF inválido')
    // O erro precisa estar ligado ao campo para o leitor de tela lê-lo junto
    expect(campo).toHaveAttribute('aria-describedby', screen.getByRole('alert').id)
  })

  it('exibe texto auxiliar quando não há erro', () => {
    render(<Input rotulo="Frete" textoAuxiliar="Valor combinado com o cliente" />)

    expect(screen.getByText('Valor combinado com o cliente')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
