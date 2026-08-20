import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Veiculo, VeiculoInput } from '@/types'
import { veiculoSchema, type VeiculoFormData } from '@/utils/schemas'
import { TIPOS_CARGA } from '@/utils/constants'
import { mascararPlaca } from '@/utils/formatters'
import { useAtualizarVeiculo, useCriarVeiculo } from '@/hooks/useVeiculos'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'

const VAZIO: VeiculoFormData = {
  placa: '',
  marca: '',
  modelo: '',
  ano: new Date().getFullYear(),
  tipoCarga: 'seco',
  capacidadeCarga: 0,
  pesoVazio: 0,
  dimensoes: { comprimento: 0, largura: 0, altura: 0 },
  status: 'ativo',
  odometro: 0,
  renavam: '',
  ipvaVencimento: '',
  rastreador: { id: '', modelo: '', operadora: '' },
  historicoProprietario: { dataAquisicao: '', valorAquisicao: 0, condicao: 'novo' },
}

export interface VeiculoFormProps {
  veiculo?: Veiculo
  aberto: boolean
  aoFechar: () => void
}

export function VeiculoForm({ veiculo, aberto, aoFechar }: VeiculoFormProps) {
  const criar = useCriarVeiculo()
  const atualizar = useAtualizarVeiculo()
  const editando = Boolean(veiculo)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<VeiculoFormData>({
    resolver: zodResolver(veiculoSchema),
    mode: 'onBlur',
    defaultValues: VAZIO,
  })

  useEffect(() => {
    if (!aberto) return
    reset(
      veiculo
        ? {
            ...veiculo,
            ipvaVencimento: veiculo.ipvaVencimento.slice(0, 10),
            historicoProprietario: {
              ...veiculo.historicoProprietario,
              dataAquisicao: veiculo.historicoProprietario.dataAquisicao.slice(0, 10),
            },
          }
        : VAZIO,
    )
  }, [aberto, veiculo, reset])

  const placa = watch('placa')

  async function aoEnviar(dados: VeiculoFormData) {
    const payload = dados as unknown as VeiculoInput

    if (veiculo) {
      await atualizar.mutateAsync({ id: veiculo.id, dados: payload })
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
      titulo={editando ? `Editar ${mascararPlaca(veiculo!.placa)}` : 'Novo veículo'}
      descricao="Dados cadastrais, documentação e rastreador."
      largura="lg"
      rodape={
        <>
          <Button variante="secondary" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit(aoEnviar)} carregando={salvando}>
            {editando ? 'Salvar alterações' : 'Cadastrar veículo'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(aoEnviar)} className="space-y-5" noValidate>
        <fieldset>
          <legend className="mb-3 text-[13px] font-semibold">Identificação</legend>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              rotulo="Placa"
              placeholder="ABC-1234 ou ABC1D23"
              value={placa}
              onChange={(e) => setValue('placa', mascararPlaca(e.target.value), { shouldValidate: true })}
              erro={errors.placa?.message}
              className="tabular uppercase"
              required
            />
            <Input
              {...register('renavam')}
              rotulo="RENAVAM"
              placeholder="11 dígitos"
              inputMode="numeric"
              maxLength={11}
              erro={errors.renavam?.message}
              className="tabular"
              required
            />
            <Input {...register('marca')} rotulo="Marca" placeholder="Volvo" erro={errors.marca?.message} required />
            <Input {...register('modelo')} rotulo="Modelo" placeholder="FH 460" erro={errors.modelo?.message} required />
            <Input
              {...register('ano')}
              type="number"
              rotulo="Ano de fabricação"
              erro={errors.ano?.message}
              required
            />
            <Select
              {...register('status')}
              rotulo="Status"
              opcoes={[
                { valor: 'ativo', rotulo: 'Ativo' },
                { valor: 'manutencao', rotulo: 'Em manutenção' },
                { valor: 'parado', rotulo: 'Parado' },
                { valor: 'sucata', rotulo: 'Sucata' },
              ]}
              erro={errors.status?.message}
            />
          </div>
        </fieldset>

        <fieldset className="border-t border-[var(--color-border)] pt-4">
          <legend className="mb-3 text-[13px] font-semibold">Capacidade</legend>

          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              {...register('tipoCarga')}
              rotulo="Tipo de carga"
              opcoes={TIPOS_CARGA.map((t) => ({ valor: t.valor, rotulo: t.rotulo }))}
            />
            <Input
              {...register('capacidadeCarga')}
              type="number"
              rotulo="Capacidade (kg)"
              erro={errors.capacidadeCarga?.message}
              required
            />
            <Input
              {...register('pesoVazio')}
              type="number"
              rotulo="Tara — peso vazio (kg)"
              erro={errors.pesoVazio?.message}
              required
            />
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            <Input
              {...register('dimensoes.comprimento')}
              type="number"
              step="0.1"
              rotulo="Comprimento (m)"
              erro={errors.dimensoes?.comprimento?.message}
            />
            <Input
              {...register('dimensoes.largura')}
              type="number"
              step="0.01"
              rotulo="Largura (m)"
              erro={errors.dimensoes?.largura?.message}
            />
            <Input
              {...register('dimensoes.altura')}
              type="number"
              step="0.1"
              rotulo="Altura (m)"
              erro={errors.dimensoes?.altura?.message}
            />
            <Input
              {...register('odometro')}
              type="number"
              rotulo="Odômetro (km)"
              erro={errors.odometro?.message}
            />
          </div>
        </fieldset>

        <fieldset className="border-t border-[var(--color-border)] pt-4">
          <legend className="mb-3 text-[13px] font-semibold">Documentação e rastreador</legend>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              {...register('ipvaVencimento')}
              type="date"
              rotulo="Vencimento do IPVA"
              erro={errors.ipvaVencimento?.message}
              required
            />
            <Input
              {...register('rastreador.id')}
              rotulo="ID do rastreador"
              placeholder="GPS-12345"
              erro={errors.rastreador?.id?.message}
              required
            />
            <Input
              {...register('rastreador.modelo')}
              rotulo="Modelo do rastreador"
              placeholder="ST4315U"
              erro={errors.rastreador?.modelo?.message}
              required
            />
            <Input
              {...register('rastreador.operadora')}
              rotulo="Operadora"
              placeholder="Sascar"
              erro={errors.rastreador?.operadora?.message}
              required
            />
          </div>
        </fieldset>

        <fieldset className="border-t border-[var(--color-border)] pt-4">
          <legend className="mb-3 text-[13px] font-semibold">Aquisição</legend>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              {...register('historicoProprietario.dataAquisicao')}
              type="date"
              rotulo="Data de aquisição"
              erro={errors.historicoProprietario?.dataAquisicao?.message}
            />
            <Input
              {...register('historicoProprietario.valorAquisicao')}
              type="number"
              rotulo="Valor de aquisição (R$)"
              erro={errors.historicoProprietario?.valorAquisicao?.message}
            />
            <Select
              {...register('historicoProprietario.condicao')}
              rotulo="Condição"
              opcoes={[
                { valor: 'novo', rotulo: 'Novo' },
                { valor: 'seminovo', rotulo: 'Seminovo' },
                { valor: 'usado', rotulo: 'Usado' },
              ]}
            />
          </div>
        </fieldset>
      </form>
    </Modal>
  )
}
