import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'

/** Resposta simulada da API (sem credenciais reais nem rede). */
export type Rota = {
  metodo: string
  caminho: string | RegExp
  estado?: number
  corpo?: unknown | ((pedido: { url: string; corpo: unknown }) => unknown)
}

export function simularApi(rotas: Rota[]) {
  const chamadas: { metodo: string; url: string; corpo: unknown }[] = []
  const f = vi.spyOn(globalThis, 'fetch').mockImplementation(async (entrada, init) => {
    const url = String(entrada)
    const metodo = init?.method ?? 'GET'
    const corpo = init?.body ? JSON.parse(String(init.body)) : undefined
    chamadas.push({ metodo, url, corpo })
    const caminho = url.replace(/^\/api/, '').split('?')[0]
    const r = rotas.find(
      (x) =>
        x.metodo === metodo &&
        (typeof x.caminho === 'string' ? x.caminho === caminho : x.caminho.test(caminho)),
    )
    if (!r) throw new TypeError(`Sem simulação para ${metodo} ${url}`)
    const dados = typeof r.corpo === 'function' ? r.corpo({ url, corpo }) : r.corpo
    return new Response(dados === undefined ? '' : JSON.stringify(dados), {
      status: r.estado ?? 200,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  return { chamadas, fetch: f }
}

export function renderizar(ui: ReactNode, rota = '/') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return {
    qc,
    ...render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[rota]}>{ui}</MemoryRouter>
      </QueryClientProvider>,
    ),
  }
}

export const UTILIZADOR = {
  id: '6b1f0f5e-0000-4000-8000-000000000001',
  perfilId: '6b1f0f5e-0000-4000-8000-0000000000aa',
  email: 'maria@exemplo.ao',
  nome: 'Maria Silva',
  activo: true,
  emailVerified: true,
  ultimoAcessoEm: null,
  criadoEm: '2026-12-29T10:00:00.000Z',
  actualizadoEm: '2026-12-29T10:00:00.000Z',
  perfil: { id: '6b1f0f5e-0000-4000-8000-0000000000aa', nome: 'CLIENTE' },
}

export const SEM_SESSAO = {
  metodo: 'GET',
  caminho: '/auth/me',
  estado: 401,
  corpo: { message: 'Unauthorized', statusCode: 401, errorCode: 'missing_credentials' },
}
