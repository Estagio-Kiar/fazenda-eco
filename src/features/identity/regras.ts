import { ErroHttp } from '@/api/fazenda/cliente'
import type { DadosPerfilProprio, RespostaRegisto, Utilizador } from './tipos'

/** Chaves de cache de Identity (limpas ao terminar a sessão). */
export const chavePerfilProprio = ['identity', 'perfil-proprio'] as const
export const chaveB2B = ['identity', 'b2b'] as const

/** "Aguarde 42 segundos antes de pedir outro código." → 42 */
export function segundosDeEspera(e: unknown): number | null {
  if (!(e instanceof ErroHttp) || e.estado !== 400) return null
  const m = /aguarde\s+(\d+)\s+segundo/i.exec(e.message)
  return m ? Number(m[1]) : null
}

/** Momento (ms) daqui a `segundos`. */
export const daquiA = (segundos: number) => Date.now() + segundos * 1000

/** expiraEm null = a API não indicou a validade (código pedido antes). */
export type Envio = { expiraEm: number | null; reenviarEm: number }

export const envioDe = (r: RespostaRegisto): Envio => ({
  expiraEm: daquiA(r.expiresInSeconds),
  reenviarEm: daquiA(r.resendAfterSeconds),
})

/** Só os campos alterados: a API recusa um PATCH sem alterações. */
export function alteracoes(
  original: Pick<Utilizador, 'nome' | 'email'>,
  d: { nome: string; email: string; password?: string },
): DadosPerfilProprio {
  const r: DadosPerfilProprio = {}
  if (d.nome.trim() !== original.nome) r.nome = d.nome.trim()
  if (d.email.trim().toLowerCase() !== original.email.toLowerCase()) r.email = d.email.trim()
  if (d.password) r.password = d.password
  return r
}
