import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { MainLayout } from '@/components/layout/MainLayout'
import { LoadingFallback } from '@/components/ui/Loading'
import { ToastContainer } from '@/components/ui/Toast'
import { TooltipProvider } from '@/components/ui/Tooltip'
import { normalizarErro } from '@/utils/errorHandler'

/**
 * Rotas em lazy: o bundle inicial carrega só o shell e o login. O mapa
 * (Leaflet) e os gráficos (Recharts) só chegam quando a tela que os usa é
 * aberta — é o que mantém o primeiro paint dentro do orçamento.
 */
const Login = lazy(() => import('@/pages/Login'))
const Cadastro = lazy(() => import('@/pages/Cadastro'))
const RecuperarSenha = lazy(() => import('@/pages/RecuperarSenha'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Rastreamento = lazy(() => import('@/pages/operacional/Rastreamento'))
const Rotas = lazy(() => import('@/pages/operacional/Rotas'))
const Veiculos = lazy(() => import('@/pages/frota/Veiculos'))
const Motoristas = lazy(() => import('@/pages/frota/Motoristas'))
const Financeiro = lazy(() => import('@/pages/financeiro/Financeiro'))
const Relatorios = lazy(() => import('@/pages/financeiro/Relatorios'))
const Manutencao = lazy(() => import('@/pages/Manutencao'))
const Configuracao = lazy(() => import('@/pages/Configuracao'))
const NotFound = lazy(() => import('@/pages/NotFound'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      // Refetch ao focar a janela é ruído numa central de monitoramento com
      // vários monitores; os dados voláteis já têm refetchInterval próprio.
      refetchOnWindowFocus: false,
      retry: (tentativa, erro) => {
        const { status } = normalizarErro(erro)
        // 4xx não melhora com repetição — só 5xx e falha de rede
        if (status >= 400 && status < 500) return false
        return tentativa < 2
      },
      retryDelay: (tentativa) => Math.min(1000 * 2 ** tentativa, 8000),
    },
    mutations: { retry: false },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={500} skipDelayDuration={300}>
        <BrowserRouter>
          <ErrorBoundary>
            <Suspense fallback={<LoadingFallback />}>
              <Routes>
                {/* Públicas */}
                <Route path="/login" element={<Login />} />
                <Route path="/cadastro" element={<Cadastro />} />
                <Route path="/recuperar-senha" element={<RecuperarSenha />} />

                {/* Autenticadas */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<MainLayout />}>
                    <Route index element={<Navigate to="/dashboard" replace />} />
                    <Route path="/dashboard" element={<Dashboard />} />

                    <Route
                      path="/operacional/rastreamento"
                      element={
                        <ProtectedRoute permissao="rastreamento:ler">
                          <Rastreamento />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/operacional/rotas"
                      element={
                        <ProtectedRoute permissao="rotas:ler">
                          <Rotas />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/frota/veiculos"
                      element={
                        <ProtectedRoute permissao="frota:ler">
                          <Veiculos />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/frota/motoristas"
                      element={
                        <ProtectedRoute permissao="motoristas:ler">
                          <Motoristas />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/financeiro"
                      element={
                        <ProtectedRoute permissao="despesas:ler">
                          <Financeiro />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/financeiro/relatorios"
                      element={
                        <ProtectedRoute permissao="relatorios:ler">
                          <Relatorios />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/manutencao"
                      element={
                        <ProtectedRoute permissao="manutencao:ler">
                          <Manutencao />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/configuracao"
                      element={
                        <ProtectedRoute permissao="configuracao:ler">
                          <Configuracao />
                        </ProtectedRoute>
                      }
                    />

                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>

          <ToastContainer />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  )
}
