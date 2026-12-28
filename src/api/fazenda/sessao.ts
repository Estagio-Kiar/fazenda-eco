import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { eErro } from './cliente'
import { campo, texto, type Registo } from './normalizar'
import { fazendaApi } from './recursos'

/** Utilizador da sessão actual (GET /auth/me). null = sem sessão. */
export const consultaSessao = queryOptions({
  queryKey: ['sessao'],
  queryFn: async () => {
    try {
      const r = await fazendaApi.auth.eu()
      return utilizadorDe(r)
    } catch (e) {
      if (eErro(e, 401)) return null
      throw e
    }
  },
  staleTime: 60_000,
  retry: (n, e) => !eErro(e, 401) && n < 1,
})

/** /auth/me pode devolver o utilizador directamente ou dentro de "user". */
export function utilizadorDe(r: unknown): Registo | null {
  if (!r || typeof r !== 'object') return null
  const u = campo(r, 'user', 'utilizador', 'data')
  return (u && typeof u === 'object' ? u : r) as Registo
}

/** Nome do perfil de acesso, se a API o incluir na resposta. */
export function perfilDe(u: unknown) {
  const v = campo(u, 'perfil.nome', 'perfilNome', 'perfil', 'profile.name', 'profile', 'role')
  if (typeof v === 'string') return v
  const roles = campo(u, 'roles', 'perfis')
  if (Array.isArray(roles))
    return roles.map((r) => (typeof r === 'string' ? r : texto(r, 'nome', 'name'))).join(', ')
  return ''
}

/** true / false quando se sabe; undefined quando a resposta não indica o perfil. */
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
    nome: texto(utilizador, 'nome', 'name', 'email'),
  }
}

export function useTerminarSessao() {
  const qc = useQueryClient()
  return useCallback(async () => {
    try {
      await fazendaApi.auth.sair()
    } finally {
      qc.setQueryData(consultaSessao.queryKey, null)
      qc.removeQueries({ predicate: (q) => q.queryKey[0] === 'admin' || q.queryKey[0] === 'conta' })
    }
  }, [qc])
}
