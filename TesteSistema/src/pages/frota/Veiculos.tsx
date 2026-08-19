import { useMemo, useState } from 'react'
import { Download, Plus, Search, Truck } from 'lucide-react'
import type { StatusVeiculo, Veiculo } from '@/types'
import { cn } from '@/utils/cn'
import { STATUS_VEICULO, TIPOS_CARGA } from '@/utils/constants'
import {
  formatarConsumo,
  formatarData,
  formatarNumero,
  formatarPeso,
  mascararPlaca,
} from '@/utils/formatters'
import { relatoriosService } from '@/services/api/relatorios.service'
import { useDebounce } from '@/hooks/useDebounce'
import { useModal } from '@/hooks/useModal'
import { usePaginacao } from '@/hooks/usePaginacao'
import { useVeiculos } from '@/hooks/useVeiculos'
import { useFiltrosStore } from '@/store/filtrosStore'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { Pagination, Table, type Coluna } from '@/components/ui/Table'
import { PageShell } from '@/components/layout/PageShell'
import { PermissionGate } from '@/components/auth/ProtectedRoute'
import { VeiculoForm } from '@/components/frota/VeiculoForm'
import { VeiculoDetalhe } from '@/components/frota/VeiculoDetalhe'

export default function Veiculos() {
  const filtros = useFiltrosStore((s) => s.veiculos)
  const definirFiltro = useFiltrosStore((s) => s.definirFiltroVeiculos)
  const [busca, setBusca] = useState('')
  const buscaDebounced = useDebounce(busca)
  const paginacao = usePaginacao({ ordenarPor: 'placa' })

  const modalForm = useModal<Veiculo>()
  const modalDetalhe = useModal<Veiculo>()

  const params = useMemo(
    () => ({
      status: filtros.status,
      tipoCarga: filtros.tipoCarga,
      busca: buscaDebounced,
      ...paginacao.params,
    }),
    [filtros.status, filtros.tipoCarga, buscaDebounced, paginacao.params],
  )

  const { data, isLoading } = useVeiculos(params)

  const colunas: Array<Coluna<Veiculo>> = [
    {
      chave: 'placa',
      rotulo: 'Placa',
      ordenavel: true,
      render: (v) => (
        <div>
          <span className="mono font-semibold">{mascararPlaca(v.placa)}</span>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {v.marca} {v.modelo}
          </p>
        </div>
      ),
    },
    {
      chave: 'ano',
      rotulo: 'Ano',
      ordenavel: true,
      alinhamento: 'right',
      ocultarMobile: true,
      render: (v) => <span className="tabular">{v.ano}</span>,
    },
    {
      chave: 'tipoCarga',
      rotulo: 'Tipo de carga',
      ocultarMobile: true,
      render: (v) => {
        const tipo = TIPOS_CARGA.find((t) => t.valor === v.tipoCarga)
        return (
          <span className="whitespace-nowrap">
            <span aria-hidden="true">{tipo?.icone} </span>
            {tipo?.rotulo}
          </span>
        )
      },
    },
    {
      chave: 'capacidadeCarga',
      rotulo: 'Capacidade',
      ordenavel: true,
      alinhamento: 'right',
      ocultarMobile: true,
      render: (v) => <span className="tabular">{formatarPeso(v.capacidadeCarga)}</span>,
    },
    {
      chave: 'odometro',
      rotulo: 'Odômetro',
      ordenavel: true,
      alinhamento: 'right',
      render: (v) => <span className="tabular">{formatarNumero(v.odometro)} km</span>,
    },
    {
      chave: 'consumoMedio',
      rotulo: 'Consumo',
      ordenavel: true,
      alinhamento: 'right',
      ocultarMobile: true,
      render: (v) => (
        <span className={cn('tabular', v.consumoMedio > 40 && 'text-[var(--color-warning-fg)]')}>
          {v.consumoMedio > 0 ? formatarConsumo(v.consumoMedio) : '—'}
        </span>
      ),
    },
    {
      chave: 'ipvaVencimento',
      rotulo: 'IPVA',
      ordenavel: true,
      ocultarMobile: true,
      render: (v) => {
        const vencido = new Date(v.ipvaVencimento) < new Date()
        return (
          <span className={cn('tabular text-[13px]', vencido && 'font-medium text-[var(--color-danger-fg)]')}>
            {formatarData(v.ipvaVencimento)}
            {vencido && <span className="sr-only"> (vencido)</span>}
          </span>
        )
      },
    },
    {
      chave: 'status',
      rotulo: 'Status',
      ordenavel: true,
      render: (v) => {
        const status = STATUS_VEICULO[v.status]
        return (
          <Badge tom={status.tom} tamanho="sm" ponto pulsante={v.status === 'ativo'}>
            {status.rotulo}
          </Badge>
        )
      },
    },
  ]

  function exportar() {
    relatoriosService.exportar(
      'frota-veiculos',
      [
        { chave: 'placa', rotulo: 'Placa' },
        { chave: 'marca', rotulo: 'Marca' },
        { chave: 'modelo', rotulo: 'Modelo' },
        { chave: 'ano', rotulo: 'Ano' },
        { chave: 'tipoCarga', rotulo: 'Tipo de carga' },
        { chave: 'capacidadeCarga', rotulo: 'Capacidade (kg)' },
        { chave: 'odometro', rotulo: 'Odômetro (km)' },
        { chave: 'renavam', rotulo: 'RENAVAM' },
        { chave: 'status', rotulo: 'Status' },
      ],
      data?.dados ?? [],
    )
  }

  return (
    <PageShell
      titulo="Veículos"
      descricao="Cadastro, documentação e situação operacional de cada caminhão da frota."
      acoes={
        <>
          <Button variante="secondary" icone={<Download />} onClick={exportar}>
            Exportar
          </Button>
          <PermissionGate permissao="frota:criar">
            <Button icone={<Plus />} onClick={() => modalForm.abrir()}>
              Novo veículo
            </Button>
          </PermissionGate>
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value)
            paginacao.resetar()
          }}
          placeholder="Placa, marca ou modelo"
          icone={<Search />}
          tamanho="sm"
          larguraTotal={false}
          className="w-full sm:w-64"
          aria-label="Buscar veículos"
        />

        <Select
          value={filtros.status}
          onChange={(e) => {
            definirFiltro({ status: e.target.value as StatusVeiculo | 'todos' })
            paginacao.resetar()
          }}
          opcoes={[
            { valor: 'todos', rotulo: 'Todos os status' },
            ...Object.values(STATUS_VEICULO).map((s) => ({ valor: s.valor, rotulo: s.rotulo })),
          ]}
          className="h-8 w-auto text-[13px]"
          aria-label="Filtrar por status"
        />

        <Select
          value={filtros.tipoCarga}
          onChange={(e) => {
            definirFiltro({ tipoCarga: e.target.value })
            paginacao.resetar()
          }}
          opcoes={[
            { valor: 'todos', rotulo: 'Todos os tipos' },
            ...TIPOS_CARGA.map((t) => ({ valor: t.valor, rotulo: t.rotulo })),
          ]}
          className="h-8 w-auto text-[13px]"
          aria-label="Filtrar por tipo de carga"
        />
      </div>

      <Table
        colunas={colunas}
        dados={data?.dados ?? []}
        chaveItem={(v) => v.id}
        carregando={isLoading}
        aoClicarLinha={modalDetalhe.abrir}
        ordenarPor={paginacao.ordenarPor}
        ordem={paginacao.ordem}
        aoOrdenar={paginacao.ordenar}
        vazioTitulo="Nenhum veículo encontrado"
        vazioDescricao="Ajuste os filtros ou cadastre o primeiro caminhão da frota."
        vazioAcao={
          <PermissionGate permissao="frota:criar">
            <Button icone={<Plus />} onClick={() => modalForm.abrir()}>
              Novo veículo
            </Button>
          </PermissionGate>
        }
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

      <p className="mt-4 flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
        <Truck className="size-3.5" aria-hidden="true" />
        Consumo em destaque indica média acima de 40 L/100 km — vale checar manutenção ou condução.
      </p>

      <VeiculoForm veiculo={modalForm.dados} aberto={modalForm.aberto} aoFechar={modalForm.fechar} />
      <VeiculoDetalhe
        veiculo={modalDetalhe.dados}
        aberto={modalDetalhe.aberto}
        aoFechar={modalDetalhe.fechar}
        aoEditar={(v) => {
          modalDetalhe.fechar()
          setTimeout(() => modalForm.abrir(v), 260)
        }}
      />
    </PageShell>
  )
}
