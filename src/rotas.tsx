import { createBrowserRouter, type RouteObject } from 'react-router'
import { LayoutRaiz } from '@/components/layout/layout-raiz'
import { PaginaEmBreve } from '@/features/em-breve/pagina-em-breve'
import PaginaNaoEncontrada from '@/features/em-breve/pagina-nao-encontrada'
import PaginaInicio from '@/features/inicio/pagina-inicio'

/** Cada página (excepto o início) é um ficheiro à parte, descarregado só quando é aberta. */
const pagina =
  (importar: () => Promise<{ default: React.ComponentType }>): RouteObject['lazy'] =>
  async () => ({ Component: (await importar()).default })

/** Painel de gestão (/admin): ligado à Fazenda Eco API, com layout e menu próprios. */
const admin: RouteObject = {
  path: 'admin',
  HydrateFallback: () => null,
  children: [
    { path: 'entrar', lazy: pagina(() => import('@/features/admin/pagina-entrar')) },
    {
      lazy: pagina(() => import('@/features/admin/layout-admin')),
      children: [
        { index: true, lazy: pagina(() => import('@/features/admin/paginas/visao-geral')) },
        { path: 'encomendas', lazy: pagina(() => import('@/features/admin/paginas/encomendas')) },
        {
          path: 'encomendas/:id',
          lazy: async () => ({
            Component: (await import('@/features/admin/paginas/encomendas')).DetalheEncomenda,
          }),
        },
        { path: 'catalogo', lazy: pagina(() => import('@/features/admin/paginas/catalogo')) },
        { path: 'loja', lazy: pagina(() => import('@/features/admin/paginas/montra')) },
        { path: 'clientes', lazy: pagina(() => import('@/features/admin/paginas/clientes')) },
        { path: 'b2b', lazy: pagina(() => import('@/features/admin/paginas/b2b')) },
        { path: 'associacoes', lazy: pagina(() => import('@/features/admin/paginas/associacoes')) },
        { path: 'contactos', lazy: pagina(() => import('@/features/admin/paginas/contactos')) },
        { path: 'credito', lazy: pagina(() => import('@/features/admin/paginas/credito')) },
        {
          path: 'utilizadores',
          lazy: pagina(() => import('@/features/admin/paginas/utilizadores')),
        },
        { path: 'perfis', lazy: pagina(() => import('@/features/admin/paginas/perfis')) },
        {
          path: 'funcionarios',
          lazy: pagina(() => import('@/features/admin/paginas/funcionarios')),
        },
        { path: 'conta', lazy: pagina(() => import('@/features/admin/paginas/conta')) },
        { path: '*', element: <PaginaNaoEncontrada /> },
      ],
    },
  ],
}

/** Rotas da loja (relatório, secção A.3) e do painel (Sprint 05). */
export const router = createBrowserRouter([
  admin,
  {
    element: <LayoutRaiz />,
    HydrateFallback: () => null,
    children: [
      { index: true, element: <PaginaInicio /> },
      { path: 'loja', lazy: pagina(() => import('@/features/catalogo/pagina-loja')) },
      { path: 'produto/:slug', lazy: pagina(() => import('@/features/produto/pagina-produto')) },
      { path: 'cabazes', lazy: pagina(() => import('@/features/cabazes/pagina-cabazes')) },
      { path: 'carrinho', lazy: pagina(() => import('@/features/carrinho/pagina-carrinho')) },
      { path: 'favoritos', lazy: pagina(() => import('@/features/favoritos/pagina-favoritos')) },
      { path: 'conta', lazy: pagina(() => import('@/features/identity/paginas/pagina-conta')) },
      {
        path: 'conta/empresa',
        lazy: pagina(() => import('@/features/identity/paginas/pagina-empresa')),
      },
      {
        path: 'checkout',
        element: (
          <PaginaEmBreve
            titulo="Checkout"
            parte="parte 7 (precisa do catálogo da API com produtos)"
          />
        ),
      },
      { path: 'guia', lazy: pagina(() => import('@/features/guia/pagina-guia')) },
      { path: '*', element: <PaginaNaoEncontrada /> },
    ],
  },
])
