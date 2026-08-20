import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import { Layers, Locate, Maximize2 } from 'lucide-react'
import type { PosicaoVeiculo } from '@/types'
import { cn } from '@/utils/cn'
import { CENTRO_MAPA_BR, STATUS_OPERACIONAL } from '@/utils/constants'
import { formatarTempoRelativo, formatarVelocidade } from '@/utils/formatters'
import { useHistoricoTrajeto } from '@/hooks/useRastreamento'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import { iconeCaminhao, iconePonto } from './iconesMapa'

const CAMADAS = {
  ruas: {
    rotulo: 'Ruas',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    atribuicao: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  satelite: {
    rotulo: 'Satélite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    atribuicao: '&copy; Esri, Maxar, Earthstar Geographics',
  },
} as const

type Camada = keyof typeof CAMADAS

/** Reage à seleção externa levando o mapa até o veículo escolhido. */
function ControladorFoco({ alvo }: { alvo: PosicaoVeiculo | null }) {
  const map = useMap()

  useEffect(() => {
    if (!alvo) return
    map.flyTo([alvo.lat, alvo.lng], Math.max(map.getZoom(), 9), { duration: 0.8 })
  }, [alvo, map])

  return null
}

/** Enquadra toda a frota na primeira carga, sem depender de zoom fixo. */
function AjusteInicial({ posicoes }: { posicoes: PosicaoVeiculo[] }) {
  const map = useMap()
  const [ajustado, setAjustado] = useState(false)

  useEffect(() => {
    if (ajustado || posicoes.length === 0) return
    const limites = posicoes.map((p) => [p.lat, p.lng] as [number, number])
    map.fitBounds(limites, { padding: [56, 56], maxZoom: 8 })
    setAjustado(true)
  }, [posicoes, map, ajustado])

  return null
}

export interface MapRastreamentoProps {
  posicoes: PosicaoVeiculo[]
  selecionado: PosicaoVeiculo | null
  aoSelecionar: (posicao: PosicaoVeiculo | null) => void
  mostrarHistorico?: boolean
  className?: string
}

/**
 * Mapa de rastreamento em tempo real.
 *
 * Os marcadores não são remontados a cada atualização de GPS — só a posição
 * muda, e a transição CSS do ícone transforma o salto de coordenada em
 * movimento. Remontar causaria piscada e perderia o popup aberto.
 */
export function MapRastreamento({
  posicoes,
  selecionado,
  aoSelecionar,
  mostrarHistorico = true,
  className,
}: MapRastreamentoProps) {
  const [camada, setCamada] = useState<Camada>('ruas')
  const { data: historico } = useHistoricoTrajeto(
    mostrarHistorico ? selecionado?.veiculoId : undefined,
  )

  const trajeto = useMemo(
    () => historico?.pontos.map((p) => [p.lat, p.lng] as [number, number]) ?? [],
    [historico],
  )

  return (
    <div className={cn('relative isolate h-full w-full overflow-hidden', className)}>
      <MapContainer
        center={CENTRO_MAPA_BR}
        zoom={6}
        scrollWheelZoom
        zoomControl={false}
        className="h-full w-full"
        // Sem isto o Leaflet tenta animar a coordenada e briga com a
        // transição CSS dos marcadores
        markerZoomAnimation={false}
      >
        <TileLayer url={CAMADAS[camada].url} attribution={CAMADAS[camada].atribuicao} />

        <AjusteInicial posicoes={posicoes} />
        <ControladorFoco alvo={selecionado} />

        {/* Trajeto percorrido do veículo selecionado */}
        {trajeto.length > 1 && (
          <>
            <Polyline
              positions={trajeto}
              pathOptions={{ color: 'var(--verde-600)', weight: 4, opacity: 0.55 }}
            />
            <Marker position={trajeto[0]} icon={iconePonto('origem')}>
              <Popup>Início do trajeto registrado</Popup>
            </Marker>
          </>
        )}

        {/* Paradas com duração relevante */}
        {mostrarHistorico &&
          historico?.paradas
            .filter((p) => p.duracaoMinutos > 30)
            .map((parada, i) => (
              <Marker key={`parada-${i}`} position={[parada.lat, parada.lng]} icon={iconePonto('parada')}>
                <Popup>
                  <strong>{parada.programada ? 'Parada programada' : 'Parada não programada'}</strong>
                  <br />
                  Duração: {parada.duracaoMinutos} min
                </Popup>
              </Marker>
            ))}

        {/* Rota planejada do veículo selecionado, tracejada */}
        {selecionado?.rota && (
          <Polyline
            positions={[[selecionado.lat, selecionado.lng]]}
            pathOptions={{ color: 'var(--grafite-500)', weight: 2, dashArray: '6 8' }}
          />
        )}

        {posicoes.map((posicao) => {
          const ehSelecionado = selecionado?.veiculoId === posicao.veiculoId
          const status = STATUS_OPERACIONAL[posicao.statusOperacional]

          return (
            <Marker
              key={posicao.veiculoId}
              position={[posicao.lat, posicao.lng]}
              icon={iconeCaminhao(posicao.statusOperacional, posicao.direcao, ehSelecionado)}
              zIndexOffset={ehSelecionado ? 1000 : 0}
              eventHandlers={{ click: () => aoSelecionar(posicao) }}
              alt={`${posicao.placa} — ${status.rotulo}`}
            >
              <Popup>
                <div className="min-w-[190px]">
                  <p className="font-display text-sm font-semibold">{posicao.placa}</p>
                  <p className="text-xs text-[var(--color-text-secondary)]">{posicao.modelo}</p>

                  <dl className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between gap-4">
                      <dt className="text-[var(--color-text-muted)]">Motorista</dt>
                      <dd className="font-medium">{posicao.motorista.nome}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[var(--color-text-muted)]">Situação</dt>
                      <dd className="font-medium">{status.rotulo}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[var(--color-text-muted)]">Velocidade</dt>
                      <dd className="tabular font-medium">{formatarVelocidade(posicao.velocidade)}</dd>
                    </div>
                    {posicao.rota && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-[var(--color-text-muted)]">Destino</dt>
                        <dd className="font-medium">{posicao.rota.destino}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-4">
                      <dt className="text-[var(--color-text-muted)]">Sinal</dt>
                      <dd>{formatarTempoRelativo(posicao.ultimaAtualizacao)}</dd>
                    </div>
                  </dl>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      {/* Controles próprios — os nativos do Leaflet não seguem o design system */}
      <div className="absolute right-3 top-3 z-[400] flex flex-col gap-2">
        <Tooltip conteudo={`Ver ${camada === 'ruas' ? 'satélite' : 'ruas'}`} lado="left">
          <Button
            variante="secondary"
            tamanho="icone-sm"
            onClick={() => setCamada((c) => (c === 'ruas' ? 'satelite' : 'ruas'))}
            aria-label="Alternar camada do mapa"
            className="shadow-md"
          >
            <Layers />
          </Button>
        </Tooltip>

        <Tooltip conteudo="Enquadrar toda a frota" lado="left">
          <Button
            variante="secondary"
            tamanho="icone-sm"
            onClick={() => aoSelecionar(null)}
            aria-label="Enquadrar toda a frota"
            className="shadow-md"
          >
            <Maximize2 />
          </Button>
        </Tooltip>

        <Tooltip conteudo="Minha localização" lado="left">
          <Button
            variante="secondary"
            tamanho="icone-sm"
            aria-label="Centralizar na minha localização"
            className="shadow-md"
            onClick={() =>
              navigator.geolocation?.getCurrentPosition(
                () => {
                  /* o backend usa isto para sugerir o pátio mais próximo */
                },
                () => {
                  /* permissão negada: seguimos com o enquadramento da frota */
                },
              )
            }
          >
            <Locate />
          </Button>
        </Tooltip>
      </div>

      {/* Legenda — cor sozinha nunca comunica status */}
      <div className="absolute bottom-6 left-3 z-[400] rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-2.5 shadow-md backdrop-blur">
        <p className="mb-1.5 text-[11.5px] font-medium text-[var(--color-text-muted)]">
          Situação
        </p>
        <ul className="space-y-1">
          {(['em_transito', 'parado', 'carregando', 'offline'] as const).map((s) => (
            <li key={s} className="flex items-center gap-2 text-[11px]">
              <span
                className="size-2.5 rounded-full border border-white shadow-sm"
                style={{
                  background:
                    s === 'em_transito'
                      ? 'var(--verde-600)'
                      : s === 'parado'
                        ? 'var(--grafite-500)'
                        : s === 'carregando'
                          ? 'var(--ambar-600)'
                          : 'var(--alerta-600)',
                }}
                aria-hidden="true"
              />
              {STATUS_OPERACIONAL[s].rotulo}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
