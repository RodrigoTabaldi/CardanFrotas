import { Building2, KeyRound, Palette, ShieldCheck } from 'lucide-react'
import { cn } from '@/utils/cn'
import { PERFIS_USUARIO, PERMISSOES_POR_PERFIL, LIMITES } from '@/utils/constants'
import { formatarDuracao, mascararCNPJ } from '@/utils/formatters'
import { useAuth } from '@/hooks/useAuth'
import { useUIStore, type Tema } from '@/store/uiStore'
import { Badge } from '@/components/ui/Badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { PageShell } from '@/components/layout/PageShell'
import { Secao } from '@/components/layout/Secao'

const RECURSOS = [
  'frota',
  'motoristas',
  'rotas',
  'rastreamento',
  'despesas',
  'manutencao',
  'relatorios',
  'configuracao',
] as const

const TEMAS: Array<{ valor: Tema; rotulo: string; descricao: string }> = [
  { valor: 'light', rotulo: 'Claro', descricao: 'Melhor em cabines e pátios com muita luz' },
  { valor: 'dark', rotulo: 'Escuro', descricao: 'Confortável em turnos noturnos e centrais de monitoramento' },
  { valor: 'system', rotulo: 'Automático', descricao: 'Segue a preferência do sistema operacional' },
]

export default function Configuracao() {
  const { usuario } = useAuth()
  const tema = useUIStore((s) => s.tema)
  const definirTema = useUIStore((s) => s.definirTema)

  function permitido(perfil: keyof typeof PERMISSOES_POR_PERFIL, recurso: string): 'total' | 'leitura' | 'nenhum' {
    const permissoes = PERMISSOES_POR_PERFIL[perfil]
    if (permissoes.includes('*:*') || permissoes.includes(`${recurso}:*`)) return 'total'
    if (permissoes.some((p) => p.startsWith(`${recurso}:`))) return 'leitura'
    return 'nenhum'
  }

  return (
    <PageShell titulo="Configurações" descricao="Preferências da conta, perfis de acesso e parâmetros de alerta.">
      <Tabs defaultValue="conta">
        <TabsList>
          <TabsTrigger value="conta">
            <Building2 />
            Conta
          </TabsTrigger>
          <TabsTrigger value="aparencia">
            <Palette />
            Aparência
          </TabsTrigger>
          <TabsTrigger value="permissoes">
            <ShieldCheck />
            Permissões
          </TabsTrigger>
          <TabsTrigger value="alertas">
            <KeyRound />
            Parâmetros
          </TabsTrigger>
        </TabsList>

        <TabsContent value="conta">
          <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
            <Secao titulo="Empresa" className="mt-0">
                <dl className="space-y-3 text-[13px]">
                  <Campo rotulo="Razão social" valor={usuario?.empresa.nome ?? '—'} />
                  <Campo rotulo="CNPJ" valor={mascararCNPJ(usuario?.empresa.cnpj ?? '')} tabular />
                  <Campo rotulo="Identificador" valor={usuario?.empresa.id ?? '—'} tabular />
                </dl>
            </Secao>

            <Secao titulo="Seu acesso" className="mt-0">
                <dl className="space-y-3 text-[13px]">
                  <Campo rotulo="Nome" valor={usuario?.nome ?? '—'} />
                  <Campo rotulo="E-mail" valor={usuario?.email ?? '—'} />
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[var(--color-text-muted)]">Perfil</dt>
                    <dd>
                      <Badge tom="info">{usuario ? PERFIS_USUARIO[usuario.tipo].rotulo : '—'}</Badge>
                    </dd>
                  </div>
                  <Campo
                    rotulo="Permissões atribuídas"
                    valor={String(usuario?.permissoes.length ?? 0)}
                    tabular
                  />
                </dl>

                <p className="mt-4 text-xs text-[var(--color-text-secondary)]">
                  {usuario ? PERFIS_USUARIO[usuario.tipo].descricao : ''}
                </p>
            </Secao>
          </div>
        </TabsContent>

        <TabsContent value="aparencia">
          <Secao
            titulo="Tema da interface"
            descricao="A preferência fica salva neste navegador e é aplicada antes da primeira renderização."
            className="mt-0"
          >
              <div className="grid gap-3 sm:grid-cols-3">
                {TEMAS.map((t) => (
                  <button
                    key={t.valor}
                    type="button"
                    onClick={() => definirTema(t.valor)}
                    aria-pressed={tema === t.valor}
                    className={cn(
                      'rounded-lg border p-4 text-left transition-all duration-150',
                      tema === t.valor
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)] ring-[3px] ring-[var(--color-ring)]'
                        : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]',
                    )}
                  >
                    {/* Miniatura da interface no tema correspondente */}
                    <span
                      className={cn(
                        'mb-3 flex h-16 w-full overflow-hidden rounded-md border border-[var(--color-border)]',
                        t.valor === 'dark' && 'bg-[#0e1116]',
                        t.valor === 'light' && 'bg-[#faf9f6]',
                        t.valor === 'system' &&
                          'bg-gradient-to-r from-[#faf9f6] from-50% to-[#0e1116] to-50%',
                      )}
                      aria-hidden="true"
                    >
                      <span
                        className={cn(
                          'h-full w-1/4',
                          t.valor === 'light' ? 'bg-[#0b1526]' : 'bg-[#090c11]',
                        )}
                      />
                    </span>

                    <span className="block text-[13px] font-semibold">{t.rotulo}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-[var(--color-text-secondary)]">
                      {t.descricao}
                    </span>
                  </button>
                ))}
              </div>
          </Secao>
        </TabsContent>

        <TabsContent value="permissoes">
          <Secao
            titulo="Matriz de acesso por perfil"
            descricao="Define o que cada perfil enxerga na interface. O servidor valida as mesmas regras em toda requisição."
            className="mt-0"
          >
              <div className="scrollbar-slim overflow-x-auto">
                <table className="w-full border-collapse text-[13px]">
                  <thead>
                    <tr>
                      <th className="border-b border-[var(--color-border)] px-3 py-2 text-left text-[12px] font-medium text-[var(--color-text-muted)]">
                        Recurso
                      </th>
                      {(Object.keys(PERFIS_USUARIO) as Array<keyof typeof PERFIS_USUARIO>).map((perfil) => (
                        <th
                          key={perfil}
                          className="border-b border-[var(--color-border)] px-3 py-2 text-center text-[12px] font-medium text-[var(--color-text-muted)]"
                        >
                          {PERFIS_USUARIO[perfil].rotulo}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {RECURSOS.map((recurso) => (
                      <tr key={recurso} className="border-b border-[var(--color-border)] last:border-0">
                        <td className="px-3 py-2.5 font-medium capitalize">{recurso}</td>
                        {(Object.keys(PERFIS_USUARIO) as Array<keyof typeof PERFIS_USUARIO>).map((perfil) => {
                          const nivel = permitido(perfil, recurso)
                          return (
                            <td key={perfil} className="px-3 py-2.5 text-center">
                              {nivel === 'total' && (
                                <Badge tom="success" tamanho="sm">
                                  Total
                                </Badge>
                              )}
                              {nivel === 'leitura' && (
                                <Badge tom="info" tamanho="sm">
                                  Leitura
                                </Badge>
                              )}
                              {nivel === 'nenhum' && (
                                <span className="text-[var(--color-text-muted)]" aria-label="Sem acesso">
                                  —
                                </span>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          </Secao>
        </TabsContent>

        <TabsContent value="alertas">
          <Secao
            titulo="Limiares de alerta"
            descricao="Valores que disparam os alertas automáticos da operação."
            className="mt-0"
          >
              <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
                <Parametro
                  rotulo="Excesso de velocidade"
                  valor={`+${LIMITES.excessoVelocidadePercentual}%`}
                  descricao="Sobre o limite da via percorrida"
                />
                <Parametro
                  rotulo="Desvio de rota"
                  valor={`${LIMITES.desvioRotaKm} km`}
                  descricao="Distância tolerada fora do trajeto planejado"
                />
                <Parametro
                  rotulo="Veículo offline"
                  valor={formatarDuracao(LIMITES.offlineMinutos)}
                  descricao="Sem sinal do rastreador"
                />
                <Parametro
                  rotulo="Parada não programada"
                  valor={formatarDuracao(LIMITES.paradaAnormalMinutos)}
                  descricao="Veículo parado fora de ponto previsto"
                />
                <Parametro
                  rotulo="Manutenção próxima"
                  valor={`${LIMITES.manutencaoProximaDias} dias`}
                  descricao="Antecedência do aviso preventivo"
                />
                <Parametro
                  rotulo="Documento a vencer"
                  valor={`${LIMITES.documentoVencendoDias} dias`}
                  descricao="Antecedência do aviso de CNH, IPVA e licenciamento"
                />
              </dl>

              <p className="mt-6 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-secondary)]">
                A edição destes limiares por empresa depende do endpoint{' '}
                <code className="tabular">PUT /configuracao/alertas</code>, ainda não implementado no
                backend. Os valores acima são os padrões aplicados hoje.
              </p>
          </Secao>
        </TabsContent>
      </Tabs>
    </PageShell>
  )
}

function Campo({ rotulo, valor, tabular }: { rotulo: string; valor: string; tabular?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-[var(--color-text-muted)]">{rotulo}</dt>
      <dd className={cn('truncate font-medium', tabular && 'tabular')}>{valor}</dd>
    </div>
  )
}

function Parametro({
  rotulo,
  valor,
  descricao,
}: {
  rotulo: string
  valor: string
  descricao: string
}) {
  return (
    <div className="border-b border-[var(--color-border)] pb-3">
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-[13px] font-medium">{rotulo}</dt>
        <dd className="tabular font-display text-sm font-semibold">{valor}</dd>
      </div>
      <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{descricao}</p>
    </div>
  )
}
