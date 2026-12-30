import { useQueryClient } from '@tanstack/react-query'
import { ExternalLink, LogOut, Menu, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { EVENTO_SESSAO_EXPIRADA } from '@/api/fazenda/cliente'
import { perfilDe, useSessao, useTerminarSessao } from '@/features/identity/sessao'
import { MarcaFazenda } from '@/components/layout/logo'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Toaster } from '@/components/ui/sonner'
import { cn } from '@/lib/utils'
import { Aviso } from '@/components/ui/aviso'
import { MENU_ADMIN } from './navegacao'

function Menus({ aoNavegar }: { aoNavegar?: () => void }) {
  return (
    <nav aria-label="Painel de gestão" className="space-y-5">
      {MENU_ADMIN.map((g) => (
        <div key={g.grupo}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            {g.grupo}
          </p>
          <ul className="space-y-0.5">
            {g.itens.map(({ para, rotulo, icone: Icone, exacto }) => (
              <li key={para}>
                <NavLink
                  to={para}
                  end={exacto}
                  onClick={aoNavegar}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-menta text-floresta'
                        : 'text-muted-foreground hover:bg-nevoa hover:text-floresta',
                    )
                  }
                >
                  <Icone className="size-4 shrink-0" />
                  {rotulo}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

/** Painel de gestão (/admin). Só entra quem tem sessão; as operações exigem o perfil ADMINISTRADOR. */
export default function LayoutAdmin() {
  const sessao = useSessao()
  const local = useLocation()
  const navegar = useNavigate()
  const qc = useQueryClient()
  const sair = useTerminarSessao()
  const [menu, setMenu] = useState(false)

  // Um pedido protegido respondeu 401: a sessão terminou (ex.: expirou ou foi revogada).
  useEffect(() => {
    const aoExpirar = () => {
      qc.setQueryData(['sessao'], null)
      toast.warning('A sessão terminou. Entre de novo para continuar.')
    }
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar)
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar)
  }, [qc])

  if (sessao.isPending)
    return (
      <div className="flex min-h-dvh items-center justify-center bg-nevoa p-6">
        <div className="w-full max-w-sm space-y-3 text-center">
          <MarcaFazenda className="mx-auto size-12" />
          <p className="text-sm text-muted-foreground">A verificar a sessão…</p>
          <Skeleton className="h-2 w-full" />
        </div>
      </div>
    )

  if (sessao.isError)
    return (
      <div className="flex min-h-dvh items-center justify-center bg-nevoa p-6">
        <Aviso
          tipo="erro"
          titulo="Não foi possível contactar a API"
          className="max-w-md bg-background"
          accao={<Button onClick={() => sessao.refetch()}>Tentar de novo</Button>}
        >
          {sessao.error.message}
        </Aviso>
      </div>
    )

  if (!sessao.autenticado)
    return (
      <Navigate
        to={`/admin/entrar?voltar=${encodeURIComponent(local.pathname + local.search)}`}
        replace
      />
    )

  const terminar = async () => {
    await sair()
    navegar('/admin/entrar', { replace: true })
  }

  const perfil = perfilDe(sessao.utilizador)

  return (
    <div className="min-h-dvh bg-nevoa/60">
      <title>Painel de gestão — Fazenda</title>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-menta bg-background lg:flex">
        <Link
          to="/admin"
          className="flex h-16 items-center gap-2 border-b border-menta px-5 font-bold text-floresta"
        >
          <MarcaFazenda className="size-7" /> Fazenda · Gestão
        </Link>
        <div className="flex-1 overflow-y-auto p-3">
          <Menus />
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-menta bg-background/90 px-4 backdrop-blur sm:px-6">
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger
              aria-label="Abrir menu"
              className="-ml-2 rounded-md p-2 text-floresta hover:bg-nevoa lg:hidden"
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="left" title="Fazenda · Gestão">
              <Menus aoNavegar={() => setMenu(false)} />
            </SheetContent>
          </Sheet>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-floresta">
              {sessao.nome || 'Administrador'}
            </p>
            {perfil && <p className="truncate text-xs text-muted-foreground">{perfil}</p>}
          </div>
          <Link
            to="/"
            target="_blank"
            className="hidden items-center gap-1 text-sm text-muted-foreground hover:text-floresta sm:flex"
          >
            Ver loja <ExternalLink className="size-3.5" />
          </Link>
          <Button variant="outline" size="sm" onClick={terminar}>
            <LogOut /> Sair
          </Button>
        </header>

        <main id="conteudo" className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          {sessao.admin === false && (
            <Aviso
              tipo="alerta"
              titulo="Esta conta não tem o perfil ADMINISTRADOR"
              className="mb-6"
            >
              <ShieldAlert className="mr-1 inline size-4" />
              Pode consultar o painel, mas a API recusa (403) as operações de gestão. Peça a um
              administrador para mudar o seu perfil em Utilizadores.
            </Aviso>
          )}
          <Outlet />
        </main>
      </div>
      <Toaster position="top-right" />
    </div>
  )
}
