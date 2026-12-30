import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { ErroHttp } from '@/api/fazenda/cliente'
import { Button } from '@/components/ui/button'
import { CampoTexto } from '@/components/ui/campos'
import { ErrosApi } from '@/components/ui/erros-api'
import { aplicarErros } from '@/lib/erros-formulario'
import { identityApi } from '../api'
import { esquemaEntrada } from '../esquemas'
import { useActualizarSessao } from '../sessao'
import { CODIGO_2FA_NECESSARIO } from '../tipos'

/** Mensagem única para credenciais erradas: não diz se o e-mail existe nem detalhes internos. */
const CREDENCIAIS_INVALIDAS = 'E-mail, palavra-passe ou código incorrectos, ou conta inactiva.'

/**
 * POST /auth/sign-in. O campo do código de dois passos só aparece quando a API responde
 * 401 com code TWO_FACTOR_REQUIRED; qualquer outra falha é tratada como credenciais inválidas.
 */
export function FormularioEntrar({ aoEntrar }: { aoEntrar: () => void }) {
  const actualizarSessao = useActualizarSessao()
  const [pedirCodigo, setPedirCodigo] = useState(false)
  const [erro, setErro] = useState<unknown>(null)
  const { register, handleSubmit, formState, setError, setFocus } = useForm({
    resolver: zodResolver(esquemaEntrada),
  })

  const submeter = handleSubmit(async (d) => {
    setErro(null)
    try {
      await identityApi.auth.entrar(d)
      // A sessão fica no cookie; confirma-se com GET /auth/me antes de mudar a interface.
      await actualizarSessao()
      aoEntrar()
    } catch (e) {
      if (e instanceof ErroHttp && e.estado === 401 && e.codigo === CODIGO_2FA_NECESSARIO) {
        setPedirCodigo(true)
        setErro(
          new ErroHttp(
            401,
            null,
            'Introduza o código de verificação em dois passos para continuar.',
          ),
        )
        setTimeout(() => setFocus('twoFactorCode'), 0)
        return
      }
      aplicarErros(e, setError)
      setErro(
        e instanceof ErroHttp && e.estado === 401
          ? new ErroHttp(401, null, CREDENCIAIS_INVALIDAS)
          : e,
      )
    }
  })

  return (
    <form onSubmit={submeter} noValidate className="space-y-4" aria-label="Entrar">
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
      {pedirCodigo && (
        <CampoTexto
          nome="twoFactorCode"
          rotulo="Código de verificação"
          ajuda="Os 6 algarismos da sua app autenticadora, ou um código de recuperação."
          autoComplete="one-time-code"
          maxLength={32}
          erros={formState.errors}
          registar={register}
        />
      )}
      <ErrosApi erro={erro} />
      <Button type="submit" size="lg" className="w-full" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? 'A entrar…' : 'Entrar'}
      </Button>
    </form>
  )
}
