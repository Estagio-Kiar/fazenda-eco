/**
 * Contratos do módulo Identity da Fazenda Eco API, conferidos com o código do back-end
 * (src/modules/identity/**\/*.response.ts e *.schemas.ts) e com o Swagger publicado em /docs.
 */

export type PerfilResumo = { id: string; nome: string }

/** GET /auth/me e GET /identity/users/me. */
export type Utilizador = {
  id: string
  perfilId: string
  email: string
  nome: string
  activo: boolean
  emailVerified: boolean
  ultimoAcessoEm: string | null
  criadoEm: string
  actualizadoEm: string
  perfil: PerfilResumo | null
}

/** Utilizador devolvido por /auth/sign-in e /auth/sign-up/verify (inclui os perfis em "roles"). */
export type UtilizadorSessao = {
  id: string
  email: string
  emailVerified: boolean
  roles: string[]
  permissions?: string[]
}

/** POST /auth/sign-up: a conta só é criada depois de POST /auth/sign-up/verify. */
export type RespostaRegisto = {
  verificationRequired: true
  expiresInSeconds: number
  resendAfterSeconds: number
}

export type RespostaEntrada = { user: UtilizadorSessao }

export type DadosEntrada = { email: string; password: string; twoFactorCode?: string }
export type DadosRegisto = {
  email: string
  nome: string
  password: string
  confirmPassword: string
}
export type DadosVerificacao = { email: string; code: string }
export type DadosPerfilProprio = { email?: string; nome?: string; password?: string }

/** Erro de /auth/sign-in quando a conta tem 2FA activo e o pedido não trouxe código. */
export const CODIGO_2FA_NECESSARIO = 'TWO_FACTOR_REQUIRED'

export const ESTADOS_B2B = ['PENDENTE', 'APROVADO', 'REJEITADO', 'CANCELADO'] as const
export type EstadoB2B = (typeof ESTADOS_B2B)[number]
export const DECISOES_B2B = ['APROVADO', 'REJEITADO', 'CANCELADO'] as const
export type DecisaoB2B = (typeof DECISOES_B2B)[number]

/** GET /identity/b2b-registration/:id e cada item da lista. */
export type PedidoB2B = {
  id: string
  clienteId: string | null
  nomeEmpresa: string
  nif: string | null
  estado: EstadoB2B
  motivoDecisao: string | null
  decididoEm: string | null
  criadoEm: string
}

export type DadosPedidoB2B = { nomeEmpresa: string; nif?: string }
export type DadosDecisaoB2B = { estado: DecisaoB2B; motivoDecisao?: string }

/** Listas paginadas de Identity: { items, meta: { page, limit, total } }. */
export type Pagina<T> = { items: T[]; meta: { page: number; limit: number; total: number } }
