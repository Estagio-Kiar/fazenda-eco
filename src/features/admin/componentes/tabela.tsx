import { ChevronRight, Search } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export type Coluna<T> = {
  rotulo: string
  valor: (linha: T) => ReactNode
  /** Texto usado na pesquisa; por omissão converte o valor em texto. */
  pesquisa?: (linha: T) => string
  className?: string
}

/** Tabela do painel, com pesquisa local, estado vazio e linhas clicáveis. */
export function TabelaAdmin<T>({
  linhas,
  colunas,
  chave,
  aoAbrir,
  carregando,
  vazio = 'Ainda não há registos.',
  pesquisavel = true,
  accoes,
}: {
  linhas: T[]
  colunas: Coluna<T>[]
  chave: (linha: T, i: number) => string
  aoAbrir?: (linha: T) => void
  carregando?: boolean
  vazio?: ReactNode
  pesquisavel?: boolean
  accoes?: ReactNode
}) {
  const [termo, setTermo] = useState('')
  const filtradas = useMemo(() => {
    const t = termo.trim().toLowerCase()
    if (!t) return linhas
    return linhas.filter(
      (l) =>
        colunas.some((c) => {
          const v = c.pesquisa ? c.pesquisa(l) : c.valor(l)
          return (typeof v === 'string' || typeof v === 'number' ? String(v) : '')
            .toLowerCase()
            .includes(t)
        }) || JSON.stringify(l).toLowerCase().includes(t),
    )
  }, [linhas, colunas, termo])

  return (
    <div className="space-y-3">
      {(pesquisavel || accoes) && (
        <div className="flex flex-wrap items-center gap-2">
          {pesquisavel && (
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                placeholder="Pesquisar…"
                aria-label="Pesquisar na tabela"
                className="pl-9"
              />
            </div>
          )}
          <span className="text-xs text-muted-foreground">
            {carregando ? 'A carregar…' : `${filtradas.length} de ${linhas.length}`}
          </span>
          {accoes && <div className="ml-auto flex gap-2">{accoes}</div>}
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-menta bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-nevoa text-xs text-muted-foreground">
            <tr>
              {colunas.map((c) => (
                <th
                  key={c.rotulo}
                  scope="col"
                  className={cn('px-4 py-3 font-semibold', c.className)}
                >
                  {c.rotulo}
                </th>
              ))}
              {aoAbrir && <th className="w-8" aria-label="Abrir" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-menta">
            {carregando
              ? Array.from({ length: 5 }, (_, i) => (
                  <tr key={i}>
                    {colunas.map((c) => (
                      <td key={c.rotulo} className="px-4 py-3">
                        <Skeleton className="h-4 w-24" />
                      </td>
                    ))}
                    {aoAbrir && <td />}
                  </tr>
                ))
              : filtradas.map((l, i) => (
                  <tr
                    key={chave(l, i)}
                    onClick={aoAbrir ? () => aoAbrir(l) : undefined}
                    onKeyDown={aoAbrir ? (e) => e.key === 'Enter' && aoAbrir(l) : undefined}
                    tabIndex={aoAbrir ? 0 : undefined}
                    className={cn(
                      aoAbrir &&
                        'cursor-pointer outline-none hover:bg-nevoa focus-visible:bg-nevoa',
                    )}
                  >
                    {colunas.map((c) => (
                      <td key={c.rotulo} className={cn('px-4 py-3 align-middle', c.className)}>
                        {c.valor(l)}
                      </td>
                    ))}
                    {aoAbrir && (
                      <td className="pr-3 text-muted-foreground">
                        <ChevronRight className="size-4" />
                      </td>
                    )}
                  </tr>
                ))}
          </tbody>
        </table>
        {!carregando && filtradas.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            {linhas.length ? 'Nenhum registo corresponde à pesquisa.' : vazio}
          </p>
        )}
      </div>
    </div>
  )
}
