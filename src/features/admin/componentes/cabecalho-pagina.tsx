import type { ReactNode } from 'react'

export function CabecalhoPagina({
  titulo,
  descricao,
  accoes,
}: {
  titulo: ReactNode
  descricao?: ReactNode
  accoes?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <h1 className="text-2xl font-bold sm:text-3xl">{titulo}</h1>
        {descricao && <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {accoes && <div className="flex flex-wrap gap-2">{accoes}</div>}
    </div>
  )
}
