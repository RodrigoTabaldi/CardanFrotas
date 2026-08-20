import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Camera, Check, Eraser, FileImage, MapPin } from 'lucide-react'
import type { Rota } from '@/types'
import { cn } from '@/utils/cn'
import { provaEntregaSchema, type ProvaEntregaFormData } from '@/utils/schemas'
import { formatarDataHora } from '@/utils/formatters'
import { useRegistrarProvaEntrega } from '@/hooks/useRotas'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'

export interface ProvaEntregaProps {
  rota: Rota | undefined
  aberto: boolean
  aoFechar: () => void
}

/**
 * Comprovação de entrega.
 *
 * Foto da carga e assinatura do recebedor são obrigatórias — é o que sustenta
 * a cobrança do frete em caso de disputa. Data/hora e coordenadas são
 * preenchidas pelo dispositivo, nunca digitadas.
 */
export function ProvaEntrega({ rota, aberto, aoFechar }: ProvaEntregaProps) {
  const registrar = useRegistrarProvaEntrega()
  const [fotoCarga, setFotoCarga] = useState<string | null>(null)
  const [fotoDocumento, setFotoDocumento] = useState<string | null>(null)
  const [assinatura, setAssinatura] = useState<string | null>(null)
  const [capturado] = useState(() => new Date())

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ProvaEntregaFormData>({
    resolver: zodResolver(provaEntregaSchema),
    defaultValues: { fotoCarga: '', assinatura: '', recebedor: '', odometro: 0 },
  })

  useEffect(() => {
    if (aberto && rota) {
      setValue('odometro', rota.rastreamento.at(-1)?.odometro ?? 0)
    }
  }, [aberto, rota, setValue])

  function lerArquivo(arquivo: File, aoLer: (dataUrl: string) => void) {
    const leitor = new FileReader()
    leitor.onload = () => aoLer(String(leitor.result))
    leitor.readAsDataURL(arquivo)
  }

  function fechar() {
    aoFechar()
    setTimeout(() => {
      reset()
      setFotoCarga(null)
      setFotoDocumento(null)
      setAssinatura(null)
    }, 250)
  }

  async function aoEnviar(dados: ProvaEntregaFormData) {
    if (!rota) return
    await registrar.mutateAsync({
      id: rota.id,
      prova: {
        fotoCarga: dados.fotoCarga,
        assinatura: dados.assinatura,
        fotoDocumento: dados.fotoDocumento,
        recebedor: dados.recebedor,
        odometro: dados.odometro,
        observacoes: dados.observacoes,
      },
    })
    fechar()
  }

  return (
    <Modal
      aberto={aberto}
      aoMudar={(v) => !v && fechar()}
      titulo="Comprovar entrega"
      descricao={rota ? `${rota.numero} · ${rota.destino.cidade}/${rota.destino.estado}` : undefined}
      largura="md"
      bloqueado={registrar.isPending}
      rodape={
        <>
          <Button variante="secondary" onClick={fechar} disabled={registrar.isPending}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit(aoEnviar)}
            carregando={registrar.isPending}
            icone={<Check />}
          >
            Confirmar entrega
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(aoEnviar)} className="space-y-5" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <CampoFoto
            rotulo="Foto da carga"
            obrigatorio
            valor={fotoCarga}
            erro={errors.fotoCarga?.message}
            aoSelecionar={(arquivo) =>
              lerArquivo(arquivo, (url) => {
                setFotoCarga(url)
                setValue('fotoCarga', url, { shouldValidate: true })
              })
            }
          />

          <CampoFoto
            rotulo="Documento do recebedor"
            valor={fotoDocumento}
            aoSelecionar={(arquivo) =>
              lerArquivo(arquivo, (url) => {
                setFotoDocumento(url)
                setValue('fotoDocumento', url)
              })
            }
          />
        </div>

        <PadAssinatura
          valor={assinatura}
          erro={errors.assinatura?.message}
          aoMudar={(url) => {
            setAssinatura(url)
            setValue('assinatura', url ?? '', { shouldValidate: true })
          }}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            {...register('recebedor')}
            rotulo="Nome de quem recebeu"
            placeholder="Nome completo"
            erro={errors.recebedor?.message}
            required
          />
          <Input
            {...register('odometro')}
            type="number"
            rotulo="Odômetro na entrega (km)"
            erro={errors.odometro?.message}
            required
          />
        </div>

        <Textarea
          {...register('observacoes')}
          rotulo="Observações"
          placeholder="Avarias, divergências de quantidade, condições da descarga…"
          rows={2}
        />

        {/* Metadados capturados pelo dispositivo — exibidos, não editáveis */}
        <dl className="space-y-1.5 rounded-lg bg-[var(--color-surface-sunken)] p-3 text-xs">
          <div className="flex items-center gap-2">
            <MapPin className="size-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
            <dt className="text-[var(--color-text-muted)]">Coordenadas</dt>
            <dd className="tabular ml-auto">
              {rota ? `${rota.destino.lat.toFixed(4)}, ${rota.destino.lng.toFixed(4)}` : '—'}
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <Check className="size-3.5 text-[var(--color-text-muted)]" aria-hidden="true" />
            <dt className="text-[var(--color-text-muted)]">Registro</dt>
            <dd className="tabular ml-auto">{formatarDataHora(capturado)}</dd>
          </div>
        </dl>
      </form>
    </Modal>
  )
}

function CampoFoto({
  rotulo,
  valor,
  erro,
  obrigatorio,
  aoSelecionar,
}: {
  rotulo: string
  valor: string | null
  erro?: string
  obrigatorio?: boolean
  aoSelecionar: (arquivo: File) => void
}) {
  const input = useRef<HTMLInputElement>(null)

  return (
    <div>
      <label className="text-[13px] font-medium text-[var(--color-text-secondary)]">
        {rotulo}
        {obrigatorio && <span className="ml-0.5 text-[var(--color-danger)]">*</span>}
      </label>

      <button
        type="button"
        onClick={() => input.current?.click()}
        className={cn(
          'mt-1.5 flex h-32 w-full flex-col items-center justify-center gap-1.5 overflow-hidden rounded-lg border-2 border-dashed',
          'transition-colors duration-150',
          erro
            ? 'border-[var(--color-danger)]'
            : 'border-[var(--color-border-strong)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-subtle)]',
        )}
      >
        {valor ? (
          <img src={valor} alt={rotulo} className="size-full object-cover" />
        ) : (
          <>
            <Camera className="size-5 text-[var(--color-text-muted)]" aria-hidden="true" />
            <span className="text-xs text-[var(--color-text-muted)]">Tirar foto ou anexar</span>
          </>
        )}
      </button>

      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const arquivo = e.target.files?.[0]
          if (arquivo) aoSelecionar(arquivo)
        }}
      />

      {erro && (
        <p role="alert" className="mt-1 text-xs text-[var(--color-danger-fg)]">
          {erro}
        </p>
      )}
    </div>
  )
}

/**
 * Área de assinatura sobre canvas.
 *
 * Escala pelo devicePixelRatio: sem isso o traço fica serrilhado num celular
 * retina, que é exatamente onde ele será usado.
 */
function PadAssinatura({
  valor,
  erro,
  aoMudar,
}: {
  valor: string | null
  erro?: string
  aoMudar: (dataUrl: string | null) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const desenhando = useRef(false)
  const temTraco = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const dpr = window.devicePixelRatio || 1
    const retangulo = canvas.getBoundingClientRect()
    canvas.width = retangulo.width * dpr
    canvas.height = retangulo.height * dpr

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#16181a' // grafite-900
  }, [])

  function coordenadas(evento: React.PointerEvent<HTMLCanvasElement>) {
    const retangulo = evento.currentTarget.getBoundingClientRect()
    return { x: evento.clientX - retangulo.left, y: evento.clientY - retangulo.top }
  }

  function iniciar(evento: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    evento.currentTarget.setPointerCapture(evento.pointerId)
    desenhando.current = true
    const { x, y } = coordenadas(evento)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  function mover(evento: React.PointerEvent<HTMLCanvasElement>) {
    if (!desenhando.current) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const { x, y } = coordenadas(evento)
    ctx.lineTo(x, y)
    ctx.stroke()
    temTraco.current = true
  }

  function encerrar() {
    if (!desenhando.current) return
    desenhando.current = false
    if (temTraco.current && canvasRef.current) {
      aoMudar(canvasRef.current.toDataURL('image/png'))
    }
  }

  function limpar() {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    temTraco.current = false
    aoMudar(null)
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <label className="text-[13px] font-medium text-[var(--color-text-secondary)]">
          Assinatura do recebedor
          <span className="ml-0.5 text-[var(--color-danger)]">*</span>
        </label>
        {valor && (
          <Button variante="ghost" tamanho="sm" onClick={limpar} icone={<Eraser />} type="button">
            Limpar
          </Button>
        )}
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={iniciar}
        onPointerMove={mover}
        onPointerUp={encerrar}
        onPointerLeave={encerrar}
        className={cn(
          'mt-1.5 h-32 w-full cursor-crosshair rounded-lg border-2 bg-white touch-none',
          erro ? 'border-[var(--color-danger)]' : 'border-[var(--color-border-strong)]',
        )}
        aria-label="Área de assinatura — desenhe com o dedo ou o mouse"
      />

      {!valor && !erro && (
        <p className="mt-1 flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
          <FileImage className="size-3" aria-hidden="true" />
          Peça que o recebedor assine na área acima.
        </p>
      )}

      {erro && (
        <p role="alert" className="mt-1 text-xs text-[var(--color-danger-fg)]">
          {erro}
        </p>
      )}
    </div>
  )
}
