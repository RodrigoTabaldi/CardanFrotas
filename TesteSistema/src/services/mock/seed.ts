/**
 * Gerador determinístico do conjunto de dados de demonstração.
 *
 * Determinístico de propósito: o mesmo seed produz sempre a mesma frota, então
 * screenshots, testes e demos comerciais são reproduzíveis. Nada aqui vai para
 * produção — com `VITE_USE_MOCK_API=false` este módulo nem é importado.
 */

import type {
  Alerta,
  Despesa,
  Manutencao,
  Motorista,
  Rota,
  StatusRota,
  TipoCarga,
  Veiculo,
} from '@/types'
import { calcularDirecao, calcularDistancia } from '@/utils/calculations'
import { TIPOS_DESPESA } from '@/utils/constants'

/* --------------------------------------------------------------------------
   PRNG — mulberry32. Rápido, sem dependência, e suficientemente uniforme
   para dados de demonstração.
   -------------------------------------------------------------------------- */
function criarRandom(seed: number) {
  let a = seed
  return function random() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rnd = criarRandom(20260728)

const inteiro = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min
const decimal = (min: number, max: number, casas = 2) =>
  Number((rnd() * (max - min) + min).toFixed(casas))
const escolher = <T,>(itens: readonly T[]): T => itens[Math.floor(rnd() * itens.length)]
const talvez = (probabilidade: number) => rnd() < probabilidade

const diasAtras = (dias: number) => new Date(Date.now() - dias * 86400000).toISOString()
const diasAFrente = (dias: number) => new Date(Date.now() + dias * 86400000).toISOString()
const horasAtras = (horas: number) => new Date(Date.now() - horas * 3600000).toISOString()
const horasAFrente = (horas: number) => new Date(Date.now() + horas * 3600000).toISOString()

/* --------------------------------------------------------------------------
   Malha logística brasileira
   -------------------------------------------------------------------------- */
export interface Cidade {
  nome: string
  uf: string
  lat: number
  lng: number
}

export const CIDADES: Cidade[] = [
  { nome: 'São Paulo', uf: 'SP', lat: -23.5505, lng: -46.6333 },
  { nome: 'Rio de Janeiro', uf: 'RJ', lat: -22.9068, lng: -43.1729 },
  { nome: 'Belo Horizonte', uf: 'MG', lat: -19.9167, lng: -43.9345 },
  { nome: 'Curitiba', uf: 'PR', lat: -25.4284, lng: -49.2733 },
  { nome: 'Porto Alegre', uf: 'RS', lat: -30.0346, lng: -51.2177 },
  { nome: 'Brasília', uf: 'DF', lat: -15.7939, lng: -47.8828 },
  { nome: 'Goiânia', uf: 'GO', lat: -16.6869, lng: -49.2648 },
  { nome: 'Campinas', uf: 'SP', lat: -22.9099, lng: -47.0626 },
  { nome: 'Ribeirão Preto', uf: 'SP', lat: -21.1775, lng: -47.8103 },
  { nome: 'Uberlândia', uf: 'MG', lat: -18.9186, lng: -48.2772 },
  { nome: 'Santos', uf: 'SP', lat: -23.9608, lng: -46.3336 },
  { nome: 'Vitória', uf: 'ES', lat: -20.3155, lng: -40.3128 },
  { nome: 'Londrina', uf: 'PR', lat: -23.3045, lng: -51.1696 },
  { nome: 'Florianópolis', uf: 'SC', lat: -27.5954, lng: -48.548 },
  { nome: 'Joinville', uf: 'SC', lat: -26.3044, lng: -48.8456 },
  { nome: 'Sorocaba', uf: 'SP', lat: -23.5015, lng: -47.4526 },
  { nome: 'Juiz de Fora', uf: 'MG', lat: -21.7642, lng: -43.3496 },
  { nome: 'Maringá', uf: 'PR', lat: -23.4205, lng: -51.9331 },
]

const MARCAS = [
  { marca: 'Volvo', modelos: ['FH 460', 'FH 540', 'FM 370', 'VM 270'] },
  { marca: 'Scania', modelos: ['R 450', 'R 500', 'P 320', 'G 410'] },
  { marca: 'Mercedes-Benz', modelos: ['Actros 2651', 'Axor 2544', 'Atego 1719'] },
  { marca: 'DAF', modelos: ['XF 480', 'CF 410'] },
  { marca: 'Iveco', modelos: ['Hi-Way 480', 'Tector 240'] },
  { marca: 'Volkswagen', modelos: ['Meteor 29.520', 'Constellation 24.280'] },
]

const NOMES = [
  'João Silva', 'Maria Costa', 'Carlos Oliveira', 'Ana Souza', 'Pedro Santos',
  'Luciana Alves', 'Rafael Lima', 'Fernanda Rocha', 'Marcos Pereira', 'Juliana Martins',
  'Antônio Ferreira', 'Patrícia Gomes', 'Bruno Carvalho', 'Camila Ribeiro', 'Eduardo Barbosa',
  'Sandra Dias', 'Roberto Nunes', 'Vanessa Cardoso', 'Felipe Araújo', 'Débora Teixeira',
  'Gustavo Moreira', 'Cristina Azevedo', 'Ricardo Mendes', 'Aline Freitas', 'Thiago Correia',
  'Renata Pinto', 'Leonardo Castro', 'Priscila Ramos', 'Diego Monteiro', 'Bianca Duarte',
  'Sérgio Cunha', 'Tatiane Lopes', 'Márcio Fonseca', 'Vera Andrade', 'Wagner Machado',
  'Elaine Vieira', 'Fábio Cardoso', 'Simone Batista', 'Nelson Farias', 'Rita Campos',
]

const CLIENTES = [
  { nome: 'Ambev Distribuição S.A.', cnpj: '07526557000100' },
  { nome: 'Carrefour Comércio Ltda', cnpj: '45543915000181' },
  { nome: 'JBS Alimentos S.A.', cnpj: '02916265000160' },
  { nome: 'Braskem Petroquímica', cnpj: '42150391000170' },
  { nome: 'Grupo Boticário', cnpj: '75315333000109' },
  { nome: 'Cargill Agrícola S.A.', cnpj: '60498706000157' },
  { nome: 'Suzano Papel e Celulose', cnpj: '16404287000155' },
  { nome: 'Natura Cosméticos S.A.', cnpj: '71673990000177' },
]

const POSTOS = ['Ipiranga Rodovia', 'Shell Select BR-116', 'Petrobras BR Anhanguera', 'Ale Combustíveis', 'Posto Graal Dutra']
const OPERADORAS_GPS = ['Sascar', 'Omnilink', 'Ituran', 'Autotrac']
const MODELOS_GPS = ['ST4315U', 'GV75', 'FMB920', 'TK-STAR 905']

/* --------------------------------------------------------------------------
   Geradores de documento (formalmente válidos — passam nos validadores)
   -------------------------------------------------------------------------- */
function gerarCPF(): string {
  const base = Array.from({ length: 9 }, () => inteiro(0, 9))
  let soma = base.reduce((acc, d, i) => acc + d * (10 - i), 0)
  let dv1 = (soma * 10) % 11
  if (dv1 >= 10) dv1 = 0
  const comDv1 = [...base, dv1]
  soma = comDv1.reduce((acc, d, i) => acc + d * (11 - i), 0)
  let dv2 = (soma * 10) % 11
  if (dv2 >= 10) dv2 = 0
  return [...comDv1, dv2].join('')
}

function gerarCNH(): string {
  const base = Array.from({ length: 9 }, () => inteiro(0, 9))
  let soma = 0
  for (let i = 0, peso = 9; i < 9; i++, peso--) soma += base[i] * peso
  let dv1 = soma % 11
  let deslocamento = 0
  if (dv1 >= 10) {
    dv1 = 0
    deslocamento = 2
  }
  soma = 0
  for (let i = 0, peso = 1; i < 9; i++, peso++) soma += base[i] * peso
  let dv2 = soma % 11
  if (dv2 >= 10) dv2 = 0
  dv2 = Math.max(dv2 - deslocamento, 0)
  return [...base, dv1, dv2].join('')
}

function gerarRenavam(): string {
  const base = Array.from({ length: 10 }, () => inteiro(0, 9))
  const pesos = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const soma = base.reduce((acc, d, i) => acc + d * pesos[i], 0)
  const resto = (soma * 10) % 11
  return [...base, resto === 10 ? 0 : resto].join('')
}

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
function gerarPlaca(indice: number): string {
  // Mistura os dois padrões, como acontece numa frota real em transição
  const l = () => LETRAS[inteiro(0, 25)]
  if (indice % 3 === 0) return `${l()}${l()}${l()}${inteiro(0, 9)}${l()}${inteiro(0, 9)}${inteiro(0, 9)}`
  return `${l()}${l()}${l()}-${String(inteiro(0, 9999)).padStart(4, '0')}`
}

/* --------------------------------------------------------------------------
   Veículos
   -------------------------------------------------------------------------- */
export const TOTAL_VEICULOS = 42

function gerarVeiculos(): Veiculo[] {
  const tipos: TipoCarga[] = ['seco', 'refrigerado', 'tanque', 'container']

  return Array.from({ length: TOTAL_VEICULOS }, (_, i) => {
    const fabricante = escolher(MARCAS)
    const tipoCarga = i % 7 === 0 ? 'refrigerado' : i % 11 === 0 ? 'tanque' : escolher(tipos)
    const capacidade = tipoCarga === 'tanque' ? inteiro(20000, 32000) : inteiro(14000, 30000)

    // A maior parte da frota roda; o resto está na oficina ou parado no pátio
    const status =
      i < TOTAL_VEICULOS * 0.82 ? 'ativo' : i < TOTAL_VEICULOS * 0.93 ? 'manutencao' : i === TOTAL_VEICULOS - 1 ? 'sucata' : 'parado'

    const ano = inteiro(2016, 2024)

    return {
      id: `veic-${String(i + 1).padStart(3, '0')}`,
      placa: gerarPlaca(i),
      marca: fabricante.marca,
      modelo: escolher(fabricante.modelos),
      ano,
      tipoCarga,
      capacidadeCarga: capacidade,
      pesoVazio: inteiro(7500, 12000),
      dimensoes: {
        comprimento: decimal(12, 18.6, 1),
        largura: decimal(2.4, 2.6, 2),
        altura: decimal(3.6, 4.4, 1),
      },
      status,
      // Caminhão antigo rodou mais — evita odômetros absurdos em veículos novos
      odometro: inteiro(30000, 180000) + (2024 - ano) * inteiro(60000, 110000),
      renavam: gerarRenavam(),
      ipvaVencimento: talvez(0.12) ? diasAtras(inteiro(1, 40)) : diasAFrente(inteiro(10, 300)),
      rastreador: {
        id: `GPS-${String(inteiro(10000, 99999))}`,
        modelo: escolher(MODELOS_GPS),
        operadora: escolher(OPERADORAS_GPS),
      },
      historicoProprietario: {
        dataAquisicao: diasAtras(inteiro(200, 2600)),
        valorAquisicao: inteiro(280000, 720000),
        condicao: talvez(0.6) ? 'novo' : 'seminovo',
      },
      consumoMedio: decimal(28, 44, 1),
      criadoEm: diasAtras(inteiro(200, 2600)),
      atualizadoEm: diasAtras(inteiro(0, 30)),
    } satisfies Veiculo
  })
}

/* --------------------------------------------------------------------------
   Motoristas
   -------------------------------------------------------------------------- */
function gerarMotoristas(): Motorista[] {
  return NOMES.map((nome, i) => {
    const cidade = escolher(CIDADES)
    const status = i < NOMES.length * 0.85 ? 'ativo' : i < NOMES.length * 0.92 ? 'ferias' : 'afastado'
    const infracoes = talvez(0.35)
      ? Array.from({ length: inteiro(1, 3) }, () => ({
          data: diasAtras(inteiro(30, 700)),
          descricao: escolher([
            'Excesso de velocidade em rodovia',
            'Estacionamento irregular',
            'Ultrapassagem em local proibido',
            'Excesso de jornada (Lei do Motorista)',
          ]),
          penalidade: escolher(['Multa leve — R$ 88,38', 'Multa média — R$ 130,16', 'Multa grave — R$ 195,23']),
          pontos: escolher([3, 4, 5]),
        }))
      : []

    return {
      id: `mot-${String(i + 1).padStart(3, '0')}`,
      cpf: gerarCPF(),
      cnh: {
        numero: gerarCNH(),
        categoria: escolher(['C', 'D', 'E'] as const),
        // Alguns vencimentos próximos alimentam o alerta de documentação
        vencimento: talvez(0.15) ? diasAFrente(inteiro(3, 28)) : diasAFrente(inteiro(120, 1400)),
      },
      nome,
      email: `${nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '.')}@fleettrack.com.br`,
      telefone: `${inteiro(11, 99)}9${inteiro(10000000, 99999999)}`,
      endereco: {
        logradouro: escolher(['Rua das Acácias', 'Av. Brasil', 'Rua João Pessoa', 'Av. Getúlio Vargas']),
        numero: String(inteiro(10, 2400)),
        bairro: escolher(['Centro', 'Jardim América', 'Vila Nova', 'Santa Luzia']),
        cidade: cidade.nome,
        estado: cidade.uf,
        cep: String(inteiro(10000000, 99999999)),
      },
      salarioBase: inteiro(3200, 6800),
      tipoContrato: escolher(['CLT', 'CLT', 'PJ', 'Terceirizado'] as const),
      status,
      documentos: [
        { tipo: 'CNH digital', url: '#', validadeAte: diasAFrente(inteiro(120, 1400)) },
        { tipo: 'Curso MOPP', url: '#', validadeAte: diasAFrente(inteiro(30, 900)) },
      ],
      historicoInfracoes: infracoes,
      rating: decimal(3.4, 5, 1),
      fotoUrl: '',
      kmMes: status === 'ativo' ? inteiro(1800, 9200) : inteiro(0, 400),
      criadoEm: diasAtras(inteiro(120, 1800)),
      atualizadoEm: diasAtras(inteiro(0, 20)),
    } satisfies Motorista
  })
}

/* --------------------------------------------------------------------------
   Rotas
   -------------------------------------------------------------------------- */
function gerarRotas(veiculos: Veiculo[], motoristas: Motorista[]): Rota[] {
  const veiculosAtivos = veiculos.filter((v) => v.status === 'ativo')
  const motoristasAtivos = motoristas.filter((m) => m.status === 'ativo')
  const rotas: Rota[] = []

  /*
   * Volume calibrado pela realidade da operação: 42 caminhões, viagem média
   * de 2 a 4 dias, ~60 viagens concluídas por mês. O histórico cobre 13
   * meses porque o gráfico do dashboard mostra 12 — gerar menos deixaria
   * metade da série temporal zerada, o que parece bug e não dado.
   */
  const distribuicao: StatusRota[] = [
    ...Array<StatusRota>(760).fill('entregue'),
    ...Array<StatusRota>(22).fill('iniciada'),
    ...Array<StatusRota>(12).fill('planejada'),
    ...Array<StatusRota>(6).fill('atrasada'),
    ...Array<StatusRota>(5).fill('cancelada'),
  ]

  distribuicao.forEach((status, i) => {
    const origem = escolher(CIDADES)
    let destino = escolher(CIDADES)
    while (destino.nome === origem.nome) destino = escolher(CIDADES)

    const veiculo = veiculosAtivos[i % veiculosAtivos.length]
    const motorista = motoristasAtivos[i % motoristasAtivos.length]
    const cliente = escolher(CLIENTES)

    // Rodovia raramente é linha reta: ~28% acima da distância geodésica
    const distanciaTotal = Math.round(
      calcularDistancia(origem.lat, origem.lng, destino.lat, destino.lng) * 1.28,
    )

    const peso = inteiro(Math.round(veiculo.capacidadeCarga * 0.35), veiculo.capacidadeCarga)
    const valorFrete = Math.round(distanciaTotal * decimal(4.6, 8.4) + peso * 0.06)

    const concluida = status === 'entregue' || status === 'cancelada'
    const horasViagem = distanciaTotal / 62

    const dataSaida = concluida
      ? diasAtras(decimal(0.5, 395, 2))
      : status === 'planejada'
        ? diasAFrente(inteiro(1, 6))
        : horasAtras(decimal(0.5, horasViagem * 0.9, 1))

    const dataEntregaPrevista = new Date(
      new Date(dataSaida).getTime() + horasViagem * 3600000 * 1.15,
    ).toISOString()

    const progresso =
      status === 'entregue' ? 1 : status === 'planejada' || status === 'cancelada' ? 0 : decimal(0.15, 0.92, 2)
    const distanciaPercorrida = Math.round(distanciaTotal * progresso)

    // Trilha GPS: interpola origem→posição atual com um jitter que imita a estrada
    const pontos = status === 'planejada' || status === 'cancelada' ? 0 : inteiro(8, 26)
    const rastreamento = Array.from({ length: pontos }, (_, p) => {
      const t = (p / Math.max(pontos - 1, 1)) * progresso
      const desvio = (rnd() - 0.5) * 0.55
      return {
        timestamp: new Date(new Date(dataSaida).getTime() + t * horasViagem * 3600000).toISOString(),
        lat: origem.lat + (destino.lat - origem.lat) * t + desvio * 0.35,
        lng: origem.lng + (destino.lng - origem.lng) * t + desvio * 0.35,
        velocidade: inteiro(0, 95),
        odometro: veiculo.odometro - distanciaTotal + Math.round(distanciaTotal * t),
      }
    })

    const ocorrencias =
      talvez(status === 'atrasada' ? 0.85 : 0.12)
        ? [
            {
              id: `oco-${i}-1`,
              tipo: escolher(['avaria', 'problema_mecanico', 'atraso_cliente', 'multa'] as const),
              descricao: escolher([
                'Pneu do eixo traseiro furado no km 214 da BR-116',
                'Cliente sem doca disponível para descarga',
                'Sensor de temperatura do baú apresentou falha intermitente',
                'Retenção em fiscalização da ANTT por 2h40',
              ]),
              data: horasAtras(inteiro(2, 40)),
              gravidade: escolher(['baixa', 'media', 'alta'] as const),
              custoEstimado: talvez(0.6) ? inteiro(180, 3200) : undefined,
              resolvida: talvez(0.5),
            },
          ]
        : []

    rotas.push({
      id: `rota-${String(i + 1).padStart(3, '0')}`,
      numero: `CTe-${String(100000 + i * 7 + 234)}`,
      origem: {
        endereco: `${escolher(['Rod. Anhanguera km', 'Av. das Nações km', 'Rod. Régis Bittencourt km'])} ${inteiro(12, 240)}`,
        cidade: origem.nome,
        estado: origem.uf,
        lat: origem.lat,
        lng: origem.lng,
      },
      destino: {
        endereco: `CD ${cliente.nome.split(' ')[0]} — Galpão ${inteiro(1, 12)}`,
        cidade: destino.nome,
        estado: destino.uf,
        lat: destino.lat,
        lng: destino.lng,
      },
      carga: {
        tipo: veiculo.tipoCarga,
        peso,
        volume: decimal(18, 88, 1),
        descricao: escolher([
          'Bebidas paletizadas',
          'Produtos de higiene e limpeza',
          'Alimentos congelados',
          'Insumos químicos (não perigosos)',
          'Papel e celulose',
          'Cosméticos',
        ]),
      },
      cliente: { id: `cli-${CLIENTES.indexOf(cliente) + 1}`, nome: cliente.nome, cnpj: cliente.cnpj },
      veiculo: { id: veiculo.id, placa: veiculo.placa },
      motorista: { id: motorista.id, nome: motorista.nome },
      valorFrete,
      distanciaTotal,
      distanciaPercorrida,
      dataSaida,
      dataEntregaPrevista,
      dataEntregaReal:
        status === 'entregue'
          ? new Date(new Date(dataEntregaPrevista).getTime() + inteiro(-90, 220) * 60000).toISOString()
          : undefined,
      status,
      rastreamento,
      provaEntrega:
        status === 'entregue'
          ? {
              fotoCarga: 'mock://foto-carga.jpg',
              assinatura: 'mock://assinatura.png',
              timestamp: dataEntregaPrevista,
              lat: destino.lat,
              lng: destino.lng,
              odometro: veiculo.odometro,
              recebedor: escolher(['Marcos Almeida', 'Sônia Reis', 'Cláudio Menezes', 'Fátima Braga']),
            }
          : undefined,
      ocorrencias,
      documentos: {
        cte: `35${inteiro(200000000, 999999999)}`,
        mdfe: talvez(0.7) ? `35${inteiro(200000000, 999999999)}` : undefined,
      },
      criadoEm: diasAtras(inteiro(1, 95)),
    })
  })

  return rotas
}

/* --------------------------------------------------------------------------
   Despesas — a base de tudo que o módulo financeiro mostra
   -------------------------------------------------------------------------- */
function gerarDespesas(veiculos: Veiculo[], rotas: Rota[]): Despesa[] {
  const despesas: Despesa[] = []
  const ativos = veiculos.filter((v) => v.status !== 'sucata')
  let seq = 0

  const proximoId = () => `desp-${String(++seq).padStart(5, '0')}`

  /**
   * O preço do diesel sobe devagar ao longo do histórico, como no mundo real.
   * `diasAtras` = 0 é hoje; quanto mais antigo, mais barato.
   */
  const precoDieselEm = (diasNoPassado: number) =>
    Number((5.35 + (395 - diasNoPassado) * 0.00135 + decimal(-0.12, 0.12)).toFixed(3))

  /*
   * Custos nascem das viagens, não de um sorteio diário. É isso que faz a
   * margem do dashboard bater com a realidade do setor (~25–30% de margem
   * bruta): cada rota carrega o combustível que queimou, os pedágios que
   * pagou e a remuneração de quem a dirigiu.
   */
  for (const rota of rotas) {
    if (rota.status === 'planejada' || rota.status === 'cancelada') continue

    const veiculo = veiculos.find((v) => v.id === rota.veiculo.id)
    if (!veiculo) continue

    const motoristaRef = { id: rota.motorista.id, nome: rota.motorista.nome }
    const veiculoRef = { id: veiculo.id, placa: veiculo.placa }
    const rotaRef = { id: rota.id, numero: rota.numero }

    // Só a distância já percorrida gerou custo
    const km = rota.status === 'entregue' ? rota.distanciaTotal : rota.distanciaPercorrida
    if (km <= 0) continue

    const saida = +new Date(rota.dataSaida)
    const diasNoPassado = Math.max(0, (Date.now() - saida) / 86400000)
    // Distribui os lançamentos ao longo da viagem
    const emViagem = (fracao: number) =>
      new Date(saida + fracao * (km / 62) * 3600000).toISOString()

    /* Combustível — o maior item da conta */
    const litrosTotais = (km * veiculo.consumoMedio) / 100
    const abastecimentos = Math.max(1, Math.round(km / 700))

    for (let i = 0; i < abastecimentos; i++) {
      const litros = Number((litrosTotais / abastecimentos).toFixed(1))
      if (litros <= 0) continue

      const valorLitro = precoDieselEm(diasNoPassado)
      const odometroAntes = Math.round(veiculo.odometro - km + (km / abastecimentos) * i)
      const data = emViagem(i / abastecimentos)

      despesas.push({
        id: proximoId(),
        tipo: 'abastecimento',
        descricao: `Abastecimento — ${escolher(POSTOS)}`,
        valor: Number((litros * valorLitro).toFixed(2)),
        data,
        veiculo: veiculoRef,
        motorista: motoristaRef,
        rota: rotaRef,
        formaPagamento: escolher(['credito', 'debito', 'deposito'] as const),
        bandeira: escolher(['Visa Frota', 'Ticket Log', 'Sem Parar Empresas']),
        categoria: 'Combustível',
        abastecimento: {
          litros,
          valorLitro,
          odometroAntes,
          odometroDepois: Math.round(odometroAntes + km / abastecimentos),
          posto: escolher(POSTOS),
          lat: rota.origem.lat + (rota.destino.lat - rota.origem.lat) * (i / abastecimentos),
          lng: rota.origem.lng + (rota.destino.lng - rota.origem.lng) * (i / abastecimentos),
          tanqueCheio: true,
          notaFiscal: `NFe ${inteiro(100000, 999999)}`,
        },
        criadoPor: 'usr-001',
        criadoEm: data,
      })
    }

    /* Pedágio — praticamente proporcional à distância nos corredores do Sudeste */
    despesas.push({
      id: proximoId(),
      tipo: 'pedagio',
      descricao: `Pedágios — ${rota.origem.cidade} → ${rota.destino.cidade}`,
      valor: Number((km * decimal(0.26, 0.44)).toFixed(2)),
      data: emViagem(0.5),
      veiculo: veiculoRef,
      motorista: motoristaRef,
      rota: rotaRef,
      formaPagamento: 'credito',
      bandeira: 'Sem Parar Empresas',
      categoria: 'Viagem',
      criadoPor: 'usr-001',
      criadoEm: emViagem(0.5),
    })

    /* Remuneração do motorista por viagem — percentual do frete, como no setor */
    despesas.push({
      id: proximoId(),
      tipo: 'outro',
      descricao: `Remuneração de viagem — ${rota.motorista.nome}`,
      valor: Number((rota.valorFrete * decimal(0.16, 0.24)).toFixed(2)),
      data: emViagem(1),
      veiculo: veiculoRef,
      motorista: motoristaRef,
      rota: rotaRef,
      formaPagamento: 'deposito',
      categoria: 'Remuneração',
      criadoPor: 'usr-001',
      criadoEm: emViagem(1),
    })

    /* Diárias — uma refeição a cada ~450 km, pernoite acima de 700 km */
    const refeicoes = Math.max(1, Math.round(km / 450))
    for (let i = 0; i < refeicoes; i++) {
      despesas.push({
        id: proximoId(),
        tipo: 'refeicao',
        descricao: 'Refeição em rota',
        valor: decimal(28, 82),
        data: emViagem((i + 0.5) / refeicoes),
        veiculo: veiculoRef,
        motorista: motoristaRef,
        rota: rotaRef,
        formaPagamento: escolher(['dinheiro', 'debito'] as const),
        categoria: 'Diárias',
        criadoPor: 'usr-001',
        criadoEm: emViagem((i + 0.5) / refeicoes),
      })
    }

    if (km > 700) {
      despesas.push({
        id: proximoId(),
        tipo: 'hospedagem',
        descricao: 'Pernoite em rota',
        valor: decimal(95, 240),
        data: emViagem(0.6),
        veiculo: veiculoRef,
        motorista: motoristaRef,
        rota: rotaRef,
        formaPagamento: escolher(['debito', 'credito'] as const),
        categoria: 'Diárias',
        criadoPor: 'usr-001',
        criadoEm: emViagem(0.6),
      })
    }

    /* Eventuais */
    if (talvez(0.09)) {
      despesas.push({
        id: proximoId(),
        tipo: 'reparo',
        descricao: escolher([
          'Reparo emergencial em rota',
          'Troca de pneu na estrada',
          'Reparo no sistema pneumático',
        ]),
        valor: decimal(220, 3800),
        data: emViagem(0.7),
        veiculo: veiculoRef,
        motorista: motoristaRef,
        rota: rotaRef,
        formaPagamento: 'credito',
        categoria: 'Manutenção',
        criadoPor: 'usr-001',
        criadoEm: emViagem(0.7),
      })
    }

    if (talvez(0.12)) {
      despesas.push({
        id: proximoId(),
        tipo: 'lavagem',
        descricao: 'Lavagem do conjunto',
        valor: decimal(60, 190),
        data: emViagem(1),
        veiculo: veiculoRef,
        motorista: motoristaRef,
        rota: rotaRef,
        formaPagamento: 'dinheiro',
        categoria: 'Manutenção',
        criadoPor: 'usr-001',
        criadoEm: emViagem(1),
      })
    }

    if (talvez(0.04)) {
      despesas.push({
        id: proximoId(),
        tipo: 'multa',
        descricao: escolher(['Multa por excesso de velocidade', 'Multa por excesso de jornada']),
        valor: escolher([88.38, 130.16, 195.23, 293.47]),
        data: emViagem(0.4),
        veiculo: veiculoRef,
        motorista: motoristaRef,
        rota: rotaRef,
        formaPagamento: 'deposito',
        categoria: 'Multas',
        criadoPor: 'usr-001',
        criadoEm: emViagem(0.4),
      })
    }
  }

  /* Custos fixos mensais por veículo — independem de rodar */
  for (let mesesAtras = 13; mesesAtras >= 0; mesesAtras--) {
    for (const veiculo of ativos) {
      const data = diasAtras(mesesAtras * 30 + inteiro(0, 12))
      const meta = TIPOS_DESPESA.find((t) => t.valor === 'seguro')!

      despesas.push({
        id: proximoId(),
        tipo: 'seguro',
        descricao: `Seguro — parcela mensal (${veiculo.placa})`,
        valor: decimal(680, 1450),
        data,
        veiculo: { id: veiculo.id, placa: veiculo.placa },
        formaPagamento: 'deposito',
        categoria: meta.categoria,
        criadoPor: 'usr-001',
        criadoEm: data,
      })
    }
  }

  return despesas.sort((a, b) => +new Date(b.data) - +new Date(a.data))
}

/* --------------------------------------------------------------------------
   Manutenção
   -------------------------------------------------------------------------- */
function gerarManutencoes(veiculos: Veiculo[]): Manutencao[] {
  const manutencoes: Manutencao[] = []
  let seq = 0

  for (const veiculo of veiculos) {
    if (veiculo.status === 'sucata') continue
    const quantidade = inteiro(1, 3)

    for (let i = 0; i < quantidade; i++) {
      seq++
      const passado = talvez(0.55)
      const tipo = escolher(['preventiva', 'corretiva', 'revisao', 'oleo', 'pneus', 'freios'] as const)
      const dataAgendada = passado ? diasAtras(inteiro(5, 150)) : diasAFrente(inteiro(1, 45))

      const status = passado
        ? talvez(0.88)
          ? 'concluida'
          : 'vencida'
        : veiculo.status === 'manutencao' && i === 0
          ? 'em_andamento'
          : 'agendada'

      const itens = Array.from({ length: inteiro(1, 4) }, () => ({
        descricao: escolher([
          'Troca de óleo do motor + filtros',
          'Substituição de pastilhas de freio',
          'Alinhamento e balanceamento',
          'Revisão do sistema de arrefecimento',
          'Troca de 4 pneus do eixo trativo',
          'Reparo no sistema pneumático',
        ]),
        custo: decimal(180, 3400),
      }))
      const custoEstimado = Number(itens.reduce((a, it) => a + it.custo, 0).toFixed(2))

      manutencoes.push({
        id: `man-${String(seq).padStart(4, '0')}`,
        veiculo: { id: veiculo.id, placa: veiculo.placa, modelo: `${veiculo.marca} ${veiculo.modelo}` },
        tipo,
        descricao: escolher([
          'Revisão preventiva de 40.000 km',
          'Manutenção corretiva do sistema de freios',
          'Troca de óleo e filtros conforme plano',
          'Substituição do jogo de pneus',
          'Revisão geral pré-viagem longa',
        ]),
        status,
        dataAgendada,
        dataConclusao: status === 'concluida' ? dataAgendada : undefined,
        odometroAlvo: veiculo.odometro + (passado ? -inteiro(2000, 30000) : inteiro(1500, 25000)),
        odometroExecucao: status === 'concluida' ? veiculo.odometro - inteiro(2000, 30000) : undefined,
        custoEstimado,
        custoReal: status === 'concluida' ? Number((custoEstimado * decimal(0.85, 1.25)).toFixed(2)) : undefined,
        fornecedor: {
          nome: escolher(['Oficina Central Diesel', 'Truck Center BR', 'Autorizada Volvo SP', 'MecaPesados Ltda']),
          telefone: `${inteiro(11, 99)}3${inteiro(1000000, 9999999)}`,
        },
        itens,
        criadoEm: diasAtras(inteiro(10, 200)),
      })
    }
  }

  return manutencoes.sort((a, b) => +new Date(a.dataAgendada) - +new Date(b.dataAgendada))
}

/* --------------------------------------------------------------------------
   Alertas — derivados do estado real da frota, não inventados
   -------------------------------------------------------------------------- */
function gerarAlertas(veiculos: Veiculo[], motoristas: Motorista[], rotas: Rota[], manutencoes: Manutencao[]): Alerta[] {
  const alertas: Alerta[] = []
  let seq = 0
  const novo = (a: Omit<Alerta, 'id'>) => alertas.push({ ...a, id: `alr-${String(++seq).padStart(4, '0')}` })

  // CNH vencendo dentro de 30 dias
  const limite = Date.now() + 30 * 86400000
  for (const m of motoristas) {
    if (m.status !== 'ativo') continue
    const venc = +new Date(m.cnh.vencimento)
    if (venc < limite) {
      const dias = Math.ceil((venc - Date.now()) / 86400000)
      novo({
        severidade: dias <= 0 ? 'critico' : 'aviso',
        categoria: 'documentacao_vencida',
        titulo: dias <= 0 ? `CNH vencida — ${m.nome}` : `CNH vence em ${dias} dias`,
        descricao: `${m.nome} · categoria ${m.cnh.categoria} · vencimento ${new Date(m.cnh.vencimento).toLocaleDateString('pt-BR')}`,
        timestamp: horasAtras(inteiro(1, 48)),
        lido: false,
        motorista: { id: m.id, nome: m.nome },
        href: `/frota/motoristas`,
      })
    }
  }

  // Manutenção vencida com o veículo ainda rodando
  for (const man of manutencoes.filter((m) => m.status === 'vencida')) {
    novo({
      severidade: 'critico',
      categoria: 'manutencao_vencida',
      titulo: `Manutenção vencida — ${man.veiculo.placa}`,
      descricao: `${man.descricao} · agendada para ${new Date(man.dataAgendada).toLocaleDateString('pt-BR')}`,
      timestamp: horasAtras(inteiro(2, 72)),
      lido: false,
      veiculo: { id: man.veiculo.id, placa: man.veiculo.placa },
      href: '/manutencao',
    })
  }

  // Veículos sem sinal GPS
  for (const v of veiculos.filter((v) => v.status === 'ativo').slice(0, 3)) {
    novo({
      severidade: 'critico',
      categoria: 'veiculo_offline',
      titulo: `${v.placa} sem sinal há ${inteiro(1, 4)}h`,
      descricao: `Rastreador ${v.rastreador.modelo} (${v.rastreador.operadora}) sem transmitir posição.`,
      timestamp: horasAtras(inteiro(1, 5)),
      lido: false,
      veiculo: { id: v.id, placa: v.placa },
      href: '/operacional/rastreamento',
    })
  }

  // Rotas atrasadas
  for (const r of rotas.filter((r) => r.status === 'atrasada')) {
    novo({
      severidade: 'aviso',
      categoria: 'desvio_rota',
      titulo: `Rota ${r.numero} atrasada`,
      descricao: `${r.origem.cidade} → ${r.destino.cidade} · ${r.motorista.nome}`,
      timestamp: horasAtras(inteiro(1, 20)),
      lido: talvez(0.3),
      rota: { id: r.id, numero: r.numero },
      veiculo: { id: r.veiculo.id, placa: r.veiculo.placa },
      href: '/operacional/rotas',
    })
  }

  // Excesso de velocidade
  for (const r of rotas.filter((r) => r.status === 'iniciada').slice(0, 4)) {
    novo({
      severidade: 'aviso',
      categoria: 'velocidade_excessiva',
      titulo: `Velocidade excessiva — ${r.veiculo.placa}`,
      descricao: `${inteiro(96, 118)} km/h em via limitada a 80 km/h · ${r.motorista.nome}`,
      timestamp: horasAtras(decimal(0.2, 12, 1)),
      lido: talvez(0.4),
      veiculo: { id: r.veiculo.id, placa: r.veiculo.placa },
      motorista: { id: r.motorista.id, nome: r.motorista.nome },
      href: '/operacional/rastreamento',
    })
  }

  // Entregas concluídas — informativo
  for (const r of rotas.filter((r) => r.status === 'entregue').slice(0, 5)) {
    novo({
      severidade: 'info',
      categoria: 'rota_entregue',
      titulo: `Entrega concluída — ${r.numero}`,
      descricao: `${r.destino.cidade}/${r.destino.estado} · ${r.motorista.nome} · prova de entrega registrada`,
      timestamp: r.dataEntregaReal ?? r.dataEntregaPrevista,
      lido: true,
      rota: { id: r.id, numero: r.numero },
      href: '/operacional/rotas',
    })
  }

  return alertas.sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp))
}

/* --------------------------------------------------------------------------
   Montagem final
   -------------------------------------------------------------------------- */
export function gerarBaseDemo() {
  const veiculos = gerarVeiculos()
  const motoristas = gerarMotoristas()
  const rotas = gerarRotas(veiculos, motoristas)
  const despesas = gerarDespesas(veiculos, rotas)
  const manutencoes = gerarManutencoes(veiculos)
  const alertas = gerarAlertas(veiculos, motoristas, rotas, manutencoes)

  return { veiculos, motoristas, rotas, despesas, manutencoes, alertas, clientes: CLIENTES }
}

export { calcularDirecao, horasAFrente }
