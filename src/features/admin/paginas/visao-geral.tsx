import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  ArrowRight,
  Building2,
  ClipboardList,
  Package,
  RefreshCw,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { mensagemDeErro } from '@/api/fazenda/cliente'
import { formatarData, idCurto, idDe, texto } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { identityApi } from '@/features/identity/api'
import { SERVICOS_SAUDE } from '@/api/fazenda/tipos'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CabecalhoPagina } from '../componentes/cabecalho-pagina'
import { EmblemaEstado } from '../componentes/emblema-estado'
import { TabelaAdmin } from '../componentes/tabela'
import { K, useListaApi } from '../consultas'
import { totalEncomenda } from '../util'

function Cartao({
  titulo,
  valor,
  icone,
  para,
  carregando,
  erro,
}: {
  titulo: string
  valor?: ReactNode
  icone: ReactNode
  para: string
  carregando?: boolean
  erro?: boolean
}) {
  return (
    <Link
      to={para}
      className="group rounded-2xl border border-menta bg-background p-5 transition hover:border-salvia hover:shadow-sm"
    >
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-sm font-medium">{titulo}</span>
        <span className="text-primary">{icone}</span>
      </div>
      <div className="mt-3 text-3xl font-bold text-floresta tabular-nums">
        {carregando ? (
          <Skeleton className="h-9 w-16" />
        ) : erro ? (
          <span className="text-base font-medium text-muted-foreground">—</span>
        ) : (
          valor
        )}
      </div>
      <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary opacity-0 transition group-hover:opacity-100">
        Abrir <ArrowRight className="size-3" />
      </span>
    </Link>
  )
}

function EstadoServicos() {
  const q = useQuery({
    queryKey: K.saude,
    queryFn: () =>
      Promise.all(
        SERVICOS_SAUDE.map(async (s) => {
          const inicio = performance.now()
          try {
            const r = await fazendaApi.saude(s.id)
            return {
              ...s,
              ok: true,
              estado: texto(r, 'status', 'estado') || 'ok',
              detalhe: texto(r, 'providerStatus'),
              ms: Math.round(performance.now() - inicio),
            }
          } catch (e) {
            return {
              ...s,
              ok: false,
              estado: 'erro',
              detalhe: mensagemDeErro(e),
              ms: Math.round(performance.now() - inicio),
            }
          }
        }),
      ),
    staleTime: 30_000,
  })
  return (
    <section className="rounded-2xl border border-menta bg-background p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Activity className="size-5 text-primary" /> Estado dos serviços
        </h2>
        <Button size="sm" variant="outline" onClick={() => q.refetch()} disabled={q.isFetching}>
          <RefreshCw className={q.isFetching ? 'animate-spin' : ''} /> Verificar
        </Button>
      </div>
      <ul className="divide-y divide-menta">
        {(
          q.data ??
          SERVICOS_SAUDE.map((s) => ({ ...s, ok: undefined, estado: '', detalhe: '', ms: 0 }))
        ).map((s) => (
          <li
            key={s.id || 'app'}
            className="flex items-center justify-between gap-3 py-2.5 text-sm"
          >
            <span className="flex items-center gap-2">
              <span
                className={`size-2 rounded-full ${s.ok === undefined ? 'bg-menta' : s.ok ? 'bg-primary' : 'bg-vermelho'}`}
                aria-hidden
              />
              {s.nome}
            </span>
            {s.ok === undefined ? (
              <Skeleton className="h-5 w-16" />
            ) : (
              <span className="flex items-center gap-2 text-right">
                {s.detalhe && (
                  <span
                    className="max-w-56 truncate text-xs text-muted-foreground"
                    title={s.detalhe}
                  >
                    {s.ok ? `fornecedor: ${s.detalhe}` : s.detalhe}
                  </span>
                )}
                <EmblemaEstado valor={s.ok ? s.estado : 'ERRO'} />
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">
        «Up» confirma que o serviço respondeu; não garante que um pagamento ou um envio real
        funcione.
      </p>
    </section>
  )
}

export default function VisaoGeral() {
  const navegar = useNavigate()
  const utilizadores = useListaApi(K.utilizadores, fazendaApi.utilizadores.listar)
  const clientes = useListaApi(K.clientes, fazendaApi.clientes.listar)
  const encomendas = useListaApi(K.encomendas, fazendaApi.encomendas.listar)
  const b2b = useListaApi(K.b2b, () => identityApi.b2b.listar(1, 100))
  const produtos = useQuery({
    queryKey: [...K.catalogo, 'total'],
    queryFn: () => fazendaApi.catalogo.produtos({ limit: 1 }),
  })
  const pendentesB2B = b2b.data?.itens.filter((r) => /PENDENTE/i.test(texto(r, 'estado'))).length
  const recentes = [...(encomendas.data?.itens ?? [])]
    .sort((a, b) =>
      texto(b, 'criadoEm', 'createdAt', 'dataCriacao').localeCompare(
        texto(a, 'criadoEm', 'createdAt', 'dataCriacao'),
      ),
    )
    .slice(0, 6)

  return (
    <>
      <CabecalhoPagina
        titulo="Visão geral"
        descricao="Resumo da loja e do estado da Fazenda Eco API."
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Cartao
          titulo="Encomendas"
          para="/admin/encomendas"
          icone={<ClipboardList className="size-5" />}
          valor={encomendas.data?.total}
          carregando={encomendas.isPending}
          erro={encomendas.isError}
        />
        <Cartao
          titulo="Clientes"
          para="/admin/clientes"
          icone={<Users className="size-5" />}
          valor={clientes.data?.total}
          carregando={clientes.isPending}
          erro={clientes.isError}
        />
        <Cartao
          titulo="Pedidos B2B pendentes"
          para="/admin/b2b"
          icone={<Building2 className="size-5" />}
          valor={pendentesB2B}
          carregando={b2b.isPending}
          erro={b2b.isError}
        />
        <Cartao
          titulo="Produtos (API)"
          para="/admin/catalogo"
          icone={<Package className="size-5" />}
          valor={(produtos.data as { meta?: { total?: number } })?.meta?.total ?? 0}
          carregando={produtos.isPending}
          erro={produtos.isError}
        />
        <Cartao
          titulo="Utilizadores"
          para="/admin/utilizadores"
          icone={<Users className="size-5" />}
          valor={utilizadores.data?.total}
          carregando={utilizadores.isPending}
          erro={utilizadores.isError}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Encomendas recentes</h2>
            <Link
              to="/admin/encomendas"
              className={buttonVariants({ variant: 'link', size: 'sm' })}
            >
              Ver todas <ArrowRight />
            </Link>
          </div>
          <TabelaAdmin
            pesquisavel={false}
            linhas={recentes}
            carregando={encomendas.isPending}
            chave={(e, i) => idDe(e) || String(i)}
            aoAbrir={(e) => navegar(`/admin/encomendas/${idDe(e)}`)}
            vazio={
              encomendas.isError ? mensagemDeErro(encomendas.error) : 'Ainda não há encomendas.'
            }
            colunas={[
              {
                rotulo: 'Encomenda',
                valor: (e) => (
                  <span className="font-mono text-xs">
                    {texto(e, 'numero', 'codigo', 'referencia') || idCurto(idDe(e))}
                  </span>
                ),
              },
              {
                rotulo: 'Estado',
                valor: (e) => <EmblemaEstado valor={texto(e, 'estado', 'status')} />,
              },
              { rotulo: 'Total', valor: (e) => totalEncomenda(e) },
              {
                rotulo: 'Data',
                valor: (e) => formatarData(texto(e, 'criadoEm', 'createdAt', 'dataCriacao')),
              },
            ]}
          />
        </section>
        <EstadoServicos />
      </div>
    </>
  )
}
