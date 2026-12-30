import { ArrowLeft, LockKeyhole } from 'lucide-react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { MarcaFazenda } from '@/components/layout/logo'
import { Toaster } from '@/components/ui/sonner'
import { FormularioEntrar } from '@/features/identity/componentes/formulario-entrar'
import { useSessao } from '@/features/identity/sessao'

export default function PaginaEntrarAdmin() {
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const sessao = useSessao()
  const voltar = params.get('voltar')?.startsWith('/admin') ? params.get('voltar')! : '/admin'

  if (sessao.autenticado) return <Navigate to={voltar} replace />

  return (
    <div className="flex min-h-dvh items-center justify-center bg-nevoa p-4">
      <title>Entrar no painel — Fazenda</title>
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <MarcaFazenda className="mx-auto size-12" />
          <h1 className="mt-3 text-2xl font-bold">Painel de gestão</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Entre com uma conta com perfil de administrador.
          </p>
        </div>
        <div className="rounded-2xl border border-menta bg-background p-6 shadow-sm">
          <FormularioEntrar aoEntrar={() => navegar(voltar, { replace: true })} />
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <LockKeyhole className="size-3.5" /> Sessão segura por cookie, sem guardar a palavra-passe
          no navegador.
        </p>
        <Link
          to="/"
          className="mt-6 flex items-center justify-center gap-1 text-sm text-primary hover:underline"
        >
          <ArrowLeft className="size-4" /> Voltar à loja
        </Link>
      </div>
      <Toaster position="top-center" />
    </div>
  )
}
