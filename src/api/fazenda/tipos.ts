/** Valores fixos definidos na Fazenda Eco API (src/prisma/contract.prisma e esquemas zod). */

/** Todos os estados que uma encomenda pode ter (enum EstadoEncomenda). */
export const TODOS_ESTADOS_ENCOMENDA = [
  'RASCUNHO',
  'PENDENTE_APROVACAO',
  'AGUARDANDO_PAGAMENTO',
  'CONFIRMADA',
  'EM_PREPARACAO',
  'PARCIALMENTE_PREPARADA',
  'PRONTA_EXPEDICAO',
  'PARCIALMENTE_EXPEDIDA',
  'EM_ENTREGA',
  'PARCIALMENTE_ENTREGUE',
  'ENTREGUE',
  'CANCELADA',
] as const

/** Estados aceites por PATCH /orders/{id}/state. */
export const ESTADOS_ENCOMENDA = [
  'PENDENTE_APROVACAO',
  'AGUARDANDO_PAGAMENTO',
  'CONFIRMADA',
  'EM_PREPARACAO',
  'CANCELADA',
] as const
export type EstadoEncomenda = (typeof ESTADOS_ENCOMENDA)[number]

export const ESTADOS_REGISTO = ['ACTIVO', 'INACTIVO', 'ARQUIVADO'] as const
export type EstadoRegisto = (typeof ESTADOS_REGISTO)[number]

export const DECISOES_B2B = ['APROVADO', 'REJEITADO', 'CANCELADO'] as const
export type DecisaoB2B = (typeof DECISOES_B2B)[number]

export const TIPOS_CONTACTO = ['EMAIL', 'TELEFONE', 'WHATSAPP', 'OUTRO'] as const
export type TipoContacto = (typeof TIPOS_CONTACTO)[number]

export const SERVICOS_SAUDE = [
  { id: '', nome: 'Aplicação' },
  { id: 'database', nome: 'Base de dados' },
  { id: 'cloudinary', nome: 'Cloudinary (ficheiros)' },
  { id: 'twilio', nome: 'Twilio (SMS)' },
  { id: 'proxypay', nome: 'ProxyPay (pagamentos)' },
  { id: 'mokuto', nome: 'Mokuto (comprovativos)' },
  { id: 'google', nome: 'Google (autenticação)' },
] as const
