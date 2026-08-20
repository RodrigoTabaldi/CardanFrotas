import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Motorista, MotoristaInput } from '@/types'
import { motoristaSchema, type MotoristaFormData } from '@/utils/schemas'
import { TIPOS_CONTRATO } from '@/utils/constants'
import { mascararCEP, mascararCPF, mascararTelefone } from '@/utils/formatters'
import { useAtualizarMotorista, useCriarMotorista } from '@/hooks/useMotoristas'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]

const VAZIO: MotoristaFormData = {
  nome: '',
  cpf: '',
  email: '',
  telefone: '',
  cnh: { numero: '', categoria: 'E', vencimento: '' },
  endereco: { logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '', cep: '' },
  salarioBase: 0,
  tipoContrato: 'CLT',
  status: 'ativo',
  rating: 5,
  fotoUrl: '',
}

export interface MotoristaFormProps {
  motorista?: Motorista
  aberto: boolean
  aoFechar: () => void
}

export function MotoristaForm({ motorista, aberto, aoFechar }: MotoristaFormProps) {
  const criar = useCriarMotorista()
  const atualizar = useAtualizarMotorista()
  const editando = Boolean(motorista)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<MotoristaFormData>({
    resolver: zodResolver(motoristaSchema),
    mode: 'onBlur',
    defaultValues: VAZIO,
  })

  useEffect(() => {
    if (!aberto) return
    reset(
      motorista
        ? {
            ...motorista,
            cnh: { ...motorista.cnh, vencimento: motorista.cnh.vencimento.slice(0, 10) },
          }
        : VAZIO,
    )
  }, [aberto, motorista, reset])

  const cpf = watch('cpf')
  const telefone = watch('telefone')
  const cep = watch('endereco.cep')

  async function aoEnviar(dados: MotoristaFormData) {
    const payload = {
      ...dados,
      cpf: dados.cpf.replace(/\D/g, ''),
      telefone: dados.telefone.replace(/\D/g, ''),
      endereco: { ...dados.endereco, cep: dados.endereco.cep.replace(/\D/g, '') },
      cnh: { ...dados.cnh, vencimento: new Date(dados.cnh.vencimento).toISOString() },
    } as unknown as MotoristaInput

    if (motorista) {
      await atualizar.mutateAsync({ id: motorista.id, dados: payload })
    } else {
      await criar.mutateAsync(payload)
    }
    aoFechar()
  }

  const salvando = criar.isPending || atualizar.isPending

  return (
    <Modal
      aberto={aberto}
      aoMudar={(v) => !v && aoFechar()}
      titulo={editando ? `Editar ${motorista!.nome}` : 'Novo motorista'}
      descricao="Dados pessoais, habilitação e contrato."
      largura="lg"
      rodape={
        <>
          <Button variante="secondary" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit(aoEnviar)} carregando={salvando}>
            {editando ? 'Salvar alterações' : 'Cadastrar motorista'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(aoEnviar)} className="space-y-5" noValidate>
        <fieldset>
          <legend className="mb-3 text-[13px] font-semibold">Dados pessoais</legend>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input {...register('nome')} rotulo="Nome completo" erro={errors.nome?.message} required />
            <Input
              rotulo="CPF"
              placeholder="000.000.000-00"
              inputMode="numeric"
              value={mascararCPF(cpf ?? '')}
              onChange={(e) => setValue('cpf', mascararCPF(e.target.value), { shouldValidate: true })}
              erro={errors.cpf?.message}
              className="tabular"
              required
            />
            <Input
              {...register('email')}
              type="email"
              rotulo="E-mail"
              erro={errors.email?.message}
              required
            />
            <Input
              rotulo="Telefone"
              placeholder="(11) 99999-9999"
              inputMode="tel"
              value={mascararTelefone(telefone ?? '')}
              onChange={(e) =>
                setValue('telefone', mascararTelefone(e.target.value), { shouldValidate: true })
              }
              erro={errors.telefone?.message}
              className="tabular"
              required
            />
          </div>
        </fieldset>

        <fieldset className="border-t border-[var(--color-border)] pt-4">
          <legend className="mb-3 text-[13px] font-semibold">Habilitação</legend>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              {...register('cnh.numero')}
              rotulo="Número da CNH"
              placeholder="11 dígitos"
              inputMode="numeric"
              maxLength={11}
              erro={errors.cnh?.numero?.message}
              className="tabular"
              required
            />
            <Select
              {...register('cnh.categoria')}
              rotulo="Categoria"
              opcoes={[
                { valor: 'C', rotulo: 'C — carga acima de 3,5 t' },
                { valor: 'D', rotulo: 'D — transporte de passageiros' },
                { valor: 'E', rotulo: 'E — carreta / bitrem' },
              ]}
              erro={errors.cnh?.categoria?.message}
            />
            <Input
              {...register('cnh.vencimento')}
              type="date"
              rotulo="Vencimento"
              erro={errors.cnh?.vencimento?.message}
              required
            />
          </div>
        </fieldset>

        <fieldset className="border-t border-[var(--color-border)] pt-4">
          <legend className="mb-3 text-[13px] font-semibold">Endereço</legend>

          <div className="grid gap-3 sm:grid-cols-6">
            <Input
              rotulo="CEP"
              placeholder="00000-000"
              inputMode="numeric"
              value={mascararCEP(cep ?? '')}
              onChange={(e) =>
                setValue('endereco.cep', mascararCEP(e.target.value), { shouldValidate: true })
              }
              erro={errors.endereco?.cep?.message}
              className="tabular"
              required
            />
            <Input
              {...register('endereco.logradouro')}
              rotulo="Logradouro"
              erro={errors.endereco?.logradouro?.message}
              className="sm:col-span-3"
              required
            />
            <Input
              {...register('endereco.numero')}
              rotulo="Número"
              erro={errors.endereco?.numero?.message}
              required
            />
            <Input {...register('endereco.complemento')} rotulo="Compl." />

            <Input
              {...register('endereco.bairro')}
              rotulo="Bairro"
              erro={errors.endereco?.bairro?.message}
              className="sm:col-span-2"
              required
            />
            <Input
              {...register('endereco.cidade')}
              rotulo="Cidade"
              erro={errors.endereco?.cidade?.message}
              className="sm:col-span-3"
              required
            />
            <Select
              {...register('endereco.estado')}
              rotulo="UF"
              placeholder="—"
              opcoes={UFS.map((uf) => ({ valor: uf, rotulo: uf }))}
              erro={errors.endereco?.estado?.message}
            />
          </div>
        </fieldset>

        <fieldset className="border-t border-[var(--color-border)] pt-4">
          <legend className="mb-3 text-[13px] font-semibold">Contrato</legend>

          <div className="grid gap-3 sm:grid-cols-4">
            <Select
              {...register('tipoContrato')}
              rotulo="Regime"
              opcoes={TIPOS_CONTRATO.map((t) => ({ valor: t, rotulo: t }))}
            />
            <Input
              {...register('salarioBase')}
              type="number"
              rotulo="Salário base (R$)"
              erro={errors.salarioBase?.message}
              required
            />
            <Select
              {...register('status')}
              rotulo="Situação"
              opcoes={[
                { valor: 'ativo', rotulo: 'Ativo' },
                { valor: 'ferias', rotulo: 'Férias' },
                { valor: 'afastado', rotulo: 'Afastado' },
                { valor: 'demitido', rotulo: 'Demitido' },
              ]}
            />
            <Input
              {...register('rating')}
              type="number"
              step="0.1"
              min={0}
              max={5}
              rotulo="Avaliação (0–5)"
              erro={errors.rating?.message}
            />
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}
