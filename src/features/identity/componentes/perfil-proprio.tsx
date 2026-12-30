import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BadgeCheck, CircleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { formatarData } from '@/api/fazenda/normalizar'
import { Aviso } from '@/components/ui/aviso'
import { Button } from '@/components/ui/button'
import { CampoTexto } from '@/components/ui/campos'
import { ErrosApi } from '@/components/ui/erros-api'
import { Skeleton } from '@/components/ui/skeleton'
import { aplicarErros } from '@/lib/erros-formulario'
import { identityApi } from '../api'
import { esquemaPerfilProprio } from '../esquemas'
import { consultaSessao } from '../sessao'
import { alteracoes, chavePerfilProprio } from '../regras'

/**
 * Consulta e edição do perfil próprio (GET e PATCH /identity/users/me).
 * Mudar a palavra-passe termina todas as sessões na API, incluindo esta.
 */
export function PerfilProprio() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: chavePerfilProprio, queryFn: identityApi.perfilProprio.obter })
  const [erro, setErro] = useState<unknown>(null)
  const f = useForm({ resolver: zodResolver(esquemaPerfilProprio) })
  const { reset } = f

  useEffect(() => {
    if (q.data) reset({ nome: q.data.nome, email: q.data.email, password: '', confirmPassword: '' })
  }, [q.data, reset])

  const guardar = f.handleSubmit(async (d) => {
    if (!q.data) return
    setErro(null)
    const corpo = alteracoes(q.data, d)
    if (!Object.keys(corpo).length) {
      toast('Não alterou nenhum dado.')
      return
    }
    try {
      await identityApi.perfilProprio.actualizar(corpo)
      if (corpo.password) {
        qc.setQueryData(consultaSessao.queryKey, null)
        qc.removeQueries({ queryKey: ['identity'] })
        toast.success('Palavra-passe alterada. Entre de novo com a nova palavra-passe.')
        return
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: chavePerfilProprio }),
        qc.invalidateQueries({ queryKey: consultaSessao.queryKey }),
      ])
      toast.success('Dados actualizados.')
    } catch (e) {
      aplicarErros(e, f.setError)
      setErro(e)
    }
  })

  if (q.isPending) return <Skeleton className="h-72 rounded-xl" />
  if (q.isError)
    return (
      <Aviso
        tipo="erro"
        titulo="Não foi possível carregar os seus dados."
        accao={
          <Button size="sm" variant="outline" onClick={() => q.refetch()}>
            Tentar de novo
          </Button>
        }
      >
        {q.error.message}
      </Aviso>
    )

  const e = f.formState.errors
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-nevoa p-4 text-sm">
        <div>
          <dt className="text-muted-foreground">Tipo de conta</dt>
          <dd className="font-medium">{q.data.perfil?.nome ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">E-mail</dt>
          <dd className="flex items-center gap-1 font-medium">
            {q.data.emailVerified ? (
              <>
                <BadgeCheck className="size-4 text-primary" /> Confirmado
              </>
            ) : (
              <>
                <CircleAlert className="size-4 text-amarelo" /> Por confirmar
              </>
            )}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted-foreground">Cliente desde</dt>
          <dd className="font-medium">{formatarData(q.data.criadoEm)}</dd>
        </div>
      </dl>
      <form onSubmit={guardar} noValidate className="space-y-4" aria-label="Os meus dados">
        <CampoTexto nome="nome" rotulo="Nome" autoComplete="name" erros={e} registar={f.register} />
        <CampoTexto
          nome="email"
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          erros={e}
          registar={f.register}
        />
        <CampoTexto
          nome="password"
          rotulo="Nova palavra-passe"
          type="password"
          autoComplete="new-password"
          ajuda="Deixe em branco para manter. Ao mudar, todas as sessões terminam e tem de entrar de novo."
          erros={e}
          registar={f.register}
        />
        <CampoTexto
          nome="confirmPassword"
          rotulo="Confirmar nova palavra-passe"
          type="password"
          autoComplete="new-password"
          erros={e}
          registar={f.register}
        />
        <ErrosApi erro={erro} />
        <Button type="submit" disabled={f.formState.isSubmitting}>
          {f.formState.isSubmitting ? 'A guardar…' : 'Guardar alterações'}
        </Button>
      </form>
    </div>
  )
}
