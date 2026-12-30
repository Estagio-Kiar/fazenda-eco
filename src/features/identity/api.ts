import { API_BASE, http } from '@/api/fazenda/cliente'
import type {
  DadosDecisaoB2B,
  DadosEntrada,
  DadosPedidoB2B,
  DadosPerfilProprio,
  DadosRegisto,
  DadosVerificacao,
  Pagina,
  PedidoB2B,
  RespostaEntrada,
  RespostaRegisto,
  Utilizador,
} from './tipos'

/**
 * Chamadas do módulo Identity. Usam o cliente HTTP central (src/api/fazenda/cliente.ts), que envia
 * o cookie de sessão e normaliza os erros; aqui só ficam os caminhos e os tipos.
 */

const seg = (v: string) => encodeURIComponent(v)

export const identityApi = {
  auth: {
    registar: (d: DadosRegisto) => http.post<RespostaRegisto>('/auth/sign-up', d),
    verificarRegisto: (d: DadosVerificacao) =>
      http.post<RespostaEntrada>('/auth/sign-up/verify', d),
    entrar: (d: DadosEntrada) =>
      http.post<RespostaEntrada>('/auth/sign-in', d, { silenciar401: true }),
    eu: () => http.get<Utilizador>('/auth/me', { silenciar401: true }),
    sair: () =>
      http.post<{ signedOut: boolean }>('/auth/sign-out', undefined, { silenciar401: true }),
  },

  perfilProprio: {
    obter: () => http.get<Utilizador>('/identity/users/me'),
    actualizar: (d: DadosPerfilProprio) => http.patch<Utilizador>('/identity/users/me', d),
  },

  b2b: {
    criar: (d: DadosPedidoB2B) => http.post<PedidoB2B>('/identity/b2b-registration', d),
    listar: (pagina = 1, limite = 20) =>
      http.get<Pagina<PedidoB2B>>('/identity/b2b-registration', {
        query: { page: pagina, limit: limite },
      }),
    obter: (id: string) => http.get<PedidoB2B>(`/identity/b2b-registration/${seg(id)}`),
    decidir: (id: string, d: DadosDecisaoB2B) =>
      http.patch<PedidoB2B>(`/identity/b2b-registration/${seg(id)}/decision`, d),
  },
}

/**
 * Início de sessão com Google: navegação completa para a API (não é um pedido fetch).
 * A API redirecciona para o Google e, no regresso, cria a sessão e volta para `voltarPara`.
 * A API só aceita caminhos relativos (ex.: "/conta"); outro valor é ignorado e volta para "/".
 */
export function urlEntrarGoogle(voltarPara = '/conta') {
  const destino = voltarPara.startsWith('/') && !voltarPara.startsWith('//') ? voltarPara : '/conta'
  return `${API_BASE}/auth/oidc/google/login?redirectTo=${encodeURIComponent(destino)}`
}
