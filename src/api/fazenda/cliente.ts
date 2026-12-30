/**
 * Cliente HTTP centralizado para a Fazenda Eco API (Sprint 05, Missão 03).
 *
 * - Base URL por variável de ambiente (VITE_API_URL). Por omissão usa "/api", que o Vite (em
 *   desenvolvimento) e o Render (em produção) encaminham para a API. Assim o cookie de sessão "sid"
 *   fica no mesmo domínio da loja e não depende de CORS nem de cookies de terceiros.
 * - Sessão por cookie: todos os pedidos levam credentials: 'include'.
 * - Erros normalizados em ErroHttp (400, 401, 403, 404, 409, 5xx e falhas de rede).
 */

export const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) || '/api').replace(
  /\/$/,
  '',
)

/** Disparado quando um pedido protegido responde 401 (sessão inexistente ou expirada). */
export const EVENTO_SESSAO_EXPIRADA = 'fazenda:sessao-expirada'

type Resposta = {
  message?: string | string[]
  error?: string
  statusCode?: number
  errorCode?: string
  /** Código de domínio, ex.: TWO_FACTOR_REQUIRED no início de sessão. */
  code?: string
}

const MENSAGENS: Record<number, string> = {
  400: 'Verifique os dados introduzidos.',
  401: 'Precisa de iniciar sessão.',
  403: 'Não tem permissão para fazer esta operação.',
  404: 'O registo não foi encontrado.',
  409: 'Já existe um registo com estes dados.',
  429: 'Demasiados pedidos. Aguarde um pouco e tente de novo.',
}

export class ErroHttp extends Error {
  readonly estado: number
  readonly codigo?: string
  /** Mensagens devolvidas pela API (a validação pode devolver várias). */
  readonly detalhes: string[]
  /** Erros por campo, quando a mensagem vem no formato "campo: texto". */
  readonly campos: Record<string, string>

  constructor(estado: number, corpo?: Resposta | null, mensagem?: string) {
    const detalhes =
      corpo?.message == null ? [] : Array.isArray(corpo.message) ? corpo.message : [corpo.message]
    const campos: Record<string, string> = {}
    for (const d of detalhes) {
      const m = /^([\w.[\]]+):\s*(.+)$/.exec(d)
      if (m) campos[m[1].split('.')[0]] ??= m[2]
    }
    const principal =
      mensagem ??
      (detalhes.length === 1 && !Object.keys(campos).length && estado !== 401
        ? detalhes[0]
        : undefined) ??
      MENSAGENS[estado] ??
      (estado >= 500
        ? 'O servidor teve um problema. Tente de novo dentro de momentos.'
        : 'Ocorreu um erro.')
    super(principal)
    this.name = 'ErroHttp'
    this.estado = estado
    this.codigo = corpo?.code ?? corpo?.errorCode
    this.detalhes = detalhes
    this.campos = campos
  }
}

export const eErro = (e: unknown, estado: number) => e instanceof ErroHttp && e.estado === estado

export function mensagemDeErro(e: unknown) {
  if (e instanceof ErroHttp) return e.message
  if (e instanceof Error) return e.message
  return 'Ocorreu um erro.'
}

type Opcoes = {
  corpo?: unknown
  query?: Record<string, string | number | boolean | undefined | null>
  sinal?: AbortSignal
  /** Não avisar a aplicação de sessão expirada (usado por /auth/me e pelo login). */
  silenciar401?: boolean
}

export async function pedido<T = unknown>(
  metodo: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  caminho: string,
  { corpo, query, sinal, silenciar401 }: Opcoes = {},
): Promise<T> {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(query ?? {})) if (v != null && v !== '') qs.set(k, String(v))
  const url = `${API_BASE}${caminho}${qs.size ? `?${qs}` : ''}`

  let res: Response
  try {
    res = await fetch(url, {
      method: metodo,
      credentials: 'include',
      headers:
        corpo === undefined
          ? { Accept: 'application/json' }
          : { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: sinal,
    })
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e
    throw new ErroHttp(
      0,
      null,
      'Sem ligação ao servidor. No plano gratuito do Render a API pode demorar até um minuto a arrancar; tente de novo.',
    )
  }

  const texto = await res.text()
  let dados: unknown = null
  if (texto) {
    try {
      dados = JSON.parse(texto)
    } catch {
      dados = texto
    }
  }

  if (!res.ok) {
    if (res.status === 401 && !silenciar401 && typeof window !== 'undefined')
      window.dispatchEvent(new CustomEvent(EVENTO_SESSAO_EXPIRADA))
    throw new ErroHttp(res.status, typeof dados === 'object' ? (dados as Resposta) : null)
  }
  return dados as T
}

export const http = {
  get: <T = unknown>(c: string, o?: Opcoes) => pedido<T>('GET', c, o),
  post: <T = unknown>(c: string, corpo?: unknown, o?: Opcoes) =>
    pedido<T>('POST', c, { ...o, corpo: corpo ?? {} }),
  patch: <T = unknown>(c: string, corpo?: unknown, o?: Opcoes) =>
    pedido<T>('PATCH', c, { ...o, corpo: corpo ?? {} }),
  delete: <T = unknown>(c: string, o?: Opcoes) => pedido<T>('DELETE', c, o),
}
