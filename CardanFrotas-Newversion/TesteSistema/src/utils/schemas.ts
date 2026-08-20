import { z } from 'zod'
import {
  validarCEP,
  validarCNH,
  validarCNPJ,
  validarCPF,
  validarPlaca,
  validarRenavam,
  validarTelefone,
} from './validators'

const anoAtual = new Date().getFullYear()

const dataFutura = (mensagem: string) =>
  z.string().min(1, 'Obrigatório').refine((v) => new Date(v) > new Date(), { message: mensagem })

export const veiculoSchema = z.object({
  placa: z.string().refine(validarPlaca, 'Placa inválida (ABC-1234 ou ABC1D23)'),
  marca: z.string().min(2, 'Informe a marca'),
  modelo: z.string().min(1, 'Informe o modelo'),
  ano: z.coerce
    .number()
    .int()
    .min(1950, 'Ano muito antigo')
    .max(anoAtual + 1, 'Ano no futuro'),
  tipoCarga: z.enum(['seco', 'refrigerado', 'tanque', 'container']),
  capacidadeCarga: z.coerce.number().positive('Capacidade deve ser maior que zero'),
  pesoVazio: z.coerce.number().positive('Peso deve ser maior que zero'),
  dimensoes: z.object({
    comprimento: z.coerce.number().positive(),
    largura: z.coerce.number().positive(),
    altura: z.coerce.number().positive(),
  }),
  status: z.enum(['ativo', 'manutencao', 'parado', 'sucata']),
  odometro: z.coerce.number().min(0, 'Odômetro não pode ser negativo'),
  renavam: z.string().refine(validarRenavam, 'RENAVAM inválido'),
  ipvaVencimento: z.string().min(1, 'Informe o vencimento do IPVA'),
  rastreador: z.object({
    id: z.string().min(1, 'Informe o ID do rastreador'),
    modelo: z.string().min(1, 'Informe o modelo'),
    operadora: z.string().min(1, 'Informe a operadora'),
  }),
  historicoProprietario: z.object({
    dataAquisicao: z.string().min(1, 'Informe a data de aquisição'),
    valorAquisicao: z.coerce.number().min(0),
    condicao: z.enum(['novo', 'seminovo', 'usado']),
  }),
})

export const motoristaSchema = z.object({
  nome: z.string().min(3, 'Nome muito curto'),
  cpf: z.string().refine(validarCPF, 'CPF inválido'),
  email: z.string().email('E-mail inválido'),
  telefone: z.string().refine(validarTelefone, 'Telefone inválido'),
  cnh: z.object({
    numero: z.string().refine(validarCNH, 'Número de CNH inválido'),
    categoria: z.enum(['C', 'D', 'E']),
    vencimento: dataFutura('CNH vencida — regularize antes de cadastrar'),
  }),
  endereco: z.object({
    logradouro: z.string().min(3, 'Informe o logradouro'),
    numero: z.string().min(1, 'Informe o número'),
    complemento: z.string().optional(),
    bairro: z.string().min(2, 'Informe o bairro'),
    cidade: z.string().min(2, 'Informe a cidade'),
    estado: z.string().length(2, 'UF com 2 letras'),
    cep: z.string().refine(validarCEP, 'CEP inválido'),
  }),
  salarioBase: z.coerce.number().positive('Salário deve ser maior que zero'),
  tipoContrato: z.enum(['CLT', 'PJ', 'Terceirizado']),
  status: z.enum(['ativo', 'afastado', 'demitido', 'ferias']),
  rating: z.coerce.number().min(0).max(5),
  fotoUrl: z.string().default(''),
})

const localSchema = z.object({
  endereco: z.string().min(5, 'Endereço muito curto'),
  cidade: z.string().min(2, 'Informe a cidade'),
  estado: z.string().length(2, 'UF com 2 letras'),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
})

/** Passo 1 do formulário de rota — locais e carga. */
export const rotaPasso1Schema = z.object({
  origem: localSchema,
  destino: localSchema,
  carga: z.object({
    tipo: z.enum(['seco', 'refrigerado', 'tanque', 'container']),
    peso: z.coerce.number().positive('Peso deve ser maior que zero'),
    volume: z.coerce.number().positive('Volume deve ser maior que zero'),
    descricao: z.string().min(3, 'Descreva a carga'),
  }),
})

/** Passo 2 — atribuição de veículo e motorista. */
export const rotaPasso2Schema = z.object({
  veiculo: z.object({ id: z.string().min(1, 'Selecione um veículo'), placa: z.string() }),
  motorista: z.object({ id: z.string().min(1, 'Selecione um motorista'), nome: z.string() }),
  dataSaida: z.string().min(1, 'Informe a data de saída'),
  dataEntregaPrevista: z.string().min(1, 'Informe o prazo de entrega'),
})

/** Passo 3 — cliente, valores e documentos fiscais. */
export const rotaPasso3Schema = z.object({
  cliente: z.object({
    id: z.string().min(1, 'Selecione o cliente'),
    nome: z.string().min(2),
    cnpj: z.string().refine(validarCNPJ, 'CNPJ inválido'),
  }),
  valorFrete: z.coerce.number().positive('Valor do frete deve ser maior que zero'),
  documentos: z
    .object({ cte: z.string().optional(), mdfe: z.string().optional(), nfe: z.string().optional() })
    .optional(),
  observacoes: z.string().optional(),
})

export const rotaSchema = rotaPasso1Schema
  .merge(rotaPasso2Schema)
  .merge(rotaPasso3Schema)
  .refine(
    (r) => new Date(r.dataEntregaPrevista) > new Date(r.dataSaida),
    { message: 'A entrega deve ser posterior à saída', path: ['dataEntregaPrevista'] },
  )

export const abastecimentoSchema = z
  .object({
    veiculoId: z.string().min(1, 'Selecione o veículo'),
    motoristaId: z.string().optional(),
    rotaId: z.string().optional(),
    data: z.string().min(1, 'Informe a data'),
    litros: z.coerce.number().positive('Informe os litros'),
    valorLitro: z.coerce.number().positive('Informe o preço por litro'),
    odometroAntes: z.coerce.number().min(0),
    odometroDepois: z.coerce.number().min(0),
    posto: z.string().min(2, 'Informe o posto'),
    formaPagamento: z.enum(['dinheiro', 'debito', 'credito', 'cheque', 'deposito']),
    bandeira: z.string().optional(),
    tanqueCheio: z.boolean().default(true),
    notaFiscal: z.string().optional(),
  })
  .refine((a) => a.odometroDepois > a.odometroAntes, {
    message: 'O odômetro final deve ser maior que o inicial',
    path: ['odometroDepois'],
  })

export const despesaSchema = z.object({
  tipo: z.enum([
    'abastecimento',
    'pedagio',
    'hospedagem',
    'refeicao',
    'reparo',
    'lavagem',
    'multa',
    'seguro',
    'licenciamento',
    'outro',
  ]),
  descricao: z.string().min(3, 'Descreva a despesa'),
  valor: z.coerce.number().positive('Valor deve ser maior que zero'),
  data: z.string().min(1, 'Informe a data'),
  veiculoId: z.string().optional(),
  motoristaId: z.string().optional(),
  rotaId: z.string().optional(),
  formaPagamento: z.enum(['dinheiro', 'debito', 'credito', 'cheque', 'deposito']),
  comprovante: z.string().optional(),
})

export const manutencaoSchema = z.object({
  veiculoId: z.string().min(1, 'Selecione o veículo'),
  tipo: z.enum(['preventiva', 'corretiva', 'revisao', 'pneus', 'oleo', 'freios']),
  descricao: z.string().min(3, 'Descreva o serviço'),
  dataAgendada: z.string().min(1, 'Informe a data'),
  odometroAlvo: z.coerce.number().min(0),
  custoEstimado: z.coerce.number().min(0),
  fornecedor: z
    .object({ nome: z.string().min(2), telefone: z.string().refine(validarTelefone, 'Telefone inválido') })
    .optional(),
  observacoes: z.string().optional(),
})

export const provaEntregaSchema = z.object({
  fotoCarga: z.string().min(1, 'Foto da carga é obrigatória'),
  assinatura: z.string().min(1, 'Assinatura do recebedor é obrigatória'),
  fotoDocumento: z.string().optional(),
  recebedor: z.string().min(3, 'Informe quem recebeu'),
  odometro: z.coerce.number().min(0, 'Informe o odômetro'),
  observacoes: z.string().optional(),
})

export const ocorrenciaSchema = z.object({
  tipo: z.enum(['avaria', 'roubo', 'acidente', 'multa', 'problema_mecanico', 'atraso_cliente']),
  descricao: z.string().min(10, 'Descreva a ocorrência com pelo menos 10 caracteres'),
  gravidade: z.enum(['baixa', 'media', 'alta', 'critica']),
  custoEstimado: z.coerce.number().min(0).optional(),
})

export const loginSchema = z.object({
  email: z.string().min(1, 'Informe o e-mail').email('E-mail inválido'),
  senha: z.string().min(6, 'A senha deve ter ao menos 6 caracteres'),
  lembrar: z.boolean().default(false),
})

export const cadastroSchema = z
  .object({
    nome: z.string().min(2, 'Informe seu nome completo'),
    empresaNome: z.string().min(2, 'Informe a razão social'),
    // Opcional de propósito: quem está criando o acesso nem sempre tem o CNPJ
    // à mão, e travar a entrada por causa de um dado fiscal é barrar o uso do
    // sistema por um cadastro que pode ser completado depois em Configurações.
    // Se vier preenchido, continua tendo de ser um CNPJ de verdade.
    cnpj: z
      .string()
      .trim()
      .optional()
      .refine((valor) => !valor || validarCNPJ(valor), 'CNPJ inválido'),
    email: z.string().min(1, 'Informe o e-mail').email('E-mail inválido'),
    senha: z.string().min(6, 'A senha deve ter ao menos 6 caracteres'),
    confirmarSenha: z.string().min(1, 'Confirme a senha'),
  })
  .refine((dados) => dados.senha === dados.confirmarSenha, {
    message: 'As senhas não coincidem',
    path: ['confirmarSenha'],
  })

export type VeiculoFormData = z.infer<typeof veiculoSchema>
export type MotoristaFormData = z.infer<typeof motoristaSchema>
export type RotaFormData = z.infer<typeof rotaSchema>
export type AbastecimentoFormData = z.infer<typeof abastecimentoSchema>
export type DespesaFormData = z.infer<typeof despesaSchema>
export type ManutencaoFormData = z.infer<typeof manutencaoSchema>
export type ProvaEntregaFormData = z.infer<typeof provaEntregaSchema>
export type OcorrenciaFormData = z.infer<typeof ocorrenciaSchema>
export type LoginFormData = z.infer<typeof loginSchema>
export type CadastroFormData = z.infer<typeof cadastroSchema>
