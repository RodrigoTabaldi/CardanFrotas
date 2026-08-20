import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Fuel, TrendingUp } from 'lucide-react'
import type { DespesaInput } from '@/types'
import { abastecimentoSchema, type AbastecimentoFormData } from '@/utils/schemas'
import { calcularAutonomia, calcularConsumo } from '@/utils/calculations'
import { formatarConsumo, formatarMoeda } from '@/utils/formatters'
import { useCriarDespesa } from '@/hooks/useDespesas'
import { useMotoristasSelecao } from '@/hooks/useMotoristas'
import { useVeiculosSelecao } from '@/hooks/useVeiculos'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'

export interface AbastecimentoFormProps {
  aberto: boolean
  aoFechar: () => void
}

/**
 * Registro de abastecimento.
 *
 * Litros, preço e odômetros bastam para derivar consumo e custo por km — os
 * dois números que realmente importam. Por isso são calculados e mostrados
 * enquanto o usuário digita, não depois de salvar.
 */
export function AbastecimentoForm({ aberto, aoFechar }: AbastecimentoFormProps) {
  const criar = useCriarDespesa()
  const { data: veiculos = [] } = useVeiculosSelecao()
  const { data: motoristas = [] } = useMotoristasSelecao()

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<AbastecimentoFormData>({
    resolver: zodResolver(abastecimentoSchema),
    mode: 'onBlur',
    defaultValues: {
      veiculoId: '',
      data: new Date().toISOString().slice(0, 16),
      litros: 0,
      valorLitro: 0,
      odometroAntes: 0,
      odometroDepois: 0,
      posto: '',
      formaPagamento: 'credito',
      tanqueCheio: true,
    },
  })

  const valores = watch()

  // Preenche o odômetro inicial com a última leitura conhecida do veículo
  useEffect(() => {
    const veiculo = veiculos.find((v) => v.id === valores.veiculoId)
    if (veiculo && !valores.odometroAntes) {
      setValue('odometroAntes', veiculo.odometro)
    }
  }, [valores.veiculoId, valores.odometroAntes, veiculos, setValue])

  const derivados = useMemo(() => {
    const litros = Number(valores.litros) || 0
    const valorLitro = Number(valores.valorLitro) || 0
    const antes = Number(valores.odometroAntes) || 0
    const depois = Number(valores.odometroDepois) || 0
    const km = Math.max(0, depois - antes)

    return {
      total: litros * valorLitro,
      km,
      consumo: calcularConsumo(litros, antes, depois),
      autonomia: calcularAutonomia(litros, km),
      custoPorKm: km > 0 ? (litros * valorLitro) / km : 0,
    }
  }, [valores.litros, valores.valorLitro, valores.odometroAntes, valores.odometroDepois])

  function fechar() {
    aoFechar()
    setTimeout(reset, 250)
  }

  async function aoEnviar(dados: AbastecimentoFormData) {
    const veiculo = veiculos.find((v) => v.id === dados.veiculoId)
    const motorista = motoristas.find((m) => m.id === dados.motoristaId)

    const payload: DespesaInput = {
      tipo: 'abastecimento',
      descricao: `Abastecimento — ${dados.posto}`,
      valor: Number((dados.litros * dados.valorLitro).toFixed(2)),
      data: new Date(dados.data).toISOString(),
      veiculo: veiculo ? { id: veiculo.id, placa: veiculo.placa } : undefined,
      motorista: motorista ? { id: motorista.id, nome: motorista.nome } : undefined,
      formaPagamento: dados.formaPagamento,
      bandeira: dados.bandeira,
      categoria: 'Combustível',
      abastecimento: {
        litros: dados.litros,
        valorLitro: dados.valorLitro,
        odometroAntes: dados.odometroAntes,
        odometroDepois: dados.odometroDepois,
        posto: dados.posto,
        lat: 0,
        lng: 0,
        tanqueCheio: dados.tanqueCheio,
        notaFiscal: dados.notaFiscal,
      },
    }

    await criar.mutateAsync(payload)
    fechar()
  }

  return (
    <Modal
      aberto={aberto}
      aoMudar={(v) => !v && fechar()}
      titulo="Registrar abastecimento"
      descricao="O consumo médio do veículo é recalculado automaticamente."
      largura="lg"
      rodape={
        <>
          <Button variante="secondary" onClick={fechar} disabled={criar.isPending}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit(aoEnviar)} carregando={criar.isPending} icone={<Fuel />}>
            Registrar
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(aoEnviar)} className="space-y-4" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            {...register('veiculoId')}
            rotulo="Veículo"
            placeholder="Selecione"
            opcoes={veiculos
              .filter((v) => v.status !== 'sucata')
              .map((v) => ({ valor: v.id, rotulo: `${v.placa} — ${v.marca} ${v.modelo}` }))}
            erro={errors.veiculoId?.message}
          />
          <Select
            {...register('motoristaId')}
            rotulo="Motorista"
            placeholder="Selecione (opcional)"
            opcoes={motoristas
              .filter((m) => m.status === 'ativo')
              .map((m) => ({ valor: m.id, rotulo: m.nome }))}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            {...register('litros')}
            type="number"
            step="0.1"
            rotulo="Litros"
            placeholder="320"
            erro={errors.litros?.message}
            required
          />
          <Input
            {...register('valorLitro')}
            type="number"
            step="0.001"
            rotulo="Preço por litro (R$)"
            placeholder="6,149"
            erro={errors.valorLitro?.message}
            required
          />
          <Input
            rotulo="Total"
            value={derivados.total > 0 ? formatarMoeda(derivados.total) : ''}
            readOnly
            disabled
            className="tabular font-semibold"
            textoAuxiliar="Calculado"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            {...register('odometroAntes')}
            type="number"
            rotulo="Odômetro anterior (km)"
            erro={errors.odometroAntes?.message}
            required
          />
          <Input
            {...register('odometroDepois')}
            type="number"
            rotulo="Odômetro atual (km)"
            erro={errors.odometroDepois?.message}
            required
          />
          <Input
            rotulo="Percorrido"
            value={derivados.km > 0 ? `${derivados.km} km` : ''}
            readOnly
            disabled
            className="tabular"
            textoAuxiliar="Calculado"
          />
        </div>

        {/* Painel de eficiência: aparece assim que os números permitem calcular */}
        {derivados.consumo > 0 && (
          <div className="animate-fade-in grid grid-cols-3 gap-3 rounded-lg bg-[var(--color-efficiency-subtle)] p-3">
            <Derivado rotulo="Consumo" valor={formatarConsumo(derivados.consumo)} />
            <Derivado rotulo="Autonomia" valor={`${derivados.autonomia.toFixed(2)} km/L`} />
            <Derivado rotulo="Custo por km" valor={formatarMoeda(derivados.custoPorKm)} />
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            {...register('posto')}
            rotulo="Posto"
            placeholder="Ipiranga Rodovia BR-116"
            erro={errors.posto?.message}
            required
          />
          <Input
            {...register('data')}
            type="datetime-local"
            rotulo="Data e hora"
            erro={errors.data?.message}
            required
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            {...register('formaPagamento')}
            rotulo="Forma de pagamento"
            opcoes={[
              { valor: 'credito', rotulo: 'Crédito' },
              { valor: 'debito', rotulo: 'Débito' },
              { valor: 'dinheiro', rotulo: 'Dinheiro' },
              { valor: 'deposito', rotulo: 'Depósito' },
              { valor: 'cheque', rotulo: 'Cheque' },
            ]}
          />
          <Input {...register('bandeira')} rotulo="Cartão / bandeira" placeholder="Ticket Log" />
          <Input {...register('notaFiscal')} rotulo="Nota fiscal" placeholder="NFe 123456" />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[var(--color-text-secondary)]">
          <input
            {...register('tanqueCheio')}
            type="checkbox"
            className="size-4 rounded accent-[var(--color-primary)]"
          />
          Tanque completado
          <span className="text-xs text-[var(--color-text-muted)]">
            (necessário para o cálculo de consumo ser confiável)
          </span>
        </label>
      </form>
    </Modal>
  )
}

function Derivado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-[11.5px] font-medium text-[var(--color-efficiency-fg)]">
        <TrendingUp className="size-3" aria-hidden="true" />
        {rotulo}
      </p>
      <p className="tabular mt-0.5 text-sm font-semibold">{valor}</p>
    </div>
  )
}
