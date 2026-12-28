import { formatarData, rotuloEnum } from '@/api/fazenda/normalizar'

const DATA = /^\d{4}-\d{2}-\d{2}T/

function Valor({ v }: { v: unknown }) {
  if (v === null || v === undefined || v === '')
    return <span className="text-muted-foreground">—</span>
  if (typeof v === 'boolean') return <span>{v ? 'Sim' : 'Não'}</span>
  if (typeof v === 'string' && DATA.test(v)) return <span>{formatarData(v)}</span>
  if (typeof v === 'string' || typeof v === 'number')
    return <span className="break-all">{String(v)}</span>
  if (Array.isArray(v))
    return v.length === 0 ? (
      <span className="text-muted-foreground">(vazio)</span>
    ) : (
      <ol className="space-y-2">
        {v.map((x, i) => (
          <li key={i} className="rounded-lg border border-menta p-2">
            <Valor v={x} />
          </li>
        ))}
      </ol>
    )
  return <DetalheRegisto registo={v as Record<string, unknown>} aninhado />
}

/** Mostra todos os campos devolvidos pela API (os esquemas das respostas ainda não estão no Swagger). */
export function DetalheRegisto({
  registo,
  aninhado = false,
}: {
  registo: Record<string, unknown>
  aninhado?: boolean
}) {
  const entradas = Object.entries(registo ?? {}).filter(
    ([k]) => !/password|hash|secret|segredo/i.test(k),
  )
  return (
    <dl
      className={
        aninhado
          ? 'space-y-1 text-xs'
          : 'divide-y divide-menta rounded-xl border border-menta text-sm'
      }
    >
      {entradas.map(([k, v]) => (
        <div
          key={k}
          className={
            aninhado
              ? 'grid grid-cols-[minmax(90px,35%)_1fr] gap-2'
              : 'grid grid-cols-[minmax(120px,35%)_1fr] gap-3 px-4 py-2.5'
          }
        >
          <dt className="font-medium text-muted-foreground">
            {rotuloEnum(k.replace(/([a-z])([A-Z])/g, '$1_$2'))}
          </dt>
          <dd className="min-w-0 text-floresta">
            <Valor v={v} />
          </dd>
        </div>
      ))}
    </dl>
  )
}
