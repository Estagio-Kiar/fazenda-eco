import { http } from './cliente'
import type { DecisaoB2B, EstadoEncomenda, EstadoRegisto, TipoContacto } from './tipos'
import type { Registo } from './normalizar'

/**
 * Todos os endpoints da Fazenda Eco API usados pelo front-end, um por função.
 * Os corpos seguem os esquemas publicados em /docs.
 */

const id = (v: string) => encodeURIComponent(v)

export type DadosLogin = { email: string; password: string; twoFactorCode?: string }
export type DadosRegisto = {
  email: string
  nome: string
  password: string
  confirmPassword: string
}
export type DadosUtilizador = {
  perfilId?: string
  email?: string
  nome?: string
  password?: string
  confirmPassword?: string
  activo?: boolean
}
export type DadosPerfil = { nome?: string; descricao?: string; activo?: boolean }
export type DadosPermissao = { codigo: string; descricao?: string }
export type DadosCliente = {
  userId?: string
  nome?: string
  tipo?: string
  nif?: string
  estado?: EstadoRegisto
}
export type DadosB2B = { nomeEmpresa: string; nif?: string; clienteId?: string }
export type DadosDecisaoB2B = { estado: DecisaoB2B; motivoDecisao?: string }
export type DadosFuncionario = {
  userId?: string | null
  nome?: string
  numeroInterno?: string | null
  cargo?: string | null
  estado?: EstadoRegisto
}
export type DadosContacto = {
  tipo?: TipoContacto
  valor?: string
  principal?: boolean
  activo?: boolean
}
export type DadosAssociacao = { userId: string; empresaId: string }
export type DadosEncomenda = {
  observacoes?: string
  items: { presentationId: string; quantidade: number }[]
}
export type DadosEstadoEncomenda = { estado: EstadoEncomenda; motivo?: string }
export type DadosPagamento = { referencia?: string; motivo?: string }
export type DadosEntrega = { endereco: string; observacoes?: string }

export const fazendaApi = {
  saude: (servico = '') => http.get<Registo>(`/health${servico ? `/${servico}` : ''}`),

  auth: {
    entrar: (d: DadosLogin) => http.post<Registo>('/auth/sign-in', d, { silenciar401: true }),
    registar: (d: DadosRegisto) => http.post<Registo>('/auth/sign-up', d),
    eu: () => http.get<Registo>('/auth/me', { silenciar401: true }),
    sair: () => http.post('/auth/sign-out', undefined, { silenciar401: true }),
  },

  utilizadores: {
    listar: () => http.get('/identity/users'),
    obter: (i: string) => http.get<Registo>(`/identity/users/${id(i)}`),
    criar: (d: DadosUtilizador) => http.post<Registo>('/identity/users', d),
    actualizar: (i: string, d: DadosUtilizador) =>
      http.patch<Registo>(`/identity/users/${id(i)}`, d),
    desactivar: (i: string) => http.delete(`/identity/users/${id(i)}`),
    eu: () => http.get<Registo>('/identity/users/me'),
    actualizarEu: (d: Pick<DadosUtilizador, 'email' | 'nome' | 'password'>) =>
      http.patch<Registo>('/identity/users/me', d),
  },

  acessos: {
    perfis: () => http.get('/identity/access-control/profiles'),
    criarPerfil: (d: DadosPerfil) => http.post<Registo>('/identity/access-control/profiles', d),
    actualizarPerfil: (i: string, d: DadosPerfil) =>
      http.patch<Registo>(`/identity/access-control/profiles/${id(i)}`, d),
    permissoes: () => http.get('/identity/access-control/permissions'),
    criarPermissao: (d: DadosPermissao) =>
      http.post<Registo>('/identity/access-control/permissions', d),
  },

  clientes: {
    listar: () => http.get('/identity/clients'),
    obter: (i: string) => http.get<Registo>(`/identity/clients/${id(i)}`),
    criar: (d: DadosCliente) => http.post<Registo>('/identity/clients', d),
    actualizar: (i: string, d: DadosCliente) =>
      http.patch<Registo>(`/identity/clients/${id(i)}`, d),
    eu: () => http.get<Registo>('/identity/clients/me'),
  },

  b2b: {
    listar: () => http.get('/identity/b2b-registration'),
    obter: (i: string) => http.get<Registo>(`/identity/b2b-registration/${id(i)}`),
    criar: (d: DadosB2B) => http.post<Registo>('/identity/b2b-registration', d),
    decidir: (i: string, d: DadosDecisaoB2B) =>
      http.patch<Registo>(`/identity/b2b-registration/${id(i)}/decision`, d),
  },

  funcionarios: {
    listar: () => http.get('/identity/employees'),
    obter: (i: string) => http.get<Registo>(`/identity/employees/${id(i)}`),
    criar: (d: DadosFuncionario) => http.post<Registo>('/identity/employees', d),
    actualizar: (i: string, d: DadosFuncionario) =>
      http.patch<Registo>(`/identity/employees/${id(i)}`, d),
  },

  contactos: {
    listar: () => http.get('/identity/contacts'),
    obter: (i: string) => http.get<Registo>(`/identity/contacts/${id(i)}`),
    criar: (d: DadosContacto) => http.post<Registo>('/identity/contacts', d),
    actualizar: (i: string, d: DadosContacto) =>
      http.patch<Registo>(`/identity/contacts/${id(i)}`, d),
    meus: () => http.get('/identity/contacts/me'),
  },

  associacoes: {
    listar: () => http.get('/identity/company-memberships'),
    criar: (d: DadosAssociacao) => http.post<Registo>('/identity/company-memberships', d),
    minhas: () => http.get('/identity/company-memberships/me'),
  },

  doisFactores: {
    estado: () => http.get<Registo>('/identity/two-factor-auth/status'),
    configurar: () => http.post<Registo>('/identity/two-factor-auth/setup'),
    activar: (code: string) => http.post<Registo>('/identity/two-factor-auth/enable', { code }),
    desactivar: (code: string) => http.post<Registo>('/identity/two-factor-auth/disable', { code }),
  },

  catalogo: {
    categorias: (q: { page?: number; limit?: number } = {}) =>
      http.get('/catalogue/categories', { query: q }),
    produtos: (q: { page?: number; limit?: number; categoryId?: string } = {}) =>
      http.get('/catalogue/products', { query: q }),
    produto: (i: string) => http.get<Registo>(`/catalogue/products/${id(i)}`),
    disponibilidade: (apresentacaoId: string) =>
      http.get<Registo>(`/stock/presentations/${id(apresentacaoId)}/availability`),
  },

  encomendas: {
    listar: () => http.get('/orders'),
    obter: (i: string) => http.get<Registo>(`/orders/${id(i)}`),
    criar: (d: DadosEncomenda) => http.post<Registo>('/orders', d),
    mudarEstado: (i: string, d: DadosEstadoEncomenda) =>
      http.patch<Registo>(`/orders/${id(i)}/state`, d),
    iniciarPreparacao: (i: string) =>
      http.post<Registo>(`/fulfillment/orders/${id(i)}/preparation/start`),
    concluirPreparacao: (i: string) =>
      http.patch<Registo>(`/fulfillment/orders/${id(i)}/preparation/finish`),
    criarEntrega: (i: string, d: DadosEntrega) =>
      http.post<Registo>(`/fulfillment/orders/${id(i)}/delivery`, d),
  },

  pagamentos: {
    obter: (i: string) => http.get<Registo>(`/payments/${id(i)}`),
    confirmar: (i: string, d: DadosPagamento) =>
      http.patch<Registo>(`/payments/${id(i)}/confirm`, d),
    falhar: (i: string, d: DadosPagamento) => http.patch<Registo>(`/payments/${id(i)}/fail`, d),
  },

  credito: {
    elegibilidade: (amount: number) =>
      http.get<Registo>('/credit/eligibility', { query: { amount } }),
  },
}
