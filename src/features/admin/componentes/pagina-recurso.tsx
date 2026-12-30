import { zodResolver } from '@hookform/resolvers/zod'
import type { QueryKey } from '@tanstack/react-query'
import { Pencil, Plus, RefreshCw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm, type FieldValues, type UseFormReturn } from 'react-hook-form'
import type { z } from 'zod'
import { idDe, type Registo } from '@/api/fazenda/normalizar'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { useListaApi } from '../consultas'
import { CabecalhoPagina } from './cabecalho-pagina'
import { DetalheRegisto } from './detalhe-registo'
import { ErroConsulta } from './estado-consulta'
import { DialogoFormulario } from './formulario'
import { aplicarErros } from '@/lib/erros-formulario'
import { useMutacao } from './mutacao'
import { TabelaAdmin, type Coluna } from './tabela'

export type Modo = 'criar' | 'editar'

export type ConfigRecurso = {
  titulo: string
  singular: string
  descricao?: ReactNode
  chave: QueryKey
  listar: () => Promise<unknown>
  colunas: Coluna<Registo>[]
  criar?: (d: FieldValues) => Promise<unknown>
  actualizar?: (id: string, d: FieldValues) => Promise<unknown>
  esquemaCriar?: z.ZodType<FieldValues>
  esquemaEditar?: z.ZodType<FieldValues>
  /** Valores do formulário ao editar um registo existente. */
  paraFormulario?: (r: Registo) => FieldValues
  Campos?: (p: { form: UseFormReturn<FieldValues>; modo: Modo }) => ReactNode
  /** Botões extra no painel de detalhe (ex.: desactivar, decidir). */
  AccoesDetalhe?: (p: { registo: Registo; fechar: () => void }) => ReactNode
  aviso?: ReactNode
  /** Outras chaves a actualizar depois de gravar. */
  invalidarTambem?: QueryKey[]
}

/** Página de gestão genérica: tabela, detalhe, criar e editar, ligada a endpoints da API. */
export function PaginaRecurso(c: ConfigRecurso) {
  const q = useListaApi(c.chave, c.listar)
  const [aberto, setAberto] = useState<Registo | null>(null)
  const [modo, setModo] = useState<Modo | null>(null)
  const esquema = modo === 'editar' ? (c.esquemaEditar ?? c.esquemaCriar) : c.esquemaCriar
  const form = useForm<FieldValues>({
    resolver: esquema ? zodResolver(esquema as never) : undefined,
  })

  const invalidar = [c.chave, ...(c.invalidarTambem ?? [])]
  const m = useMutacao({
    fn: (d: FieldValues) =>
      modo === 'editar' && aberto && c.actualizar ? c.actualizar(idDe(aberto), d) : c.criar!(d),
    invalidar,
    sucesso: modo === 'editar' ? `${c.singular} actualizado.` : `${c.singular} criado.`,
    aoConcluir: (r) => {
      setModo(null)
      if (aberto && r && typeof r === 'object') setAberto({ ...aberto, ...(r as Registo) })
    },
  })

  const abrirForm = (novoModo: Modo) => {
    m.reset()
    form.reset(novoModo === 'editar' && aberto ? (c.paraFormulario?.(aberto) ?? {}) : {})
    setModo(novoModo)
  }

  return (
    <>
      <CabecalhoPagina
        titulo={c.titulo}
        descricao={c.descricao}
        accoes={
          <>
            <Button variant="outline" onClick={() => q.refetch()} disabled={q.isFetching}>
              <RefreshCw className={cn(q.isFetching && 'animate-spin')} /> Actualizar
            </Button>
            {c.criar && (
              <Button
                onClick={() => {
                  setAberto(null)
                  abrirForm('criar')
                }}
              >
                <Plus /> Novo {c.singular.toLowerCase()}
              </Button>
            )}
          </>
        }
      />
      {c.aviso && <div className="mb-4">{c.aviso}</div>}
      {q.isError ? (
        <ErroConsulta erro={q.error} aoTentar={() => q.refetch()} />
      ) : (
        <TabelaAdmin
          linhas={q.data?.itens ?? []}
          carregando={q.isPending}
          colunas={c.colunas}
          chave={(r, i) => idDe(r) || String(i)}
          aoAbrir={setAberto}
        />
      )}

      <Sheet open={!!aberto && modo === null} onOpenChange={(v) => !v && setAberto(null)}>
        {aberto && (
          <SheetContent
            title={c.singular}
            description={<span className="font-mono text-xs">{idDe(aberto)}</span>}
            footer={
              <div className="flex flex-wrap justify-end gap-2">
                {c.AccoesDetalhe && (
                  <c.AccoesDetalhe registo={aberto} fechar={() => setAberto(null)} />
                )}
                {c.actualizar && (
                  <Button onClick={() => abrirForm('editar')}>
                    <Pencil /> Editar
                  </Button>
                )}
              </div>
            }
          >
            <DetalheRegisto registo={aberto} />
          </SheetContent>
        )}
      </Sheet>

      {c.Campos && (
        <DialogoFormulario
          aberto={modo !== null}
          aoMudar={(v) => !v && setModo(null)}
          titulo={
            modo === 'editar'
              ? `Editar ${c.singular.toLowerCase()}`
              : `Novo ${c.singular.toLowerCase()}`
          }
          aEnviar={m.isPending}
          erro={m.error}
          largo
          aoSubmeter={form.handleSubmit((d) =>
            m.mutate(d, { onError: (e) => aplicarErros(e, form.setError) }),
          )}
        >
          <c.Campos form={form} modo={modo ?? 'criar'} />
        </DialogoFormulario>
      )}
    </>
  )
}
