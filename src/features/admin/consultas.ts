import { useQuery, type QueryKey } from '@tanstack/react-query'
import { paraLista, type Lista, type Registo } from '@/api/fazenda/normalizar'

/** Chaves das consultas do painel (todas começam por "admin", para limpar ao terminar sessão). */
export const K = {
  utilizadores: ['admin', 'utilizadores'],
  perfis: ['admin', 'perfis'],
  permissoes: ['admin', 'permissoes'],
  clientes: ['admin', 'clientes'],
  b2b: ['admin', 'b2b'],
  funcionarios: ['admin', 'funcionarios'],
  contactos: ['admin', 'contactos'],
  associacoes: ['admin', 'associacoes'],
  encomendas: ['admin', 'encomendas'],
  catalogo: ['admin', 'catalogo'],
  conta: ['admin', 'conta'],
  saude: ['admin', 'saude'],
} as const satisfies Record<string, QueryKey>

export function useListaApi(chave: QueryKey, fn: () => Promise<unknown>, activa = true) {
  return useQuery<Lista<Registo>>({
    queryKey: chave,
    queryFn: async () => paraLista(await fn()),
    enabled: activa,
  })
}
