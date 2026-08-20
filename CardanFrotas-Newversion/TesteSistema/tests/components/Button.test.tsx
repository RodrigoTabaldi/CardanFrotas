import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Button } from '@/components/ui/Button'

describe('Button', () => {
  it('renderiza o rótulo e dispara o clique', async () => {
    const aoClicar = vi.fn()
    render(<Button onClick={aoClicar}>Nova rota</Button>)

    await userEvent.click(screen.getByRole('button', { name: 'Nova rota' }))
    expect(aoClicar).toHaveBeenCalledOnce()
  })

  it('bloqueia o clique enquanto carrega e anuncia o estado', async () => {
    const aoClicar = vi.fn()
    render(
      <Button carregando onClick={aoClicar}>
        Salvar
      </Button>,
    )

    const botao = screen.getByRole('button')
    expect(botao).toBeDisabled()
    expect(botao).toHaveAttribute('aria-busy', 'true')

    await userEvent.click(botao)
    expect(aoClicar).not.toHaveBeenCalled()
  })

  it('não dispara quando desabilitado', async () => {
    const aoClicar = vi.fn()
    render(
      <Button disabled onClick={aoClicar}>
        Excluir
      </Button>,
    )

    await userEvent.click(screen.getByRole('button'))
    expect(aoClicar).not.toHaveBeenCalled()
  })

  it('renderiza no elemento filho com asChild', () => {
    render(
      <Button asChild>
        <a href="/dashboard">Ir ao dashboard</a>
      </Button>,
    )

    const link = screen.getByRole('link', { name: 'Ir ao dashboard' })
    expect(link).toHaveAttribute('href', '/dashboard')
  })
})
