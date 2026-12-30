import { ArrowLeft, Building2 } from 'lucide-react'
import { Link } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { FormularioPedidoB2B } from '../componentes/pedido-b2b'
import { useSessao } from '../sessao'

/** /conta/empresa: pedido público de registo de empresa (B2B), com ou sem sessão. */
export default function PaginaEmpresa() {
  const sessao = useSessao()
  return (
    <div className="container-loja flex justify-center py-10 sm:py-16">
      <title>Conta de empresa — Fazenda</title>
      <div className="w-full max-w-md">
        <Building2 className="mb-3 size-8 text-primary" />
        <h1 className="mb-1 text-3xl font-bold">Conta de empresa</h1>
        <p className="mb-6 text-muted-foreground">
          Restaurantes, hotéis, lojas e outras empresas podem pedir o registo B2B. A equipa da
          fazenda analisa cada pedido.
        </p>
        <div className="rounded-2xl border border-menta p-5">
          {sessao.isPending ? (
            <Skeleton className="h-56 rounded-xl" />
          ) : (
            <FormularioPedidoB2B comSessao={!!sessao.utilizador} />
          )}
        </div>
        {!sessao.isPending && !sessao.utilizador && (
          <Link to="/conta" className="mt-5 block text-center text-sm text-primary hover:underline">
            Entrar ou criar conta antes de enviar
          </Link>
        )}
        <Link
          to="/"
          className="mt-3 flex items-center justify-center gap-1 text-sm text-muted-foreground hover:underline"
        >
          <ArrowLeft className="size-4" /> Voltar à loja
        </Link>
      </div>
    </div>
  )
}
