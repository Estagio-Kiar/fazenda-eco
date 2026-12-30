import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, ChevronLeft, ChevronRight, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { ErroHttp, eErro } from '@/api/fazenda/cliente'
import { formatarData } from '@/api/fazenda/normalizar'
import { Aviso } from '@/components/ui/aviso'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CampoArea, CampoEscolha } from '@/components/ui/campos'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrosApi } from '@/components/ui/erros-api'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { aplicarErros } from '@/lib/erros-formulario'
import { identityApi } from '../api'
import { esquemaDecisaoB2B } from '../esquemas'
import { chaveB2B } from '../regras'
import type { EstadoB2B, PedidoB2B } from '../tipos'

const ROTULOS: Record<EstadoB2B, string> = {
  PENDENTE: 'Pendente',
  APROVADO: 'Aprovado',
  REJEITADO: 'Rejeitado',
  CANCELADO: 'Cancelado',
}
const VARIANTES = {
  PENDENTE: 'promocao',
  APROVADO: 'default',
  REJEITADO: 'alerta',
  CANCELADO: 'neutro',
} as const

export function EstadoPedido({ estado }: { estado: EstadoB2B }) {
  return <Badge variant={VARIANTES[estado] ?? 'neutro'}>{ROTULOS[estado] ?? estado}</Badge>
}

function SemPermissao({ erro }: { erro: unknown }) {
  return (
    <Aviso tipo="alerta" titulo="Sem permissão para gerir pedidos de empresas">
      {erro instanceof ErroHttp && erro.detalhes[0]
        ? erro.detalhes[0]
        : 'A API só permite esta operação a contas com perfil de administrador.'}
    </Aviso>
  )
}

/**
 * Gestão dos pedidos de registo B2B (Sprint 03, Missão 04):
 * GET /identity/b2b-registration (paginado), GET :id e PATCH :id/decision.
 * O acesso é decidido pela API; um 403 mostra-se como falta de permissão.
 */
export function GestaoB2B({ limite = 20 }: { limite?: number }) {
  const [pagina, setPagina] = useState(1)
  const [aberto, setAberto] = useState<string | null>(null)
  const q = useQuery({
    queryKey: [...chaveB2B, 'lista', pagina, limite],
    queryFn: () => identityApi.b2b.listar(pagina, limite),
    placeholderData: keepPreviousData,
  })

  if (q.isError) {
    if (eErro(q.error, 403)) return <SemPermissao erro={q.error} />
    return (
      <Aviso
        tipo="erro"
        titulo="Não foi possível carregar os pedidos."
        accao={
          <Button size="sm" variant="outline" onClick={() => q.refetch()}>
            Tentar de novo
          </Button>
        }
      >
        {q.error.message}
      </Aviso>
    )
  }

  const total = q.data?.meta.total ?? 0
  const paginas = Math.max(1, Math.ceil(total / limite))
  const itens = q.data?.items ?? []

  return (
    <div className="space-y-4">
      {q.isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-12 rounded-lg" />
          ))}
        </div>
      ) : !itens.length ? (
        <EmptyState
          icon={Building2}
          title="Ainda não há pedidos de empresas"
          description="Os pedidos de registo B2B enviados pela loja aparecem aqui."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-menta">
          <table className="w-full text-sm">
            <thead className="bg-nevoa text-left text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-2.5 font-medium">Empresa</th>
                <th className="px-4 py-2.5 font-medium">NIF</th>
                <th className="px-4 py-2.5 font-medium">Estado</th>
                <th className="px-4 py-2.5 font-medium">Pedido em</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((p) => (
                <tr
                  key={p.id}
                  tabIndex={0}
                  onClick={() => setAberto(p.id)}
                  onKeyDown={(e) => e.key === 'Enter' && setAberto(p.id)}
                  className="cursor-pointer border-t border-menta/60 hover:bg-nevoa/60 focus-visible:bg-nevoa focus-visible:outline-none"
                >
                  <td className="px-4 py-3 font-medium">{p.nomeEmpresa}</td>
                  <td className="px-4 py-3">{p.nif ?? '—'}</td>
                  <td className="px-4 py-3">
                    <EstadoPedido estado={p.estado} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{formatarData(p.criadoEm)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <nav className="flex items-center justify-between text-sm" aria-label="Páginas">
        <span className="text-muted-foreground">
          {total} {total === 1 ? 'pedido' : 'pedidos'} · página {pagina} de {paginas}
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={pagina <= 1 || q.isFetching}
            onClick={() => setPagina((p) => p - 1)}
          >
            <ChevronLeft /> Anterior
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={pagina >= paginas || q.isFetching}
            onClick={() => setPagina((p) => p + 1)}
          >
            Seguinte <ChevronRight />
          </Button>
        </div>
      </nav>

      <Sheet open={!!aberto} onOpenChange={(v) => !v && setAberto(null)}>
        {aberto && (
          <SheetContent title="Pedido de empresa" className="sm:max-w-md">
            <DetalhePedido id={aberto} />
          </SheetContent>
        )}
      </Sheet>
    </div>
  )
}

function DetalhePedido({ id }: { id: string }) {
  const q = useQuery({
    queryKey: [...chaveB2B, 'detalhe', id],
    queryFn: () => identityApi.b2b.obter(id),
  })
  if (q.isPending) return <Skeleton className="m-5 h-48 rounded-xl" />
  if (q.isError)
    return (
      <div className="p-5">
        {eErro(q.error, 403) ? (
          <SemPermissao erro={q.error} />
        ) : (
          <Aviso tipo="erro" titulo={q.error.message} />
        )}
      </div>
    )
  const p = q.data
  return (
    <div className="space-y-5 overflow-y-auto p-5">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div className="col-span-2">
          <dt className="text-muted-foreground">Empresa</dt>
          <dd className="text-base font-semibold">{p.nomeEmpresa}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">NIF</dt>
          <dd>{p.nif ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Estado</dt>
          <dd>
            <EstadoPedido estado={p.estado} />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Pedido em</dt>
          <dd>{formatarData(p.criadoEm)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Conta de cliente</dt>
          <dd>{p.clienteId ? 'Associada' : 'Sem conta (pedido anónimo)'}</dd>
        </div>
        {p.decididoEm && (
          <div>
            <dt className="text-muted-foreground">Decidido em</dt>
            <dd>{formatarData(p.decididoEm)}</dd>
          </div>
        )}
        {p.motivoDecisao && (
          <div className="col-span-2">
            <dt className="text-muted-foreground">Motivo</dt>
            <dd>{p.motivoDecisao}</dd>
          </div>
        )}
      </dl>
      {p.estado === 'PENDENTE' ? (
        <FormularioDecisao pedido={p} />
      ) : (
        <Aviso tipo="info">Este pedido já foi decidido e não pode ser alterado.</Aviso>
      )}
    </div>
  )
}

function FormularioDecisao({ pedido }: { pedido: PedidoB2B }) {
  const qc = useQueryClient()
  const [erro, setErro] = useState<unknown>(null)
  const f = useForm({ resolver: zodResolver(esquemaDecisaoB2B) })
  const estado = useWatch({ control: f.control, name: 'estado' })

  const decidir = f.handleSubmit(async (d) => {
    setErro(null)
    try {
      const r = await identityApi.b2b.decidir(pedido.id, d)
      qc.setQueryData([...chaveB2B, 'detalhe', pedido.id], r)
      await qc.invalidateQueries({ queryKey: [...chaveB2B, 'lista'] })
      toast.success(`Pedido ${ROTULOS[r.estado]?.toLowerCase() ?? 'decidido'}.`)
    } catch (e) {
      aplicarErros(e, f.setError)
      setErro(e)
      // Se outra pessoa já decidiu, mostra o estado actual devolvido pela API.
      if (e instanceof ErroHttp && /já foi decidido/i.test(e.message))
        await qc.invalidateQueries({ queryKey: chaveB2B })
    }
  })

  return (
    <form onSubmit={decidir} noValidate className="space-y-4 rounded-xl border border-menta p-4">
      <h3 className="flex items-center gap-2 font-semibold">
        <ShieldAlert className="size-4 text-primary" /> Decisão
      </h3>
      <CampoEscolha
        nome="estado"
        rotulo="Decisão"
        vazio="Escolha…"
        opcoes={[
          { valor: 'APROVADO', rotulo: 'Aprovar (cria a empresa cliente)' },
          { valor: 'REJEITADO', rotulo: 'Rejeitar' },
          { valor: 'CANCELADO', rotulo: 'Cancelar' },
        ]}
        erros={f.formState.errors}
        registar={f.register}
      />
      <CampoArea
        nome="motivoDecisao"
        rotulo={estado === 'REJEITADO' ? 'Motivo (obrigatório)' : 'Motivo'}
        rows={3}
        maxLength={500}
        erros={f.formState.errors}
        registar={f.register}
      />
      <ErrosApi erro={erro} />
      <Button type="submit" disabled={f.formState.isSubmitting}>
        {f.formState.isSubmitting ? 'A enviar…' : 'Registar decisão'}
      </Button>
    </form>
  )
}
