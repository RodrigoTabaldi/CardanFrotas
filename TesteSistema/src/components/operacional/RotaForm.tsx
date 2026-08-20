import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, ArrowLeft, ArrowRight, Check, MapPin } from 'lucide-react'
import type { RotaInput } from '@/types'
import { cn } from '@/utils/cn'
import { rotaSchema, type RotaFormData } from '@/utils/schemas'
import { TIPOS_CARGA } from '@/utils/constants'
import { calcularDistancia, calcularETA } from '@/utils/calculations'
import {
  desmascararMoeda,
  formatarDataHora,
  formatarDistancia,
  formatarMoeda,
  mascararCNPJ,
  mascararMoeda,
  formatarPeso,
} from '@/utils/formatters'
import { useVeiculosSelecao } from '@/hooks/useVeiculos'
import { useMotoristasSelecao } from '@/hooks/useMotoristas'
import { useCriarRota } from '@/hooks/useRotas'
import { CIDADES } from '@/services/mock/seed'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'

const PASSOS = [
  { titulo: 'Locais e carga', campos: ['origem', 'destino', 'carga'] },
  { titulo: 'Veículo e motorista', campos: ['veiculo', 'motorista', 'dataSaida', 'dataEntregaPrevista'] },
  { titulo: 'Cliente e valores', campos: ['cliente', 'valorFrete', 'documentos'] },
  { titulo: 'Revisão', campos: [] },
] as const

const CLIENTES = [
  { id: 'cli-1', nome: 'Ambev Distribuição S.A.', cnpj: '07526557000100' },
  { id: 'cli-2', nome: 'Carrefour Comércio Ltda', cnpj: '45543915000181' },
  { id: 'cli-3', nome: 'JBS Alimentos S.A.', cnpj: '02916265000160' },
  { id: 'cli-4', nome: 'Cargill Agrícola S.A.', cnpj: '60498706000157' },
  { id: 'cli-5', nome: 'Natura Cosméticos S.A.', cnpj: '71673990000177' },
]

export interface RotaFormProps {
  aberto: boolean
  aoFechar: () => void
}

/**
 * Cadastro de rota em quatro passos.
 *
 * A validação é por passo: o usuário não avança com o passo atual inválido,
 * mas também não é bombardeado com erros de campos que ainda nem viu.
 */
export function RotaForm({ aberto, aoFechar }: RotaFormProps) {
  const [passo, setPasso] = useState(0)
  const criarRota = useCriarRota()
  const { data: veiculos = [] } = useVeiculosSelecao()
  const { data: motoristas = [] } = useMotoristasSelecao()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    reset,
    formState: { errors },
  } = useForm<RotaFormData>({
    resolver: zodResolver(rotaSchema),
    mode: 'onBlur',
    defaultValues: {
      origem: { endereco: '', cidade: '', estado: '', lat: 0, lng: 0 },
      destino: { endereco: '', cidade: '', estado: '', lat: 0, lng: 0 },
      carga: { tipo: 'seco', peso: 0, volume: 0, descricao: '' },
      veiculo: { id: '', placa: '' },
      motorista: { id: '', nome: '' },
      cliente: { id: '', nome: '', cnpj: '' },
      valorFrete: 0,
      dataSaida: '',
      dataEntregaPrevista: '',
    },
  })

  const valores = watch()

  const veiculosDisponiveis = useMemo(
    () => veiculos.filter((v) => v.status === 'ativo'),
    [veiculos],
  )
  const motoristasDisponiveis = useMemo(
    () => motoristas.filter((m) => m.status === 'ativo'),
    [motoristas],
  )

  const veiculoSelecionado = veiculos.find((v) => v.id === valores.veiculo?.id)

  // Distância e ETA são derivados, não digitados — recalculam a cada mudança
  const distancia = useMemo(() => {
    const { origem, destino } = valores
    if (!origem?.lat || !destino?.lat) return 0
    return Math.round(calcularDistancia(origem.lat, origem.lng, destino.lat, destino.lng) * 1.28)
  }, [valores])

  const etaSugerido = useMemo(() => {
    if (!distancia || !valores.dataSaida) return null
    return calcularETA(distancia, 62, new Date(valores.dataSaida))
  }, [distancia, valores.dataSaida])

  /** Capacidade excedida é bloqueio, não aviso: é infração de peso na balança. */
  const excedeCapacidade = Boolean(
    veiculoSelecionado && valores.carga?.peso > veiculoSelecionado.capacidadeCarga,
  )

  async function avancar() {
    const campos = PASSOS[passo].campos as unknown as Array<keyof RotaFormData>
    const valido = campos.length === 0 || (await trigger(campos))
    if (!valido) return
    if (passo === 0 && excedeCapacidade) return
    setPasso((p) => Math.min(p + 1, PASSOS.length - 1))
  }

  function selecionarCidade(campo: 'origem' | 'destino', nomeCidade: string) {
    const cidade = CIDADES.find((c) => `${c.nome}/${c.uf}` === nomeCidade)
    if (!cidade) return
    setValue(`${campo}.cidade`, cidade.nome, { shouldValidate: true })
    setValue(`${campo}.estado`, cidade.uf, { shouldValidate: true })
    setValue(`${campo}.lat`, cidade.lat)
    setValue(`${campo}.lng`, cidade.lng)
  }

  function fechar() {
    aoFechar()
    // Espera a animação de saída antes de limpar, senão o conteúdo some
    setTimeout(() => {
      reset()
      setPasso(0)
    }, 250)
  }

  async function aoEnviar(dados: RotaFormData) {
    const payload: RotaInput = {
      origem: dados.origem,
      destino: dados.destino,
      carga: dados.carga,
      cliente: dados.cliente,
      veiculo: dados.veiculo,
      motorista: dados.motorista,
      valorFrete: dados.valorFrete,
      dataSaida: new Date(dados.dataSaida).toISOString(),
      dataEntregaPrevista: new Date(dados.dataEntregaPrevista).toISOString(),
      documentos: dados.documentos,
      observacoes: dados.observacoes,
    }

    await criarRota.mutateAsync(payload)
    fechar()
  }

  const opcoesCidade = CIDADES.map((c) => ({ valor: `${c.nome}/${c.uf}`, rotulo: `${c.nome} — ${c.uf}` }))

  return (
    <Modal
      aberto={aberto}
      aoMudar={(v) => !v && fechar()}
      titulo="Nova rota"
      descricao={PASSOS[passo].titulo}
      largura="lg"
      rodape={
        <>
          {passo > 0 && (
            <Button variante="ghost" onClick={() => setPasso((p) => p - 1)} icone={<ArrowLeft />}>
              Voltar
            </Button>
          )}
          <div className="flex-1" />
          <Button variante="secondary" onClick={fechar}>
            Cancelar
          </Button>
          {passo < PASSOS.length - 1 ? (
            <Button onClick={avancar} icone={<ArrowRight />} posicaoIcone="direita">
              Continuar
            </Button>
          ) : (
            <Button
              onClick={handleSubmit(aoEnviar)}
              carregando={criarRota.isPending}
              icone={<Check />}
            >
              Criar rota
            </Button>
          )}
        </>
      }
    >
      {/* Indicador de progresso */}
      <ol className="mb-6 flex items-center gap-1" aria-label="Etapas do cadastro">
        {PASSOS.map((p, i) => (
          <li key={p.titulo} className="flex flex-1 items-center gap-1">
            <div className="flex-1">
              <div
                className={cn(
                  'h-1 rounded-full transition-colors duration-300',
                  i <= passo ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-surface-hover)]',
                )}
              />
              <span
                className={cn(
                  'mt-1.5 hidden text-[11px] font-medium sm:block',
                  i === passo ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]',
                )}
              >
                {i + 1}. {p.titulo}
              </span>
            </div>
          </li>
        ))}
      </ol>

      <form onSubmit={handleSubmit(aoEnviar)} noValidate>
        {passo === 0 && (
          <div className="animate-fade-in space-y-5">
            <fieldset className="space-y-3">
              <legend className="mb-2 text-[13px] font-semibold">Origem</legend>
              <Select
                rotulo="Cidade"
                placeholder="Selecione a cidade de origem"
                opcoes={opcoesCidade}
                value={valores.origem?.cidade ? `${valores.origem.cidade}/${valores.origem.estado}` : ''}
                onChange={(e) => selecionarCidade('origem', e.target.value)}
                erro={errors.origem?.cidade?.message}
              />
              <Input
                {...register('origem.endereco')}
                rotulo="Endereço de coleta"
                placeholder="Rod. Anhanguera km 32, Pátio 4"
                icone={<MapPin />}
                erro={errors.origem?.endereco?.message}
                required
              />
            </fieldset>

            <fieldset className="space-y-3 border-t border-[var(--color-border)] pt-4">
              <legend className="mb-2 text-[13px] font-semibold">Destino</legend>
              <Select
                rotulo="Cidade"
                placeholder="Selecione a cidade de destino"
                opcoes={opcoesCidade}
                value={valores.destino?.cidade ? `${valores.destino.cidade}/${valores.destino.estado}` : ''}
                onChange={(e) => selecionarCidade('destino', e.target.value)}
                erro={errors.destino?.cidade?.message}
              />
              <Input
                {...register('destino.endereco')}
                rotulo="Endereço de entrega"
                placeholder="CD Cliente — Galpão 7"
                icone={<MapPin />}
                erro={errors.destino?.endereco?.message}
                required
              />
            </fieldset>

            {distancia > 0 && (
              <p className="rounded-lg bg-[var(--color-info-subtle)] p-3 text-[13px] text-[var(--color-info-fg)]">
                Distância estimada pela roteirização:{' '}
                <strong className="tabular">{formatarDistancia(distancia)}</strong>
              </p>
            )}

            <fieldset className="space-y-3 border-t border-[var(--color-border)] pt-4">
              <legend className="mb-2 text-[13px] font-semibold">Carga</legend>

              <div className="grid gap-3 sm:grid-cols-3">
                <Select
                  {...register('carga.tipo')}
                  rotulo="Tipo"
                  opcoes={TIPOS_CARGA.map((t) => ({ valor: t.valor, rotulo: `${t.icone} ${t.rotulo}` }))}
                  erro={errors.carga?.tipo?.message}
                />
                <Input
                  {...register('carga.peso')}
                  type="number"
                  rotulo="Peso (kg)"
                  placeholder="12000"
                  erro={errors.carga?.peso?.message}
                  required
                />
                <Input
                  {...register('carga.volume')}
                  type="number"
                  step="0.1"
                  rotulo="Volume (m³)"
                  placeholder="45"
                  erro={errors.carga?.volume?.message}
                  required
                />
              </div>

              <Input
                {...register('carga.descricao')}
                rotulo="Descrição"
                placeholder="Bebidas paletizadas"
                erro={errors.carga?.descricao?.message}
                required
              />
            </fieldset>
          </div>
        )}

        {passo === 1 && (
          <div className="animate-fade-in space-y-4">
            <Select
              rotulo="Veículo"
              placeholder="Selecione o veículo"
              opcoes={veiculosDisponiveis.map((v) => ({
                valor: v.id,
                rotulo: `${v.placa} — ${v.marca} ${v.modelo} (${formatarPeso(v.capacidadeCarga)})`,
              }))}
              value={valores.veiculo?.id ?? ''}
              onChange={(e) => {
                const veiculo = veiculos.find((v) => v.id === e.target.value)
                setValue('veiculo', { id: veiculo?.id ?? '', placa: veiculo?.placa ?? '' }, { shouldValidate: true })
              }}
              erro={errors.veiculo?.id?.message}
            />

            {excedeCapacidade && veiculoSelecionado && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg bg-[var(--color-danger-subtle)] p-3 text-[13px] text-[var(--color-danger-fg)]"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  A carga de {formatarPeso(valores.carga.peso)} excede a capacidade de{' '}
                  {formatarPeso(veiculoSelecionado.capacidadeCarga)} deste veículo. Escolha outro
                  veículo ou reduza a carga.
                </span>
              </div>
            )}

            <Select
              rotulo="Motorista"
              placeholder="Selecione o motorista"
              opcoes={motoristasDisponiveis.map((m) => ({
                valor: m.id,
                rotulo: `${m.nome} — CNH ${m.cnh.categoria} · ${m.rating.toFixed(1)}★`,
              }))}
              value={valores.motorista?.id ?? ''}
              onChange={(e) => {
                const motorista = motoristas.find((m) => m.id === e.target.value)
                setValue('motorista', { id: motorista?.id ?? '', nome: motorista?.nome ?? '' }, { shouldValidate: true })
              }}
              erro={errors.motorista?.id?.message}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                {...register('dataSaida')}
                type="datetime-local"
                rotulo="Saída prevista"
                erro={errors.dataSaida?.message}
                required
              />
              <Input
                {...register('dataEntregaPrevista')}
                type="datetime-local"
                rotulo="Prazo de entrega"
                erro={errors.dataEntregaPrevista?.message}
                textoAuxiliar={
                  etaSugerido ? `Sugestão da roteirização: ${formatarDataHora(etaSugerido)}` : undefined
                }
                required
              />
            </div>
          </div>
        )}

        {passo === 2 && (
          <div className="animate-fade-in space-y-4">
            <Select
              rotulo="Cliente"
              placeholder="Selecione o cliente"
              opcoes={CLIENTES.map((c) => ({ valor: c.id, rotulo: c.nome }))}
              value={valores.cliente?.id ?? ''}
              onChange={(e) => {
                const cliente = CLIENTES.find((c) => c.id === e.target.value)
                if (cliente) setValue('cliente', cliente, { shouldValidate: true })
              }}
              erro={errors.cliente?.id?.message}
            />

            {valores.cliente?.cnpj && (
              <p className="tabular text-[13px] text-[var(--color-text-secondary)]">
                CNPJ: {mascararCNPJ(valores.cliente.cnpj)}
              </p>
            )}

            <Input
              rotulo="Valor do frete"
              placeholder="R$ 0,00"
              inputMode="numeric"
              value={valores.valorFrete ? formatarMoeda(valores.valorFrete) : ''}
              onChange={(e) =>
                setValue('valorFrete', desmascararMoeda(mascararMoeda(e.target.value)), {
                  shouldValidate: true,
                })
              }
              erro={errors.valorFrete?.message}
              textoAuxiliar={
                distancia > 0 && valores.valorFrete > 0
                  ? `${formatarMoeda(valores.valorFrete / distancia)} por km`
                  : undefined
              }
              required
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <Input {...register('documentos.cte')} rotulo="CT-e" placeholder="35240..." />
              <Input {...register('documentos.mdfe')} rotulo="MDF-e" placeholder="35240..." />
              <Input {...register('documentos.nfe')} rotulo="NF-e" placeholder="35240..." />
            </div>

            <Textarea
              {...register('observacoes')}
              rotulo="Observações"
              placeholder="Instruções de coleta, contato na doca, restrições de horário…"
            />
          </div>
        )}

        {passo === 3 && (
          <div className="animate-fade-in space-y-4">
            <div className="rounded-lg border border-[var(--color-border)] p-4">
              <div className="flex items-center justify-between gap-3">
                <h4 className="font-display font-semibold">
                  {valores.origem.cidade} → {valores.destino.cidade}
                </h4>
                <Badge tom="info" tamanho="sm">
                  {formatarDistancia(distancia)}
                </Badge>
              </div>

              <dl className="mt-3 grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2">
                <Revisao rotulo="Cliente" valor={valores.cliente.nome} />
                <Revisao rotulo="Motorista" valor={valores.motorista.nome} />
                <Revisao rotulo="Veículo" valor={valores.veiculo.placa} />
                <Revisao
                  rotulo="Carga"
                  valor={`${formatarPeso(valores.carga.peso)} · ${valores.carga.descricao}`}
                />
                <Revisao rotulo="Saída" valor={formatarDataHora(valores.dataSaida)} />
                <Revisao rotulo="Entrega" valor={formatarDataHora(valores.dataEntregaPrevista)} />
              </dl>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3">
                <span className="text-[13px] text-[var(--color-text-secondary)]">Valor do frete</span>
                <span className="tabular font-display text-xl font-bold text-[var(--color-success-fg)]">
                  {formatarMoeda(valores.valorFrete)}
                </span>
              </div>
            </div>

            <p className="text-xs text-[var(--color-text-muted)]">
              A rota será criada com status <strong>Planejada</strong>. O motorista recebe a
              notificação e pode iniciá-la pelo aplicativo.
            </p>
          </div>
        )}
      </form>
    </Modal>
  )
}

function Revisao({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex justify-between gap-3 sm:block">
      <dt className="text-[var(--color-text-muted)]">{rotulo}</dt>
      <dd className="truncate font-medium sm:mt-0.5">{valor || '—'}</dd>
    </div>
  )
}
