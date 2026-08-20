import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, Kanban, LayoutGrid, List, Plus, Route as RouteIcon, Search } from 'lucide-react'
import type { Rota, StatusRota } from '@/types'
import { cn } from '@/utils/cn'
import { STATUS_ROTA } from '@/utils/constants'
import { formatarData, formatarDistancia, formatarMoeda } from '@/utils/formatters'
import { relatoriosService } from '@/services/api/relatorios.service'
import { useDebounce } from '@/hooks/useDebounce'
import { useModal } from '@/hooks/useModal'
import { usePaginacao } from '@/hooks/usePaginacao'
import { useRotas, useRotasKanban } from '@/hooks/useRotas'
import { useFiltrosStore, type VisualizacaoRotas } from '@/store/filtrosStore'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Loading'
import { Pagination } from '@/components/ui/Table'
import { Tooltip } from '@/components/ui/Tooltip'
import { PageShell } from '@/components/layout/PageShell'
import { PermissionGate } from '@/components/auth/ProtectedRoute'
import { KanbanRotas } from '@/components/operacional/KanbanRotas'
import { OcorrenciaModal } from '@/components/operacional/OcorrenciaModal'
import { RotaCard } from '@/components/operacional/RotaCard'
import { RotaForm } from '@/components/operacional/RotaForm'
import { ProvaEntrega } from '@/components/operacional/ProvaEntrega'

const FILTROS_STATUS: Array<{ valor: StatusRota | 'todos'; rotulo: string }> = [
  { valor: 'todos', rotulo: 'Todas' },
  { valor: 'planejada', rotulo: 'Planejadas' },
  { valor: 'iniciada', rotulo: 'Em trânsito' },
  { valor: 'atrasada', rotulo: 'Atrasadas' },
  { valor: 'entregue', rotulo: 'Entregues' },
  { valor: 'cancelada', rotulo: 'Canceladas' },
]

const VISUALIZACOES: Array<{ valor: VisualizacaoRotas; rotulo: string; icone: typeof List }> = [
  { valor: 'lista', rotulo: 'Lista', icone: List },
  { valor: 'cards', rotulo: 'Cards', icone: LayoutGrid },
  { valor: 'kanban', rotulo: 'Kanban', icone: Kanban },
]

export default function Rotas() {
  const navigate = useNavigate()
  const filtros = useFiltrosStore((s) => s.rotas)
  const definirFiltro = useFiltrosStore((s) => s.definirFiltroRotas)
  const [busca, setBusca] = useState('')
  const buscaDebounced = useDebounce(busca)
  const paginacao = usePaginacao({ porPagina: 10, ordenarPor: 'dataSaida', ordem: 'desc' })

  const modalNova = useModal()
  const modalProva = useModal<Rota>()
  const modalOcorrencia = useModal<Rota>()

  const ehKanban = filtros.visualizacao === 'kanban'

  const params = useMemo(
    () => ({ status: filtros.status, busca: buscaDebounced, ...paginacao.params }),
    [filtros.status, buscaDebounced, paginacao.params],
  )

  const listaQuery = useRotas(params)
  const kanbanQuery = useRotasKanban({ status: filtros.status, busca: buscaDebounced })

  const carregando = ehKanban ? kanbanQuery.isLoading : listaQuery.isLoading
  const rotas = ehKanban ? (kanbanQuery.data ?? []) : (listaQuery.data?.dados ?? [])

  function abrirDetalhe(rota: Rota) {
    // Entregue já tem comprovante; em curso, a ação natural é comprovar
    if (rota.status === 'iniciada' || rota.status === 'atrasada') {
      modalProva.abrir(rota)
      return
    }
    navigate(`/operacional/rastreamento?veiculo=${rota.veiculo.id}`)
  }

  function exportar() {
    relatoriosService.exportar(
      'rotas',
      [
        { chave: 'numero', rotulo: 'CT-e' },
        { chave: 'origem', rotulo: 'Origem' },
        { chave: 'destino', rotulo: 'Destino' },
        { chave: 'motorista', rotulo: 'Motorista' },
        { chave: 'veiculo', rotulo: 'Veículo' },
        { chave: 'status', rotulo: 'Status' },
        { chave: 'distancia', rotulo: 'Distância (km)' },
        { chave: 'valorFrete', rotulo: 'Frete', formato: 'moeda' },
        { chave: 'dataSaida', rotulo: 'Saída', formato: 'data' },
      ],
      rotas.map((r) => ({
        numero: r.numero,
        origem: `${r.origem.cidade}/${r.origem.estado}`,
        destino: `${r.destino.cidade}/${r.destino.estado}`,
        motorista: r.motorista.nome,
        veiculo: r.veiculo.placa,
        status: STATUS_ROTA[r.status].rotulo,
        distancia: r.distanciaTotal,
        valorFrete: r.valorFrete,
        dataSaida: r.dataSaida,
      })),
    )
  }

  const resumo = useMemo(() => {
    const total = rotas.reduce((acc, r) => acc + r.valorFrete, 0)
    const km = rotas.reduce((acc, r) => acc + r.distanciaTotal, 0)
    return { total, km }
  }, [rotas])

  return (
    <PageShell
      titulo="Rotas & Cargas"
      descricao="Todas as viagens da operação, do planejamento à comprovação de entrega."
      acoes={
        <>
          <Button variante="secondary" icone={<Download />} onClick={exportar} disabled={rotas.length === 0}>
            Exportar
          </Button>
          <PermissionGate permissao="rotas:criar">
            <Button icone={<Plus />} onClick={() => modalNova.abrir()}>
              Nova rota
            </Button>
          </PermissionGate>
        </>
      }
    >
      {/* Filtros */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value)
            paginacao.resetar()
          }}
          placeholder="CT-e, cidade, motorista ou cliente"
          icone={<Search />}
          tamanho="sm"
          larguraTotal={false}
          className="w-full sm:w-72"
          aria-label="Buscar rotas"
        />

        <div className="scrollbar-slim flex overflow-x-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5">
          {FILTROS_STATUS.map((f) => (
            <button
              key={f.valor}
              type="button"
              onClick={() => {
                definirFiltro({ status: f.valor })
                paginacao.resetar()
              }}
              aria-pressed={filtros.status === f.valor}
              className={cn(
                'whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                filtros.status === f.valor
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-fg)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]',
              )}
            >
              {f.rotulo}
            </button>
          ))}
        </div>

        <div className="ml-auto flex rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5">
          {VISUALIZACOES.map(({ valor, rotulo, icone: Icone }) => (
            <Tooltip key={valor} conteudo={`Visualização em ${rotulo.toLowerCase()}`}>
              <button
                type="button"
                onClick={() => definirFiltro({ visualizacao: valor })}
                aria-pressed={filtros.visualizacao === valor}
                aria-label={`Visualização em ${rotulo}`}
                className={cn(
                  'rounded-md p-1.5 transition-colors',
                  filtros.visualizacao === valor
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-fg)]'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]',
                )}
              >
                <Icone className="size-4" />
              </button>
            </Tooltip>
          ))}
        </div>
      </div>

      {/* Resumo do recorte atual */}
      {!carregando && rotas.length > 0 && (
        <p className="mb-3 text-[13px] text-[var(--color-text-secondary)]">
          <span className="tabular font-medium text-[var(--color-text)]">{rotas.length}</span>{' '}
          {ehKanban ? 'rotas no quadro' : 'nesta página'} ·{' '}
          <span className="tabular font-medium text-[var(--color-success-fg)]">
            {formatarMoeda(resumo.total)}
          </span>{' '}
          em fretes · <span className="tabular">{formatarDistancia(resumo.km)}</span>
        </p>
      )}

      {carregando && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      )}

      {!carregando && rotas.length === 0 && (
        <EmptyState
          icone={<RouteIcon />}
          titulo="Nenhuma rota encontrada"
          descricao={
            busca || filtros.status !== 'todos'
              ? 'Nenhuma rota corresponde aos filtros atuais. Tente ampliar a busca.'
              : 'Cadastre a primeira rota para começar a acompanhar a operação.'
          }
          acao={
            <PermissionGate permissao="rotas:criar">
              <Button icone={<Plus />} onClick={() => modalNova.abrir()}>
                Nova rota
              </Button>
            </PermissionGate>
          }
          className="rounded-xl border border-[var(--color-border)] bg-[var(--card-bg)]"
        />
      )}

      {!carregando && rotas.length > 0 && (
        <>
          {filtros.visualizacao === 'kanban' && (
            <>
              <p className="mb-2 text-xs text-[var(--color-text-muted)]">
                Arraste um card entre colunas para mudar o status da rota.
              </p>
              <KanbanRotas rotas={rotas} aoAbrir={abrirDetalhe} />
            </>
          )}

          {filtros.visualizacao === 'cards' && (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              {rotas.map((rota) => (
                <RotaCard
                  key={rota.id}
                  rota={rota}
                  aoAbrir={abrirDetalhe}
                  aoRastrear={() => navigate('/operacional/rastreamento')}
                  aoRegistrarOcorrencia={modalOcorrencia.abrir}
                />
              ))}
            </div>
          )}

          {filtros.visualizacao === 'lista' && (
            <div className="space-y-2.5">
              {rotas.map((rota) => (
                <RotaCard
                  key={rota.id}
                  rota={rota}
                  aoAbrir={abrirDetalhe}
                  aoRastrear={() => navigate('/operacional/rastreamento')}
                  aoRegistrarOcorrencia={modalOcorrencia.abrir}
                />
              ))}
            </div>
          )}

          {!ehKanban && listaQuery.data && (
            <Pagination
              pagina={listaQuery.data.pagina}
              totalPaginas={listaQuery.data.totalPaginas}
              total={listaQuery.data.total}
              porPagina={listaQuery.data.porPagina}
              aoMudarPagina={paginacao.irPara}
              aoMudarPorPagina={paginacao.definirPorPagina}
            />
          )}
        </>
      )}

      {/* Legenda de status — a cor dos badges sozinha não ensina o vocabulário */}
      <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-text-muted)]">
        {(Object.keys(STATUS_ROTA) as StatusRota[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <Badge tom={STATUS_ROTA[s].tom} tamanho="sm" ponto>
              {STATUS_ROTA[s].rotulo}
            </Badge>
            <span>
              {s === 'planejada' && 'aguardando início'}
              {s === 'iniciada' && 'veículo em movimento'}
              {s === 'atrasada' && 'prazo estourado'}
              {s === 'entregue' && 'com comprovante'}
              {s === 'cancelada' && 'não executada'}
            </span>
          </span>
        ))}
        <span className="ml-auto">Atualizado em {formatarData(new Date())}</span>
      </div>

      <RotaForm aberto={modalNova.aberto} aoFechar={modalNova.fechar} />
      <ProvaEntrega rota={modalProva.dados} aberto={modalProva.aberto} aoFechar={modalProva.fechar} />
      <OcorrenciaModal
        rota={modalOcorrencia.dados}
        aberto={modalOcorrencia.aberto}
        aoFechar={modalOcorrencia.fechar}
      />
    </PageShell>
  )
}
