import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Cabaz, Categoria, Cupao, Produto, ZonaEntrega } from '../tipos'
import * as exemplo from './dados'

/**
 * Base de dados LOCAL da montra da loja (produtos, cabazes, cupões e zonas de entrega).
 *
 * A Fazenda Eco API ainda só tem leitura do catálogo e não tem endpoints para cupões, cabazes nem
 * zonas de entrega. Até existirem, o painel /admin gere estes dados aqui, guardados no navegador,
 * e a loja (em modo mock) lê-os daqui. Quando a API tiver escrita, as mesmas páginas do painel
 * passam a chamar a API.
 */

type Dados = {
  produtos: Produto[]
  cabazes: Cabaz[]
  categorias: Categoria[]
  cupoes: Cupao[]
  zonasEntrega: ZonaEntrega[]
}

type Colecao = keyof Dados

type EstadoBase = Dados & {
  guardar: <C extends Colecao>(colecao: C, item: Dados[C][number]) => void
  remover: (colecao: Colecao, chave: string) => void
  repor: () => void
}

const copiaExemplo = (): Dados =>
  structuredClone({
    produtos: exemplo.produtos,
    cabazes: exemplo.cabazes,
    categorias: exemplo.categorias,
    cupoes: exemplo.cupoes,
    zonasEntrega: exemplo.zonasEntrega,
  })

/** Chave única de cada registo: id, ou código no caso dos cupões. */
export const chaveDe = (item: object) =>
  'codigo' in item ? String((item as Cupao).codigo) : String((item as { id: string }).id)

export const useBaseLocal = create<EstadoBase>()(
  persist(
    (set) => ({
      ...copiaExemplo(),
      guardar(colecao, item) {
        set((s) => {
          const lista = s[colecao] as object[]
          const k = chaveDe(item)
          const existe = lista.some((x) => chaveDe(x) === k)
          return {
            [colecao]: existe ? lista.map((x) => (chaveDe(x) === k ? item : x)) : [...lista, item],
          } as Partial<Dados>
        })
      },
      remover(colecao, chave) {
        set(
          (s) =>
            ({
              [colecao]: (s[colecao] as object[]).filter((x) => chaveDe(x) !== chave),
            }) as Partial<Dados>,
        )
      },
      repor() {
        set(copiaExemplo())
      },
    }),
    { name: 'fazenda-base-local', version: 1 },
  ),
)

export const base = () => useBaseLocal.getState()
