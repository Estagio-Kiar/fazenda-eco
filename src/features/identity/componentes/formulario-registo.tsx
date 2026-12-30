import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { ErroHttp } from '@/api/fazenda/cliente'
import { Aviso } from '@/components/ui/aviso'
import { Button } from '@/components/ui/button'
import { CampoTexto } from '@/components/ui/campos'
import { ErrosApi } from '@/components/ui/erros-api'
import { aplicarErros } from '@/lib/erros-formulario'
import { identityApi } from '../api'
import { esquemaCodigoEmail, esquemaRegisto } from '../esquemas'
import { useActualizarSessao } from '../sessao'
import { daquiA, envioDe, segundosDeEspera, type Envio } from '../regras'
import type { DadosRegisto } from '../tipos'

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function useAgora(activo: boolean) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (!activo) return
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [activo])
  return agora
}

/**
 * Registo em duas etapas (Sprint 03, Missão 02):
 * 1. POST /auth/sign-up envia um código por e-mail (a conta ainda não existe);
 * 2. POST /auth/sign-up/verify confirma o código, cria a conta e inicia a sessão.
 * Os dados do formulário ficam só em memória para poder pedir outro código; nada é guardado
 * no navegador.
 */
export function FormularioRegisto({ aoConcluir }: { aoConcluir: () => void }) {
  const actualizarSessao = useActualizarSessao()
  const [dados, setDados] = useState<DadosRegisto | null>(null)
  const [envio, setEnvio] = useState<Envio | null>(null)
  const [erro, setErro] = useState<unknown>(null)
  const [aReenviar, setAReenviar] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const agora = useAgora(!!envio)

  const f1 = useForm({ resolver: zodResolver(esquemaRegisto) })
  const f2 = useForm({ resolver: zodResolver(esquemaCodigoEmail) })

  const pedirCodigo = f1.handleSubmit(async (d) => {
    setErro(null)
    try {
      const r = await identityApi.auth.registar(d)
      if (!r?.verificationRequired) throw new ErroHttp(500, null, 'Resposta inesperada da API.')
      setDados(d)
      setEnvio(envioDe(r))
      setAviso(null)
      f2.reset({ code: '' })
    } catch (e) {
      const espera = segundosDeEspera(e)
      if (espera != null) {
        // Já há um código pendente para este e-mail: segue para a etapa do código.
        setDados(d)
        setEnvio({ expiraEm: null, reenviarEm: daquiA(espera) })
        setAviso('Já enviámos um código para este e-mail há pouco. Use esse código.')
        return
      }
      aplicarErros(e, f1.setError)
      setErro(e)
    }
  })

  const reenviar = async () => {
    if (!dados) return
    setErro(null)
    setAReenviar(true)
    try {
      const r = await identityApi.auth.registar(dados)
      setEnvio(envioDe(r))
      setAviso('Enviámos um novo código. O anterior deixou de ser válido.')
      f2.reset({ code: '' })
    } catch (e) {
      const espera = segundosDeEspera(e)
      if (espera != null && envio) setEnvio({ ...envio, reenviarEm: daquiA(espera) })
      setErro(e)
    } finally {
      setAReenviar(false)
    }
  }

  const confirmar = f2.handleSubmit(async ({ code }) => {
    if (!dados) return
    setErro(null)
    try {
      await identityApi.auth.verificarRegisto({ email: dados.email, code })
      await actualizarSessao()
      aoConcluir()
    } catch (e) {
      aplicarErros(e, f2.setError)
      setErro(
        e instanceof ErroHttp && e.estado === 400 && !Object.keys(e.campos).length
          ? new ErroHttp(
              400,
              null,
              'Código inválido ou expirado. Confirme os 6 algarismos ou peça um novo código.',
            )
          : e,
      )
    }
  })

  if (!dados || !envio) {
    const e = f1.formState.errors
    return (
      <form onSubmit={pedirCodigo} noValidate className="space-y-4" aria-label="Criar conta">
        <CampoTexto
          nome="nome"
          rotulo="Nome"
          autoComplete="name"
          erros={e}
          registar={f1.register}
        />
        <CampoTexto
          nome="email"
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          ajuda="Vamos enviar um código para confirmar este e-mail."
          erros={e}
          registar={f1.register}
        />
        <CampoTexto
          nome="password"
          rotulo="Palavra-passe"
          type="password"
          autoComplete="new-password"
          ajuda="Mínimo de 12 caracteres."
          erros={e}
          registar={f1.register}
        />
        <CampoTexto
          nome="confirmPassword"
          rotulo="Confirmar palavra-passe"
          type="password"
          autoComplete="new-password"
          erros={e}
          registar={f1.register}
        />
        <ErrosApi erro={erro} />
        <Button type="submit" size="lg" className="w-full" disabled={f1.formState.isSubmitting}>
          {f1.formState.isSubmitting ? 'A enviar o código…' : 'Continuar'}
        </Button>
      </form>
    )
  }

  const restante =
    envio.expiraEm == null ? null : Math.max(0, Math.ceil((envio.expiraEm - agora) / 1000))
  const esperaReenvio = Math.max(0, Math.ceil((envio.reenviarEm - agora) / 1000))
  return (
    <form onSubmit={confirmar} noValidate className="space-y-4" aria-label="Confirmar e-mail">
      <div className="flex items-start gap-3 rounded-xl bg-nevoa p-4 text-sm">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-primary" />
        <p>
          Enviámos um código de 6 algarismos para <b className="break-all">{dados.email}</b>. A
          conta só é criada depois de confirmar o código.
        </p>
      </div>
      {aviso && <Aviso tipo="info">{aviso}</Aviso>}
      <CampoTexto
        nome="code"
        rotulo="Código de confirmação"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        ajuda={
          restante == null
            ? 'Use o código mais recente que recebeu.'
            : restante > 0
              ? `O código expira em ${mmss(restante)}.`
              : 'O código expirou. Peça um novo código.'
        }
        erros={f2.formState.errors}
        registar={f2.register}
      />
      <ErrosApi erro={erro} />
      <Button type="submit" size="lg" className="w-full" disabled={f2.formState.isSubmitting}>
        {f2.formState.isSubmitting ? 'A confirmar…' : 'Confirmar e criar conta'}
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          disabled={esperaReenvio > 0 || aReenviar}
          onClick={reenviar}
        >
          {aReenviar
            ? 'A enviar…'
            : esperaReenvio > 0
              ? `Reenviar código em ${mmss(esperaReenvio)}`
              : 'Reenviar código'}
        </Button>
        <Button
          type="button"
          variant="link"
          className="h-auto p-0 text-muted-foreground"
          onClick={() => {
            setEnvio(null)
            setErro(null)
            setAviso(null)
          }}
        >
          Alterar dados
        </Button>
      </div>
    </form>
  )
}
