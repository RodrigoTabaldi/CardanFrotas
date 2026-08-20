import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle } from 'lucide-react'
import type { Rota, TipoOcorrencia } from '@/types'
import { ocorrenciaSchema, type OcorrenciaFormData } from '@/utils/schemas'
import { desmascararMoeda, formatarMoeda, mascararMoeda } from '@/utils/formatters'
import { useRegistrarOcorrencia } from '@/hooks/useRotas'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'

const TIPOS: Array<{ valor: TipoOcorrencia; rotulo: string }> = [
  { valor: 'avaria', rotulo: 'Avaria na carga' },
  { valor: 'problema_mecanico', rotulo: 'Problema mecânico' },
  { valor: 'acidente', rotulo: 'Acidente' },
  { valor: 'roubo', rotulo: 'Roubo / sequestro' },
  { valor: 'multa', rotulo: 'Multa de trânsito' },
  { valor: 'atraso_cliente', rotulo: 'Atraso causado pelo cliente' },
]

const GRAVIDADES = [
  { valor: 'baixa', rotulo: 'Baixa — sem impacto na entrega' },
  { valor: 'media', rotulo: 'Média — atraso previsto' },
  { valor: 'alta', rotulo: 'Alta — entrega comprometida' },
  { valor: 'critica', rotulo: 'Crítica — acionar seguradora' },
]

export interface OcorrenciaModalProps {
  rota: Rota | undefined
  aberto: boolean
  aoFechar: () => void
}

export function OcorrenciaModal({ rota, aberto, aoFechar }: OcorrenciaModalProps) {
  const registrar = useRegistrarOcorrencia()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<OcorrenciaFormData>({
    resolver: zodResolver(ocorrenciaSchema),
    defaultValues: { tipo: 'avaria', gravidade: 'media', descricao: '' },
  })

  const gravidade = watch('gravidade')
  const custoEstimado = watch('custoEstimado')

  function fechar() {
    aoFechar()
    setTimeout(reset, 250)
  }

  async function aoEnviar(dados: OcorrenciaFormData) {
    if (!rota) return
    await registrar.mutateAsync({ id: rota.id, ocorrencia: dados })
    fechar()
  }

  return (
    <Modal
      aberto={aberto}
      aoMudar={(v) => !v && fechar()}
      titulo="Registrar ocorrência"
      descricao={rota ? `${rota.numero} · ${rota.motorista.nome}` : undefined}
      largura="md"
      rodape={
        <>
          <Button variante="secondary" onClick={fechar} disabled={registrar.isPending}>
            Cancelar
          </Button>
          <Button
            variante={gravidade === 'critica' ? 'danger' : 'primary'}
            onClick={handleSubmit(aoEnviar)}
            carregando={registrar.isPending}
          >
            Registrar
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(aoEnviar)} className="space-y-4" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select {...register('tipo')} rotulo="Tipo" opcoes={TIPOS} erro={errors.tipo?.message} />
          <Select
            {...register('gravidade')}
            rotulo="Gravidade"
            opcoes={GRAVIDADES}
            erro={errors.gravidade?.message}
          />
        </div>

        <Textarea
          {...register('descricao')}
          rotulo="O que aconteceu"
          placeholder="Descreva o ocorrido, o local aproximado e as medidas já tomadas."
          rows={4}
          erro={errors.descricao?.message}
        />

        <Input
          rotulo="Custo estimado (opcional)"
          placeholder="R$ 0,00"
          inputMode="numeric"
          value={custoEstimado ? formatarMoeda(custoEstimado) : ''}
          onChange={(e) => setValue('custoEstimado', desmascararMoeda(mascararMoeda(e.target.value)))}
          textoAuxiliar="Entra no cálculo de rentabilidade da rota."
        />

        {gravidade === 'critica' && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg bg-[var(--color-danger-subtle)] p-3 text-[13px] text-[var(--color-danger-fg)]"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Ocorrências críticas disparam notificação imediata por SMS e WhatsApp para a equipe de
              operações e para o gestor responsável pela conta.
            </span>
          </div>
        )}
      </form>
    </Modal>
  )
}
