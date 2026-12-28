import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { ErroHttp } from '@/api/fazenda/cliente'
import { fazendaApi } from '@/api/fazenda/recursos'
import { consultaSessao, useSessao, utilizadorDe } from '@/api/fazenda/sessao'
import { MarcaFazenda } from '@/components/layout/logo'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { CampoTexto } from './componentes/campos'
import { ErrosApi } from './componentes/formulario'
import { aplicarErros } from './componentes/mutacao'
import { codigo2fa, email, opcional } from './esquemas'

const esquema = z.object({
  email,
  password: z.string().min(1, 'Introduza a palavra-passe.').max(128),
  twoFactorCode: opcional(codigo2fa),
})

/** Formulário de entrada partilhado pelo painel e pela conta do cliente. */
export function FormularioEntrar({ aoEntrar }: { aoEntrar: () => void }) {
  const qc = useQueryClient()
  const [pedir2fa, setPedir2fa] = useState(false)
  const [erro, setErro] = useState<unknown>(null)
  const form = useForm({ resolver: zodResolver(esquema) })
  const { register, handleSubmit, formState, setError } = form

  const submeter = handleSubmit(async (d) => {
    setErro(null)
    try {
      const r = await fazendaApi.auth.entrar(d)
      const u = utilizadorDe(r)
      // Confirma a sessão pelo cookie (Sprint 05: sessão validada pela rota /auth/me).
      await qc.invalidateQueries({ queryKey: consultaSessao.queryKey })
      if (u && !qc.getQueryData(consultaSessao.queryKey))
        qc.setQueryData(consultaSessao.queryKey, u)
      aoEntrar()
    } catch (e) {
      const precisa2fa =
        e instanceof ErroHttp &&
        (/two.?factor|2fa|mfa/i.test(e.codigo ?? '') ||
          e.detalhes.some((x) => /two.?factor|2fa|mfa|código/i.test(x)))
      if (precisa2fa && !pedir2fa) {
        setPedir2fa(true)
        setErro(null)
        return
      }
      aplicarErros(e, setError)
      setErro(
        e instanceof ErroHttp && e.estado === 401
          ? new ErroHttp(401, null, 'E-mail ou palavra-passe incorrectos, ou conta inactiva.')
          : e,
      )
    }
  })

  return (
    <form onSubmit={submeter} noValidate className="space-y-4">
      <CampoTexto
        nome="email"
        rotulo="E-mail"
        type="email"
        autoComplete="username"
        erros={formState.errors}
        registar={register}
      />
      <CampoTexto
        nome="password"
        rotulo="Palavra-passe"
        type="password"
        autoComplete="current-password"
        erros={formState.errors}
        registar={register}
      />
      {pedir2fa ? (
        <CampoTexto
          nome="twoFactorCode"
          rotulo="Código de verificação (2FA)"
          ajuda="Os 6 dígitos da sua aplicação de autenticação."
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          erros={formState.errors}
          registar={register}
        />
      ) : (
        <button
          type="button"
          className="text-xs text-primary underline-offset-4 hover:underline"
          onClick={() => setPedir2fa(true)}
        >
          A minha conta usa verificação em dois passos
        </button>
      )}
      <ErrosApi erro={erro} />
      <Button type="submit" size="lg" className="w-full" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? 'A entrar…' : 'Entrar'}
      </Button>
    </form>
  )
}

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
