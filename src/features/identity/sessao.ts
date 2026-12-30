import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect } from 'react'
import { EVENTO_SESSAO_EXPIRADA, eErro } from '@/api/fazenda/cliente'
import { campo, texto } from '@/api/fazenda/normalizar'
import { identityApi } from './api'
import type { Utilizador } from './tipos'

/**
 * Sessão actual, sempre lida da API (GET /auth/me). O cookie "sid" é gerido pelo back-end;
 * o front-end não guarda credenciais nem a sessão no armazenamento local.
 * null = sem sessão.
 */
export const consultaSessao = queryOptions({
  queryKey: ['sessao'],
  queryFn: async (): Promise<Utilizador | null> => {
    try {
      return await identityApi.auth.eu()
    } catch (e) {
      if (eErro(e, 401)) return null
      throw e
    }
  },
  staleTime: 60_000,
  retry: (n, e) => !eErro(e, 401) && n < 1,
})

/** Algumas respostas trazem o utilizador dentro de "user" (sign-in, sign-up/verify). */
export function utilizadorDe(r: unknown) {
  if (!r || typeof r !== 'object') return null
  const u = campo(r, 'user')
  return (u && typeof u === 'object' ? u : r) as Record<string, unknown>
}

/** Nome do perfil de acesso: "perfil.nome" em /auth/me, "roles" no sign-in. */
export function perfilDe(u: unknown) {
  const v = campo(u, 'perfil.nome', 'perfil')
  if (typeof v === 'string') return v
  const roles = campo(u, 'roles')
  if (Array.isArray(roles))
    return roles.map((r) => (typeof r === 'string' ? r : texto(r, 'nome'))).join(', ')
  return ''
}

/**
 * true / false quando a resposta indica o perfil; undefined quando não indica.
 * Serve só para a navegação: a autorização efectiva é sempre da API (403).
 */
export function eAdministrador(u: unknown): boolean | undefined {
  const p = perfilDe(u)
  if (!p) return undefined
  return /ADMIN/i.test(p)
}

export function useSessao() {
  const q = useQuery(consultaSessao)
  const utilizador = q.data ?? null
  return {
    ...q,
    utilizador,
    autenticado: !!utilizador,
    admin: utilizador ? eAdministrador(utilizador) : false,
    nome: utilizador?.nome || utilizador?.email || '',
  }
}

/** Confirma a sessão criada pela API (sign-in, verificação do registo ou Google). */
export function useActualizarSessao() {
  const qc = useQueryClient()
  // Pede sempre /auth/me de novo, mesmo que nenhum ecrã esteja a observar a sessão.
  return useCallback(() => qc.fetchQuery({ ...consultaSessao, staleTime: 0 }), [qc])
}

/** POST /auth/sign-out e limpeza dos dados privados em memória. */
export function useTerminarSessao() {
  const qc = useQueryClient()
  return useCallback(async () => {
    try {
      await identityApi.auth.sair()
    } finally {
      qc.setQueryData(consultaSessao.queryKey, null)
      qc.removeQueries({
        predicate: (q) => ['admin', 'conta', 'identity'].includes(String(q.queryKey[0])),
      })
    }
  }, [qc])
}

/**
 * Quando um pedido protegido responde 401, a sessão terminou na API (expirou, foi terminada
 * noutro dispositivo ou a palavra-passe mudou): volta-se ao estado sem sessão.
 */
export function useAoExpirarSessao(aoExpirar?: () => void) {
  const qc = useQueryClient()
  useEffect(() => {
    const tratar = () => {
      if (!qc.getQueryData(consultaSessao.queryKey)) return
      qc.setQueryData(consultaSessao.queryKey, null)
      qc.removeQueries({ queryKey: ['identity'] })
      aoExpirar?.()
    }
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, tratar)
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, tratar)
  }, [qc, aoExpirar])
}
