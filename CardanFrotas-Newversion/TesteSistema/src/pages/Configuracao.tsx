import { Building2, KeyRound, Palette, ShieldCheck } from 'lucide-react'
import { cn } from '@/utils/cn'
import { PERFIS_USUARIO, LIMITES } from '@/utils/constants'
import { formatarDuracao, mascararCNPJ } from '@/utils/formatters'
import { useAuth } from '@/hooks/useAuth'
import { useUIStore, type Tema } from '@/store/uiStore'
import { Badge } from '@/components/ui/Badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { PageShell } from '@/components/layout/PageShell'
import { Secao } from '@/components/layout/Secao'

const RECURSOS = [
  'Frota',
  'Motoristas',
  'Rotas e cargas',
  'Rastreamento',
  'Financeiro',
  'Manutenção',
  'Relatórios',
  'Configurações',
]

const TEMAS: Array<{ valor: Tema; rotulo: string; descricao: string }> = [
  { valor: 'light', rotulo: 'Claro', descricao: 'Melhor em cabines e pátios com muita luz' },
  { valor: 'dark', rotulo: 'Escuro', descricao: 'Confortável em turnos noturnos e centrais de monitoramento' },
  { valor: 'system', rotulo: 'Automático', descricao: 'Segue a preferência do sistema operacional' },
]

export default function Configuracao() {
  const { usuario } = useAuth()
  const tema = useUIStore((s) => s.tema)
  const definirTema = useUIStore((s) => s.definirTema)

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
                  <Campo
                    rotulo="CNPJ"
                    valor={usuario?.empresa.cnpj ? mascararCNPJ(usuario.empresa.cnpj) : '—'}
                    tabular
                  />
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
                        t.valor === 'dark' && 'bg-[var(--grafite-900)]',
                        t.valor === 'light' && 'bg-[var(--osso-50)]',
                        t.valor === 'system' &&
                          'bg-gradient-to-r from-[var(--osso-50)] from-50% to-[var(--grafite-900)] to-50%',
                      )}
                      aria-hidden="true"
                    >
                      <span className="h-full w-1/4 bg-[var(--grafite-950)]" />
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
            titulo="Acesso da conta"
            descricao="Cardan tem um único perfil de usuário: toda conta cadastrada enxerga e opera o sistema inteiro. O servidor valida a mesma regra em toda requisição."
            className="mt-0"
          >
              <div className="grid gap-2 sm:grid-cols-2">
                {RECURSOS.map((recurso) => (
                  <div
                    key={recurso}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-[13px]"
                  >
                    <span className="font-medium">{recurso}</span>
                    <Badge tom="success" tamanho="sm">
                      Total
                    </Badge>
                  </div>
                ))}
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
