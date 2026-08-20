import L from 'leaflet'
import type { StatusOperacional } from '@/types'

/** Cor do marcador por estado operacional — a mesma semântica dos badges. */
const CORES: Record<StatusOperacional, string> = {
  em_transito: 'var(--verde-600)',
  parado: 'var(--grafite-500)',
  carregando: 'var(--ambar-600)',
  descarregando: 'var(--ambar-600)',
  offline: 'var(--alerta-600)',
  manutencao: 'var(--ameixa-600)',
}

/**
 * Marcador de caminhão.
 *
 * Um `divIcon` com SVG inline, e não um PNG: assim o marcador herda a cor do
 * status, gira conforme o rumo do veículo e continua nítido em telas retina.
 * A rotação vive num wrapper interno porque o Leaflet já usa `transform` no
 * elemento externo para posicionar — sobrescrevê-lo tiraria o marcador do lugar.
 */
export function iconeCaminhao(
  status: StatusOperacional,
  direcao = 0,
  selecionado = false,
): L.DivIcon {
  const cor = CORES[status]
  const tamanho = selecionado ? 44 : 36

  const html = `
    <div class="ft-marker" style="width:${tamanho}px;height:${tamanho}px">
      ${
        status === 'em_transito'
          ? `<span class="ft-marker-pulse" style="background:${cor}"></span>`
          : ''
      }
      <span class="ft-marker-corpo" style="background:${cor};${
        selecionado ? 'box-shadow:0 0 0 4px rgba(242,163,60,.3),0 6px 14px rgba(0,0,0,.3)' : ''
      }">
        <svg viewBox="0 0 24 24" width="${tamanho * 0.5}" height="${tamanho * 0.5}"
             style="transform:rotate(${direcao}deg);transition:transform .5s ease-in-out" fill="none"
             stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3.5 19 20l-7-4-7 4 7-16.5z"/>
        </svg>
      </span>
    </div>`

  return L.divIcon({
    html,
    className: 'ft-truck-marker',
    iconSize: [tamanho, tamanho],
    iconAnchor: [tamanho / 2, tamanho / 2],
    popupAnchor: [0, -tamanho / 2],
  })
}

/** Marcador de ponto fixo (origem, destino, parada). */
export function iconePonto(tipo: 'origem' | 'destino' | 'parada'): L.DivIcon {
  const cores = { origem: 'var(--verde-600)', destino: 'var(--alerta-600)', parada: 'var(--ambar-600)' }
  const cor = cores[tipo]

  return L.divIcon({
    html: `<span class="ft-marker-ponto" style="background:${cor}"></span>`,
    className: 'ft-truck-marker',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  })
}
