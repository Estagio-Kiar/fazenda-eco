/**
 * A API ainda não publica os esquemas das respostas no Swagger (components.schemas está vazio).
 * Estas funções lêem as respostas de forma tolerante, aceitando os formatos mais prováveis,
 * para o painel funcionar mesmo que os nomes dos campos mudem ligeiramente.
 */

export type Registo = Record<string, unknown>

export type Lista<T = Registo> = { itens: T[]; total: number; pagina: number; limite: number }

export function paraLista<T = Registo>(x: unknown): Lista<T> {
  if (Array.isArray(x)) return { itens: x as T[], total: x.length, pagina: 1, limite: x.length }
  if (x && typeof x === 'object') {
    const o = x as Registo
    const itens = (o.items ?? o.itens ?? o.data ?? o.results ?? o.rows ?? []) as T[]
    const meta = (o.meta ?? o.pagination ?? {}) as Registo
    const total = Number(meta.total ?? o.total ?? itens.length)
    return {
      itens: Array.isArray(itens) ? itens : [],
      total: Number.isFinite(total) ? total : itens.length,
      pagina: Number(meta.page ?? meta.pagina ?? o.page ?? 1),
      limite: Number(meta.limit ?? meta.limite ?? o.limit ?? itens.length),
    }
  }
  return { itens: [], total: 0, pagina: 1, limite: 0 }
}

/** Primeiro valor definido entre vários caminhos possíveis ("perfil.nome", "perfilNome", …). */
export function campo(o: unknown, ...caminhos: string[]): unknown {
  for (const c of caminhos) {
    let v: unknown = o
    for (const parte of c.split('.')) {
      if (v == null || typeof v !== 'object') {
        v = undefined
        break
      }
      v = (v as Registo)[parte]
    }
    if (v !== undefined && v !== null && v !== '') return v
  }
  return undefined
}

export const texto = (o: unknown, ...c: string[]) => {
  const v = campo(o, ...c)
  return v == null ? '' : typeof v === 'object' ? '' : String(v)
}

export const idDe = (o: unknown) => texto(o, 'id', 'uuid', '_id')

/** Primeiros caracteres de um UUID, para mostrar em tabelas. */
export const idCurto = (id: string) => (id.length > 12 ? `${id.slice(0, 8)}…` : id)

/** Lê um booleano "activo" em várias formas (activo, ativo, active, estado = ACTIVO). */
export function estaActivo(o: unknown): boolean | undefined {
  const v = campo(o, 'activo', 'ativo', 'active', 'isActive')
  if (typeof v === 'boolean') return v
  const e = texto(o, 'estado', 'status').toUpperCase()
  if (e) return e === 'ACTIVO' || e === 'ATIVO' || e === 'ACTIVE'
  return undefined
}

export function formatarData(v: unknown) {
  if (typeof v !== 'string' && typeof v !== 'number') return ''
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  return d.toLocaleString('pt-AO', { dateStyle: 'short', timeStyle: 'short' })
}

const ROTULOS: Record<string, string> = {
  PENDENTE_APROVACAO: 'Pendente de aprovação',
  AGUARDANDO_PAGAMENTO: 'A aguardar pagamento',
  EM_PREPARACAO: 'Em preparação',
  PARCIALMENTE_PREPARADA: 'Parcialmente preparada',
  PRONTA_EXPEDICAO: 'Pronta para expedição',
  PARCIALMENTE_EXPEDIDA: 'Parcialmente expedida',
  EM_ENTREGA: 'Em entrega',
  PARCIALMENTE_ENTREGUE: 'Parcialmente entregue',
  PARCIALMENTE_REEMBOLSADO: 'Parcialmente reembolsado',
  WHATSAPP: 'WhatsApp',
  EMAIL: 'E-mail',
  'DATABASE UP': 'Disponível',
  UP: 'Disponível',
  OK: 'Disponível',
}

/** Converte valores da API ("PENDENTE_APROVACAO") em texto para o utilizador ("Pendente de aprovação"). */
export function rotuloEnum(v: string) {
  if (!v) return ''
  if (ROTULOS[v.toUpperCase()]) return ROTULOS[v.toUpperCase()]
  const t = v.replace(/_/g, ' ').toLowerCase()
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export const numero = (o: unknown, ...c: string[]) => {
  const v = campo(o, ...c)
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) ? n : undefined
}
