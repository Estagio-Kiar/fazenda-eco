import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyRound, ShieldCheck, ShieldOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { toast } from 'sonner'
import { campo, texto, type Registo } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { consultaSessao, perfilDe } from '@/api/fazenda/sessao'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Aviso } from '../componentes/aviso'
import { CabecalhoPagina } from '../componentes/cabecalho-pagina'
import { CampoTexto } from '../componentes/campos'
import { ErroConsulta } from '../componentes/estado-consulta'
import { ErrosApi } from '../componentes/formulario'
import { aplicarErros, useMutacao } from '../componentes/mutacao'
import { K } from '../consultas'
import { codigo2fa, confirmar, email, nome, opcional, palavraPasse, semVazios } from '../esquemas'

const esquemaDados = z
  .object({
    nome: opcional(nome()),
    email: opcional(email),
    password: opcional(palavraPasse),
    confirmPassword: opcional(palavraPasse),
  })
  .superRefine(confirmar)
const esquemaCodigo = z.object({ code: codigo2fa })

/** Procura em profundidade um texto que satisfaça o teste (ex.: o URI otpauth:// devolvido pela API). */
function procurar(o: unknown, teste: (s: string) => boolean): string | undefined {
  if (typeof o === 'string') return teste(o) ? o : undefined
  if (o && typeof o === 'object')
    for (const v of Object.values(o)) {
      const r = procurar(v, teste)
      if (r) return r
    }
  return undefined
}

/** Formulário "Os meus dados" (GET/PATCH /identity/users/me), usado no painel e na conta do cliente. */
export function MeusDados({ chave = K.conta }: { chave?: readonly unknown[] }) {
  const q = useQuery({ queryKey: [...chave, 'eu'], queryFn: fazendaApi.utilizadores.eu })
  const f = useForm({ resolver: zodResolver(esquemaDados) })
  const qc = useQueryClient()
  const m = useMutacao({
    fn: async (d: z.infer<typeof esquemaDados>) => {
      const { confirmPassword: _c, ...resto } = semVazios(d)
      await fazendaApi.utilizadores.actualizarEu(resto)
      return { mudouPalavraPasse: !!resto.password }
    },
    invalidar: [[...chave, 'eu']],
    aoConcluir: ({ mudouPalavraPasse }) => {
      if (mudouPalavraPasse) {
        // A API termina todas as sessões do utilizador, incluindo esta.
        qc.setQueryData(consultaSessao.queryKey, null)
        qc.removeQueries({
          predicate: (q) => q.queryKey[0] === 'admin' || q.queryKey[0] === 'conta',
        })
        toast.success('Palavra-passe alterada. Entre de novo com a nova palavra-passe.')
        return
      }
      toast.success('Dados actualizados.')
      qc.invalidateQueries({ queryKey: consultaSessao.queryKey })
      f.reset({ ...f.getValues(), password: '', confirmPassword: '' })
    },
  })
  useEffect(() => {
    if (q.data) f.reset({ nome: texto(q.data, 'nome'), email: texto(q.data, 'email') })
  }, [q.data, f])

  if (q.isPending) return <Skeleton className="h-64 rounded-2xl" />
  if (q.isError) return <ErroConsulta erro={q.error} aoTentar={() => q.refetch()} />
  return (
    <form
      onSubmit={f.handleSubmit((d) => m.mutate(d, { onError: (e) => aplicarErros(e, f.setError) }))}
      noValidate
      className="grid gap-4 sm:grid-cols-2"
    >
      <CampoTexto nome="nome" rotulo="Nome" erros={f.formState.errors} registar={f.register} />
      <CampoTexto
        nome="email"
        rotulo="E-mail"
        type="email"
        erros={f.formState.errors}
        registar={f.register}
      />
      <CampoTexto
        nome="password"
        rotulo="Nova palavra-passe"
        type="password"
        autoComplete="new-password"
        ajuda="Deixe em branco para manter. Ao mudar, todas as sessões terminam e tem de entrar de novo."
        erros={f.formState.errors}
        registar={f.register}
      />
      <CampoTexto
        nome="confirmPassword"
        rotulo="Confirmar palavra-passe"
        type="password"
        autoComplete="new-password"
        erros={f.formState.errors}
        registar={f.register}
      />
      <div className="sm:col-span-2">
        <ErrosApi erro={m.error} />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={m.isPending}>
          {m.isPending ? 'A guardar…' : 'Guardar alterações'}
        </Button>
      </div>
    </form>
  )
}

function DoisFactores() {
  const estado = useQuery({
    queryKey: [...K.conta, '2fa'],
    queryFn: fazendaApi.doisFactores.estado,
  })
  const [config, setConfig] = useState<Registo | null>(null)
  const [qr, setQr] = useState('')
  const f = useForm({ resolver: zodResolver(esquemaCodigo) })
  const activo = (() => {
    const v = campo(estado.data, 'enabled', 'activo', 'ativo', 'ativado', 'activado', 'isEnabled')
    return typeof v === 'boolean' ? v : undefined
  })()
  const invalidar = [[...K.conta, '2fa']]
  const mConfig = useMutacao({
    fn: () => fazendaApi.doisFactores.configurar(),
    aoConcluir: (r) => setConfig(r),
  })
  const mActivar = useMutacao({
    fn: (d: { code: string }) => fazendaApi.doisFactores.activar(d.code),
    invalidar,
    sucesso: 'Verificação em dois passos activada.',
    aoConcluir: () => {
      setConfig(null)
      f.reset({ code: '' })
    },
  })
  const mDesactivar = useMutacao({
    fn: (d: { code: string }) => fazendaApi.doisFactores.desactivar(d.code),
    invalidar,
    sucesso: 'Verificação em dois passos desactivada.',
    aoConcluir: () => f.reset({ code: '' }),
  })

  const uri = config ? procurar(config, (s) => s.startsWith('otpauth://')) : undefined
  const imagem = config ? procurar(config, (s) => s.startsWith('data:image')) : undefined
  const segredo = config ? texto(config, 'secret', 'segredo', 'base32') : ''

  useEffect(() => {
    if (!uri || imagem) return
    let vivo = true
    import('qrcode')
      .then((QR) => QR.toDataURL(uri, { margin: 1, width: 220 }))
      .then((u) => vivo && setQr(u))
    return () => {
      vivo = false
    }
  }, [uri, imagem])

  if (estado.isPending) return <Skeleton className="h-32 rounded-2xl" />
  if (estado.isError) return <ErroConsulta erro={estado.error} aoTentar={() => estado.refetch()} />

  const mutacao = activo ? mDesactivar : mActivar
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm">
        {activo ? (
          <ShieldCheck className="size-5 text-primary" />
        ) : (
          <ShieldOff className="size-5 text-muted-foreground" />
        )}
        {activo === undefined
          ? 'Estado devolvido pela API:'
          : activo
            ? 'Activa nesta conta.'
            : 'Desactivada nesta conta.'}
      </p>
      {activo === undefined && (
        <pre className="overflow-x-auto rounded-lg bg-nevoa p-3 text-xs">
          {JSON.stringify(estado.data, null, 2)}
        </pre>
      )}

      {!activo && !config && (
        <Button onClick={() => mConfig.mutate(undefined)} disabled={mConfig.isPending}>
          <KeyRound /> {mConfig.isPending ? 'A preparar…' : 'Configurar verificação em dois passos'}
        </Button>
      )}
      <ErrosApi erro={mConfig.error} />

      {config && (
        <Aviso titulo="1. Leia o código na sua aplicação de autenticação">
          <div className="mt-2 flex flex-wrap items-start gap-4">
            {(imagem || qr) && (
              <img
                src={imagem || qr}
                alt="Código QR para a aplicação de autenticação"
                className="size-44 rounded-lg border border-menta bg-white p-1"
              />
            )}
            <div className="min-w-0 text-xs">
              <p>Use Google Authenticator, Microsoft Authenticator ou semelhante.</p>
              {segredo && (
                <p className="mt-2">
                  Ou introduza a chave:{' '}
                  <code className="rounded bg-background px-1 py-0.5 break-all">{segredo}</code>
                </p>
              )}
              {!imagem && !qr && !segredo && (
                <pre className="mt-2 overflow-x-auto">{JSON.stringify(config, null, 2)}</pre>
              )}
            </div>
          </div>
        </Aviso>
      )}

      {(config || activo) && (
        <form
          onSubmit={f.handleSubmit((d) =>
            mutacao.mutate(d, { onError: (e) => aplicarErros(e, f.setError) }),
          )}
          noValidate
          className="flex max-w-sm items-end gap-3"
        >
          <CampoTexto
            nome="code"
            rotulo={activo ? 'Código para desactivar' : '2. Código de 6 dígitos'}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            erros={f.formState.errors}
            registar={f.register}
            className="flex-1"
          />
          <Button
            type="submit"
            variant={activo ? 'destructive' : 'default'}
            disabled={mutacao.isPending}
          >
            {activo ? 'Desactivar' : 'Activar'}
          </Button>
        </form>
      )}
      <ErrosApi erro={mutacao.error} />
    </div>
  )
}

export default function PaginaConta() {
  const sessao = useQuery({ queryKey: ['sessao'], enabled: false })
  return (
    <>
      <CabecalhoPagina
        titulo="A minha conta"
        descricao={perfilDe(sessao.data) ? `Perfil: ${perfilDe(sessao.data)}` : undefined}
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-menta bg-background p-5">
          <h2 className="mb-4 text-lg font-bold">Os meus dados</h2>
          <MeusDados />
        </section>
        <section className="rounded-2xl border border-menta bg-background p-5">
          <h2 className="mb-4 text-lg font-bold">Verificação em dois passos (2FA)</h2>
          <DoisFactores />
        </section>
      </div>
    </>
  )
}
