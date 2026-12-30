import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { campo, numero } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { Button } from '@/components/ui/button'
import { formatarKz } from '@/lib/format'
import { Aviso } from '@/components/ui/aviso'
import { CabecalhoPagina } from '../componentes/cabecalho-pagina'
import { CampoTexto } from '@/components/ui/campos'
import { ErrosApi } from '@/components/ui/erros-api'
import { useMutacao } from '../componentes/mutacao'

const esquema = z.object({
  amount: z.number({ message: 'Indique um valor.' }).positive('O valor tem de ser maior que zero.'),
})

/** Motivos devolvidos por GET /credit/eligibility (src/modules/credit). */
const MOTIVOS: Record<string, string> = {
  CLIENTE_INEXISTENTE: 'Esta conta não tem uma ficha de cliente activa.',
  CREDITO_INATIVO: 'O cliente não tem crédito comercial activo.',
  LIMITE_INSUFICIENTE: 'O valor ultrapassa o crédito disponível.',
}

/**
 * GET /credit/eligibility verifica o crédito do cliente ligado à conta com sessão iniciada
 * (não aceita outro cliente). Serve para a conta do cliente B2B e para testes no painel.
 */
export function VerificarCredito() {
  const f = useForm({ resolver: zodResolver(esquema) })
  const m = useMutacao({
    fn: (d: z.infer<typeof esquema>) => fazendaApi.credito.elegibilidade(d.amount),
  })
  const elegivel = campo(m.data, 'eligible')
  const disponivel = numero(m.data, 'available')
  const motivo = String(campo(m.data, 'reason') ?? '')
  return (
    <div className="space-y-4">
      <form
        onSubmit={f.handleSubmit((d) => m.mutate(d))}
        noValidate
        className="flex max-w-md items-end gap-3"
      >
        <CampoTexto
          nome="amount"
          rotulo="Valor da compra (Kz)"
          type="number"
          min={1}
          step="any"
          erros={f.formState.errors}
          registar={f.register}
          className="flex-1"
        />
        <Button type="submit" disabled={m.isPending}>
          {m.isPending ? 'A verificar…' : 'Verificar'}
        </Button>
      </form>
      <ErrosApi erro={m.error} />
      {m.data != null && (
        <Aviso
          tipo={elegivel ? 'info' : 'alerta'}
          titulo={elegivel ? 'Pode comprar a crédito' : 'Não é possível comprar a crédito'}
        >
          {!elegivel && (MOTIVOS[motivo] ?? motivo)}{' '}
          {disponivel != null && `Crédito disponível: ${formatarKz(disponivel)}.`}
        </Aviso>
      )}
    </div>
  )
}

export default function PaginaCredito() {
  return (
    <>
      <CabecalhoPagina
        titulo="Crédito comercial"
        descricao="Verifique se um valor pode ser comprado a crédito comercial."
      />
      <div className="max-w-2xl space-y-6">
        <Aviso tipo="info" titulo="O que a API permite hoje">
          A verificação é feita para o cliente ligado à conta com que entrou. A API ainda não tem
          endpoints para consultar ou definir o crédito de outro cliente; os clientes B2B fazem esta
          verificação na sua conta, em «A minha conta» da loja.
        </Aviso>
        <VerificarCredito />
      </div>
    </>
  )
}
