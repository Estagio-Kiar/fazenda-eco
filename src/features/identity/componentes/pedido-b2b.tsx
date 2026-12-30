import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Aviso } from '@/components/ui/aviso'
import { Button } from '@/components/ui/button'
import { CampoTexto } from '@/components/ui/campos'
import { ErrosApi } from '@/components/ui/erros-api'
import { aplicarErros } from '@/lib/erros-formulario'
import { identityApi } from '../api'
import { esquemaPedidoB2B } from '../esquemas'
import type { PedidoB2B } from '../tipos'

/**
 * POST /identity/b2b-registration. Funciona sem sessão; com sessão, a API liga o pedido à
 * ficha de cliente da conta. A confirmação só aparece depois da resposta da API.
 */
export function FormularioPedidoB2B({ comSessao }: { comSessao: boolean }) {
  const [enviado, setEnviado] = useState<PedidoB2B | null>(null)
  const [erro, setErro] = useState<unknown>(null)
  const f = useForm({ resolver: zodResolver(esquemaPedidoB2B) })

  const enviar = f.handleSubmit(async (d) => {
    setErro(null)
    try {
      setEnviado(await identityApi.b2b.criar(d))
    } catch (e) {
      aplicarErros(e, f.setError)
      setErro(e)
    }
  })

  if (enviado)
    return (
      <Aviso tipo="info" titulo="Pedido enviado">
        Recebemos o pedido de registo de <b>{enviado.nomeEmpresa}</b>. Está pendente de análise pela
        equipa da fazenda.
      </Aviso>
    )

  return (
    <form
      onSubmit={enviar}
      noValidate
      className="space-y-4"
      aria-label="Pedido de conta de empresa"
    >
      <CampoTexto
        nome="nomeEmpresa"
        rotulo="Nome da empresa"
        obrigatorio
        autoComplete="organization"
        erros={f.formState.errors}
        registar={f.register}
      />
      <CampoTexto
        nome="nif"
        rotulo="NIF"
        ajuda="Opcional."
        erros={f.formState.errors}
        registar={f.register}
      />
      {comSessao ? (
        <p className="text-xs text-muted-foreground">
          O pedido fica associado à sua conta de cliente.
        </p>
      ) : (
        <Aviso tipo="alerta">
          Pode enviar sem conta, mas o pedido não fica ligado a nenhuma conta nem contacto. Para o
          pedido ficar na sua conta de cliente, entre antes de enviar.
        </Aviso>
      )}
      <ErrosApi erro={erro} />
      <Button type="submit" disabled={f.formState.isSubmitting}>
        {f.formState.isSubmitting ? 'A enviar…' : 'Enviar pedido'}
      </Button>
    </form>
  )
}
