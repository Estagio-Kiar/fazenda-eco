import { criarApiHttp } from './api-http'
import type { ApiLoja } from './contrato'
import { apiMock } from './mock/api-mock'

const url = import.meta.env.VITE_API_URL as string | undefined
const forcarMock = import.meta.env.VITE_USE_MOCK !== 'false'

/**
 * Montra da loja (catálogo, cabazes, cupões, zonas): usa a base local, gerida em /admin/loja,
 * excepto com VITE_USE_MOCK=false. O painel e a conta do cliente usam sempre a Fazenda Eco API
 * (src/api/fazenda).
 */
export const usandoMock = forcarMock || !url
export const api: ApiLoja = usandoMock ? apiMock : criarApiHttp(url!)

export { ErroApi } from './contrato'
export type * from './tipos'
