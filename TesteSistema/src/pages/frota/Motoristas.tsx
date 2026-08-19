import { useMemo, useState } from 'react'
import { Download, IdCard, Plus, Search, Star } from 'lucide-react'
import type { Motorista, StatusMotorista } from '@/types'
import { cn } from '@/utils/cn'
import { LIMITES, STATUS_MOTORISTA, TIPOS_CONTRATO } from '@/utils/constants'
import { formatarData, formatarMoeda, formatarNumero, mascararCPF, mascararTelefone } from '@/utils/formatters'
import { relatoriosService } from '@/services/api/relatorios.service'
import { useDebounce } from '@/hooks/useDebounce'
import { useModal } from '@/hooks/useModal'
import { useMotoristas } from '@/hooks/useMotoristas'
import { usePaginacao } from '@/hooks/usePaginacao'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { Pagination, Table, type Coluna } from '@/components/ui/Table'
import { Tooltip } from '@/components/ui/Tooltip'
import { PageShell } from '@/components/layout/PageShell'
import { PermissionGate } from '@/components/auth/ProtectedRoute'
import { MotoristaForm } from '@/components/frota/MotoristaForm'

/** Dias até o vencimento da CNH; negativo significa já vencida. */
function diasAteVencimento(iso: string): number {
  return Math.ceil((+new Date(iso) - Date.now()) / 86400000)
}

export default function Motoristas() {
  const [status, setStatus] = useState<StatusMotorista | 'todos'>('todos')
  const [contrato, setContrato] = useState('todos')
  const [busca, setBusca] = useState('')
  const buscaDebounced = useDebounce(busca)
  const paginacao = usePaginacao({ ordenarPor: 'nome' })
  const modalForm = useModal<Motorista>()

  const params = useMemo(
    () => ({ status, tipoContrato: contrato, busca: buscaDebounced, ...paginacao.params }),
    [status, contrato, buscaDebounced, paginacao.params],
  )

  const { data, isLoading } = useMotoristas(params)

  const colunas: Array<Coluna<Motorista>> = [
    {
      chave: 'nome',
      rotulo: 'Motorista',
      ordenavel: true,
      render: (m) => (
        <div className="flex items-center gap-2.5">
          <Avatar nome={m.nome} url={m.fotoUrl || undefined} tamanho="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium">{m.nome}</p>
            <p className="mono text-xs text-[var(--color-text-secondary)]">{mascararCPF(m.cpf)}</p>
          </div>
        </div>
      ),
    },
    {
      chave: 'cnh',
      rotulo: 'CNH',
      campoOrdenacao: 'cnh.vencimento',
      ordenavel: true,
      render: (m) => {
        const dias = diasAteVencimento(m.cnh.vencimento)
        const critico = dias <= 0
        const alerta = dias > 0 && dias <= LIMITES.documentoVencendoDias

        return (
          <div>
            <span className="text-[13px] font-medium">Cat. {m.cnh.categoria}</span>
            <p
              className={cn(
                'tabular text-xs',
                critico
                  ? 'font-medium text-[var(--color-danger-fg)]'
                  : alerta
                    ? 'font-medium text-[var(--color-warning-fg)]'
                    : 'text-[var(--color-text-secondary)]',
              )}
            >
              {formatarData(m.cnh.vencimento)}
              {critico && ' · vencida'}
              {alerta && ` · ${dias}d`}
            </p>
          </div>
        )
      },
    },
    {
      chave: 'telefone',
      rotulo: 'Contato',
      ocultarMobile: true,
      render: (m) => (
        <div className="text-[13px]">
          <p className="tabular">{mascararTelefone(m.telefone)}</p>
          <p className="truncate text-xs text-[var(--color-text-secondary)]">{m.email}</p>
        </div>
      ),
    },
    {
      chave: 'kmMes',
      rotulo: 'KM / mês',
      ordenavel: true,
      alinhamento: 'right',
      render: (m) => <span className="tabular">{formatarNumero(m.kmMes)}</span>,
    },
    {
      chave: 'rating',
      rotulo: 'Avaliação',
      ordenavel: true,
      alinhamento: 'right',
      render: (m) => (
        <span className="inline-flex items-center gap-1">
          <Star
            className="size-3.5 fill-[var(--color-warning)] text-[var(--color-warning)]"
            aria-hidden="true"
          />
          <span className="tabular">{m.rating.toFixed(1)}</span>
        </span>
      ),
    },
    {
      chave: 'infracoes',
      rotulo: 'Infrações',
      alinhamento: 'center',
      ocultarMobile: true,
      render: (m) =>
        m.historicoInfracoes.length === 0 ? (
          <span className="text-[13px] text-[var(--color-text-muted)]">—</span>
        ) : (
          <Tooltip
            conteudo={m.historicoInfracoes
              .map((i) => `${formatarData(i.data)} — ${i.descricao}`)
              .join(' · ')}
          >
            <Badge tom="warning" tamanho="sm">
              {m.historicoInfracoes.length}
            </Badge>
          </Tooltip>
        ),
    },
    {
      chave: 'tipoContrato',
      rotulo: 'Regime',
      ocultarMobile: true,
      render: (m) => (
        <div className="text-[13px]">
          <p>{m.tipoContrato}</p>
          <p className="tabular text-xs text-[var(--color-text-secondary)]">
            {formatarMoeda(m.salarioBase)}
          </p>
        </div>
      ),
    },
    {
      chave: 'status',
      rotulo: 'Situação',
      ordenavel: true,
      render: (m) => {
        const s = STATUS_MOTORISTA[m.status]
        return (
          <Badge tom={s.tom} tamanho="sm" ponto>
            {s.rotulo}
          </Badge>
        )
      },
    },
  ]

  const cnhsVencendo = (data?.dados ?? []).filter((m) => {
    const dias = diasAteVencimento(m.cnh.vencimento)
    return m.status === 'ativo' && dias <= LIMITES.documentoVencendoDias
  }).length

  function exportar() {
    relatoriosService.exportar(
      'motoristas',
      [
        { chave: 'nome', rotulo: 'Nome' },
        { chave: 'cpf', rotulo: 'CPF' },
        { chave: 'categoria', rotulo: 'Categoria CNH' },
        { chave: 'vencimento', rotulo: 'Vencimento CNH', formato: 'data' },
        { chave: 'telefone', rotulo: 'Telefone' },
        { chave: 'tipoContrato', rotulo: 'Regime' },
        { chave: 'salarioBase', rotulo: 'Salário base', formato: 'moeda' },
        { chave: 'kmMes', rotulo: 'KM no mês' },
        { chave: 'rating', rotulo: 'Avaliação' },
        { chave: 'status', rotulo: 'Situação' },
      ],
      (data?.dados ?? []).map((m) => ({
        nome: m.nome,
        cpf: mascararCPF(m.cpf),
        categoria: m.cnh.categoria,
        vencimento: m.cnh.vencimento,
        telefone: mascararTelefone(m.telefone),
        tipoContrato: m.tipoContrato,
        salarioBase: m.salarioBase,
        kmMes: m.kmMes,
        rating: m.rating.toFixed(1),
        status: STATUS_MOTORISTA[m.status].rotulo,
      })),
    )
  }

  return (
    <PageShell
      titulo="Motoristas"
      descricao="Equipe de condução: habilitação, desempenho e situação contratual."
      acoes={
        <>
          <Button variante="secondary" icone={<Download />} onClick={exportar}>
            Exportar
          </Button>
          <PermissionGate permissao="motoristas:criar">
            <Button icone={<Plus />} onClick={() => modalForm.abrir()}>
              Novo motorista
            </Button>
          </PermissionGate>
        </>
      }
    >
      {cnhsVencendo > 0 && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-lg bg-[var(--color-warning-subtle)] p-3 text-[13px] text-[var(--color-warning-fg)]"
        >
          <IdCard className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>{cnhsVencendo}</strong>{' '}
            {cnhsVencendo === 1 ? 'motorista ativo tem CNH vencendo' : 'motoristas ativos têm CNH vencendo'}{' '}
            nos próximos {LIMITES.documentoVencendoDias} dias. Um motorista com CNH vencida não pode
            ser escalado.
          </span>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value)
            paginacao.resetar()
          }}
          placeholder="Nome, CPF ou e-mail"
          icone={<Search />}
          tamanho="sm"
          larguraTotal={false}
          className="w-full sm:w-64"
          aria-label="Buscar motoristas"
        />

        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as StatusMotorista | 'todos')
            paginacao.resetar()
          }}
          opcoes={[
            { valor: 'todos', rotulo: 'Todas as situações' },
            ...Object.values(STATUS_MOTORISTA).map((s) => ({ valor: s.valor, rotulo: s.rotulo })),
          ]}
          className="h-8 w-auto text-[13px]"
          aria-label="Filtrar por situação"
        />

        <Select
          value={contrato}
          onChange={(e) => {
            setContrato(e.target.value)
            paginacao.resetar()
          }}
          opcoes={[
            { valor: 'todos', rotulo: 'Todos os regimes' },
            ...TIPOS_CONTRATO.map((t) => ({ valor: t, rotulo: t })),
          ]}
          className="h-8 w-auto text-[13px]"
          aria-label="Filtrar por regime de contrato"
        />
      </div>

      <Table
        colunas={colunas}
        dados={data?.dados ?? []}
        chaveItem={(m) => m.id}
        carregando={isLoading}
        aoClicarLinha={modalForm.abrir}
        ordenarPor={paginacao.ordenarPor}
        ordem={paginacao.ordem}
        aoOrdenar={paginacao.ordenar}
        vazioTitulo="Nenhum motorista encontrado"
        vazioDescricao="Ajuste os filtros ou cadastre o primeiro motorista da equipe."
      />

      {data && data.total > 0 && (
        <Pagination
          pagina={data.pagina}
          totalPaginas={data.totalPaginas}
          total={data.total}
          porPagina={data.porPagina}
          aoMudarPagina={paginacao.irPara}
          aoMudarPorPagina={paginacao.definirPorPagina}
        />
      )}

      <MotoristaForm
        motorista={modalForm.dados}
        aberto={modalForm.aberto}
        aoFechar={modalForm.fechar}
      />
    </PageShell>
  )
}
