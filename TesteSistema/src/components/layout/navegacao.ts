import {
  BarChart3,
  Fuel,
  LayoutDashboard,
  MapPin,
  Route,
  Settings,
  Truck,
  Users,
  Wrench,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface ItemNavegacao {
  rotulo: string
  href: string
  icone: LucideIcon
  /** Permissão exigida para o item aparecer. */
  permissao: string
  /** Marca a rota exata — sem isso "/dashboard" ficaria ativo em toda a app. */
  exata?: boolean
}

export interface GrupoNavegacao {
  titulo: string
  itens: ItemNavegacao[]
}

export const NAVEGACAO: GrupoNavegacao[] = [
  {
    titulo: 'Visão geral',
    itens: [
      {
        rotulo: 'Dashboard',
        href: '/dashboard',
        icone: LayoutDashboard,
        permissao: 'dashboard:ler',
        exata: true,
      },
    ],
  },
  {
    titulo: 'Operacional',
    itens: [
      { rotulo: 'Rastreamento', href: '/operacional/rastreamento', icone: MapPin, permissao: 'rastreamento:ler' },
      { rotulo: 'Rotas & Cargas', href: '/operacional/rotas', icone: Route, permissao: 'rotas:ler' },
    ],
  },
  {
    titulo: 'Frota',
    itens: [
      { rotulo: 'Veículos', href: '/frota/veiculos', icone: Truck, permissao: 'frota:ler' },
      { rotulo: 'Motoristas', href: '/frota/motoristas', icone: Users, permissao: 'motoristas:ler' },
      { rotulo: 'Manutenção', href: '/manutencao', icone: Wrench, permissao: 'manutencao:ler' },
    ],
  },
  {
    titulo: 'Financeiro',
    itens: [
      { rotulo: 'Despesas', href: '/financeiro', icone: Fuel, permissao: 'despesas:ler' },
      { rotulo: 'Relatórios', href: '/financeiro/relatorios', icone: BarChart3, permissao: 'relatorios:ler' },
    ],
  },
  {
    titulo: 'Sistema',
    itens: [
      { rotulo: 'Configurações', href: '/configuracao', icone: Settings, permissao: 'configuracao:ler' },
    ],
  },
]

/** Cinco destinos para a barra inferior do mobile — mais que isso vira alvo pequeno demais. */
export const NAVEGACAO_MOBILE: ItemNavegacao[] = [
  { rotulo: 'Início', href: '/dashboard', icone: LayoutDashboard, permissao: 'dashboard:ler', exata: true },
  { rotulo: 'Mapa', href: '/operacional/rastreamento', icone: MapPin, permissao: 'rastreamento:ler' },
  { rotulo: 'Rotas', href: '/operacional/rotas', icone: Route, permissao: 'rotas:ler' },
  { rotulo: 'Frota', href: '/frota/veiculos', icone: Truck, permissao: 'frota:ler' },
  { rotulo: 'Financeiro', href: '/financeiro', icone: Fuel, permissao: 'despesas:ler' },
]
