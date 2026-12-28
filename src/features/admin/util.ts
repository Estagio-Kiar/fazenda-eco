import { numero } from '@/api/fazenda/normalizar'
import { formatarKz } from '@/lib/format'

/** Total de uma encomenda, qualquer que seja o nome do campo na resposta da API. */
export function totalEncomenda(e: unknown) {
  const v = numero(e, 'total', 'valorTotal', 'montanteTotal', 'montante', 'totalGeral')
  return v == null ? '—' : formatarKz(v)
}
