import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  CheckCircle2,
  CircleX,
  PackageCheck,
  PackageOpen,
  RefreshCw,
  Truck,
} from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import {
  campo,
  formatarData,
  idCurto,
  idDe,
  numero,
  rotuloEnum,
  texto,
  type Registo,
} from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { ESTADOS_ENCOMENDA, TODOS_ESTADOS_ENCOMENDA } from '@/api/fazenda/tipos'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarKz } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CabecalhoPagina } from '../componentes/cabecalho-pagina'
import { CampoArea, CampoEscolha, CampoTexto } from '@/components/ui/campos'
import { DetalheRegisto } from '../componentes/detalhe-registo'
import { EmblemaEstado } from '../componentes/emblema-estado'
import { ErroConsulta } from '../componentes/estado-consulta'
import { DialogoConfirmar, DialogoFormulario } from '../componentes/formulario'
import { aplicarErros } from '@/lib/erros-formulario'
import { useMutacao } from '../componentes/mutacao'
import { TabelaAdmin } from '../componentes/tabela'
import { K, useListaApi } from '../consultas'
import { totalEncomenda } from '../util'
import { opcional } from '../esquemas'

/** GET /orders não inclui o cliente: o nome vem da lista de clientes (GET /identity/clients). */
function useNomesClientes() {
  const q = useListaApi(K.clientes, fazendaApi.clientes.listar)
  const mapa = new Map<string, string>()
  for (const c of q.data?.itens ?? []) mapa.set(idDe(c), texto(c, 'nome'))
  return (e: unknown) =>
    texto(e, 'cliente.nome', 'clienteNome', 'userCriador.nome') ||
    mapa.get(texto(e, 'clienteId')) ||
    idCurto(texto(e, 'clienteId', 'userCriadorId'))
}

/** As quantidades vêm como texto decimal ("2.000"). */
function quantidade(v: unknown) {
  const n = Number(texto(v, 'quantidade', 'quantity'))
  return Number.isFinite(n) ? n.toLocaleString('pt-PT', { maximumFractionDigits: 3 }) : ''
}

export default function PaginaEncomendas() {
  const navegar = useNavigate()
  const q = useListaApi(K.encomendas, fazendaApi.encomendas.listar)
  const clienteDe = useNomesClientes()
  const [filtro, setFiltro] = useState<string>('')
  const linhas = (q.data?.itens ?? []).filter(
    (e) => !filtro || texto(e, 'estado', 'status') === filtro,
  )

  return (
    <>
      <CabecalhoPagina
        titulo="Encomendas"
        descricao="Acompanhe as encomendas, mude o estado, prepare, entregue e registe pagamentos."
        accoes={
          <Button variant="outline" onClick={() => q.refetch()} disabled={q.isFetching}>
            <RefreshCw className={cn(q.isFetching && 'animate-spin')} /> Actualizar
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
        {['', ...TODOS_ESTADOS_ENCOMENDA]
          .filter(
            (e) =>
              !e ||
              e === filtro ||
              ESTADOS_ENCOMENDA.includes(e as never) ||
              (q.data?.itens ?? []).some((x) => texto(x, 'estado') === e),
          )
          .map((e) => (
            <button
              key={e || 'todas'}
              type="button"
              aria-pressed={filtro === e}
              onClick={() => setFiltro(e)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                filtro === e
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-salvia bg-background text-floresta hover:bg-nevoa',
              )}
            >
              {e ? rotuloEnum(e) : 'Todas'}
            </button>
          ))}
      </div>
      {q.isError ? (
        <ErroConsulta erro={q.error} aoTentar={() => q.refetch()} />
      ) : (
        <TabelaAdmin
          linhas={linhas}
          carregando={q.isPending}
          chave={(e, i) => idDe(e) || String(i)}
          aoAbrir={(e) => navegar(idDe(e))}
          vazio="Ainda não há encomendas na API."
          colunas={[
            {
              rotulo: 'Encomenda',
              valor: (e) => (
                <span className="font-mono text-xs">
                  {texto(e, 'numero', 'codigo', 'referencia') || idCurto(idDe(e))}
                </span>
              ),
            },
            { rotulo: 'Cliente', valor: clienteDe },
            {
              rotulo: 'Estado',
              valor: (e) => <EmblemaEstado valor={texto(e, 'estado', 'status')} />,
              pesquisa: (e) => texto(e, 'estado'),
            },
            { rotulo: 'Total', valor: totalEncomenda },
            {
              rotulo: 'Data',
              valor: (e) => formatarData(texto(e, 'criadoEm', 'createdAt', 'dataCriacao')),
            },
          ]}
        />
      )}
    </>
  )
}

/* ------------------------------------------------------------------ detalhe */

const esquemaEstado = z.object({
  estado: z.enum(ESTADOS_ENCOMENDA, { message: 'Escolha o novo estado.' }),
  motivo: opcional(z.string().max(500, 'Máximo de 500 caracteres.')),
})
const esquemaEntrega = z.object({
  endereco: z.string().trim().min(5, 'Indique a morada completa (mínimo 5 caracteres).').max(500),
  observacoes: opcional(z.string().max(1000)),
})
const esquemaPagamento = z.object({
  referencia: opcional(z.string().max(200)),
  motivo: opcional(z.string().max(500)),
})

function idsPagamento(e: Registo): string[] {
  const ids = new Set<string>()
  const um = campo(e, 'pagamento', 'payment')
  if (um && typeof um === 'object') ids.add(idDe(um))
  const varios = campo(e, 'pagamentos', 'payments')
  if (Array.isArray(varios)) varios.forEach((p) => ids.add(typeof p === 'string' ? p : idDe(p)))
  const solto = texto(e, 'pagamentoId', 'paymentId')
  if (solto) ids.add(solto)
  return [...ids].filter(Boolean)
}

function itensDe(e: Registo): Registo[] {
  const v = campo(e, 'itens', 'items', 'linhas', 'itensEncomenda')
  return Array.isArray(v) ? (v as Registo[]) : []
}

/** Regras do back-end (fulfillment e payments): cada passo só é aceite a partir de um estado. */
const FINAIS = ['CANCELADA', 'ENTREGUE']

export function DetalheEncomenda() {
  const { id = '' } = useParams()
  const clienteDe = useNomesClientes()
  const chave = [...K.encomendas, id]
  const q = useQuery({ queryKey: chave, queryFn: () => fazendaApi.encomendas.obter(id) })
  const invalidar = [chave, K.encomendas]
  const [dialogo, setDialogo] = useState<null | 'estado' | 'entrega' | 'iniciar' | 'concluir'>(null)
  const [pagamentoManual, setPagamentoManual] = useState('')

  const fEstado = useForm({ resolver: zodResolver(esquemaEstado) })
  const fEntrega = useForm({ resolver: zodResolver(esquemaEntrega) })

  const mEstado = useMutacao({
    fn: (d: z.infer<typeof esquemaEstado>) => fazendaApi.encomendas.mudarEstado(id, d),
    invalidar,
    sucesso: 'Estado da encomenda actualizado.',
    aoConcluir: () => setDialogo(null),
  })
  const mEntrega = useMutacao({
    fn: (d: z.infer<typeof esquemaEntrega>) => fazendaApi.encomendas.criarEntrega(id, d),
    invalidar,
    sucesso: 'Entrega criada.',
    aoConcluir: () => setDialogo(null),
  })
  const mIniciar = useMutacao({
    fn: () => fazendaApi.encomendas.iniciarPreparacao(id),
    invalidar,
    sucesso: 'Preparação iniciada.',
    aoConcluir: () => setDialogo(null),
  })
  const mConcluir = useMutacao({
    fn: () => fazendaApi.encomendas.concluirPreparacao(id),
    invalidar,
    sucesso: 'Preparação concluída.',
    aoConcluir: () => setDialogo(null),
  })

  if (q.isPending) return <Skeleton className="h-96 rounded-2xl" />
  if (q.isError)
    return (
      <>
        <Voltar />
        <ErroConsulta erro={q.error} aoTentar={() => q.refetch()} />
      </>
    )

  const e = q.data ?? {}
  const itens = itensDe(e)
  const pagamentos = idsPagamento(e)
  const historico = campo(e, 'historico', 'historicoEstados', 'estados', 'history')
  const estado = texto(e, 'estado')
  const opcoesEstado = ESTADOS_ENCOMENDA.filter((v) => v !== estado && v !== 'EM_PREPARACAO')

  return (
    <>
      <Voltar />
      <CabecalhoPagina
        titulo={`Encomenda ${texto(e, 'numero', 'codigo', 'referencia') || idCurto(id)}`}
        descricao={<span className="font-mono text-xs">{id}</span>}
        accoes={
          <>
            <Button
              disabled={FINAIS.includes(estado)}
              title={
                FINAIS.includes(estado)
                  ? 'Encomendas canceladas ou entregues não mudam de estado.'
                  : undefined
              }
              onClick={() => {
                fEstado.reset({})
                setDialogo('estado')
              }}
            >
              Mudar estado
            </Button>
            <Button
              variant="outline"
              disabled={estado !== 'CONFIRMADA'}
              title="Disponível quando a encomenda está confirmada."
              onClick={() => setDialogo('iniciar')}
            >
              <PackageOpen /> Iniciar preparação
            </Button>
            <Button
              variant="outline"
              disabled={estado !== 'EM_PREPARACAO'}
              title="Disponível quando a encomenda está em preparação."
              onClick={() => setDialogo('concluir')}
            >
              <PackageCheck /> Concluir preparação
            </Button>
            <Button
              variant="outline"
              disabled={estado !== 'PRONTA_EXPEDICAO'}
              title="Disponível quando a encomenda está pronta para expedição."
              onClick={() => {
                fEntrega.reset({})
                setDialogo('entrega')
              }}
            >
              <Truck /> Criar entrega
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-menta bg-background p-5">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <EmblemaEstado valor={texto(e, 'estado', 'status')} />
              <span className="text-sm text-muted-foreground">
                Cliente: <strong className="text-floresta">{clienteDe(e) || '—'}</strong>
              </span>
              <span className="ml-auto text-xl font-bold text-floresta">{totalEncomenda(e)}</span>
            </div>
            <h2 className="mb-2 text-sm font-semibold">Artigos</h2>
            {itens.length ? (
              <ul className="divide-y divide-menta rounded-xl border border-menta text-sm">
                {itens.map((it, i) => (
                  <li
                    key={idDe(it) || i}
                    className="flex items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <span>
                      {texto(it, 'nomeSnapshot', 'apresentacao.nome', 'nome') ||
                        idCurto(texto(it, 'apresentacaoId', 'presentationId'))}
                      <span className="text-muted-foreground">
                        {' '}
                        × {quantidade(it)}
                        {(() => {
                          const p = numero(it, 'precoUnitario')
                          return p == null ? '' : ` · ${formatarKz(p)} cada`
                        })()}
                      </span>
                      {texto(it, 'skuSnapshot') && (
                        <span className="block font-mono text-[11px] text-muted-foreground">
                          {texto(it, 'skuSnapshot')}
                        </span>
                      )}
                    </span>
                    <span className="font-medium tabular-nums">
                      {(() => {
                        const v = numero(it, 'subtotal', 'total', 'precoTotal')
                        return v == null ? '' : formatarKz(v)
                      })()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                A resposta da API não inclui a lista de artigos.
              </p>
            )}
            {texto(e, 'observacoes') && (
              <p className="mt-3 text-sm">
                <strong>Observações:</strong> {texto(e, 'observacoes')}
              </p>
            )}
          </section>

          <details className="group">
            <summary className="cursor-pointer text-sm font-semibold text-floresta">
              Ver todos os dados devolvidos pela API
            </summary>
            <div className="mt-2">
              <DetalheRegisto registo={e} />
            </div>
          </details>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-menta bg-background p-5">
            <h2 className="mb-3 text-lg font-bold">Pagamentos</h2>
            {pagamentos.map((p) => (
              <CartaoPagamento key={p} id={p} invalidar={invalidar} estadoEncomenda={estado} />
            ))}
            <form
              className="mt-3 flex gap-2"
              onSubmit={(ev) => {
                ev.preventDefault()
                if (pagamentoManual.trim()) setPagamentoManual(pagamentoManual.trim())
              }}
            >
              <Input
                placeholder="Abrir pagamento por ID"
                value={pagamentoManual}
                onChange={(ev) => setPagamentoManual(ev.target.value)}
                aria-label="ID do pagamento"
              />
            </form>
            {pagamentoManual.trim().length >= 8 && !pagamentos.includes(pagamentoManual.trim()) && (
              <div className="mt-3">
                <CartaoPagamento
                  id={pagamentoManual.trim()}
                  invalidar={invalidar}
                  estadoEncomenda={estado}
                />
              </div>
            )}
            {!pagamentos.length && (
              <p className="mt-2 text-xs text-muted-foreground">
                A encomenda não indica um pagamento; pode abri-lo pelo ID.
              </p>
            )}
          </section>

          {Array.isArray(historico) && historico.length > 0 && (
            <section className="rounded-2xl border border-menta bg-background p-5">
              <h2 className="mb-3 text-lg font-bold">Histórico de estados</h2>
              <ol className="space-y-3 border-l-2 border-menta pl-4">
                {(historico as Registo[]).map((h, i) => (
                  <li key={i} className="text-sm">
                    <EmblemaEstado valor={texto(h, 'estadoNovo', 'estado', 'para', 'to')} />
                    <span className="ml-2 text-xs text-muted-foreground">
                      {formatarData(texto(h, 'criadoEm', 'createdAt', 'data'))}
                    </span>
                    {texto(h, 'motivo') && (
                      <p className="mt-1 text-muted-foreground">{texto(h, 'motivo')}</p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>

      <DialogoFormulario
        aberto={dialogo === 'estado'}
        aoMudar={(v) => setDialogo(v ? 'estado' : null)}
        titulo="Mudar estado da encomenda"
        aEnviar={mEstado.isPending}
        erro={mEstado.error}
        aoSubmeter={fEstado.handleSubmit((d) =>
          mEstado.mutate(d, { onError: (er) => aplicarErros(er, fEstado.setError) }),
        )}
      >
        <CampoEscolha
          nome="estado"
          rotulo="Novo estado"
          obrigatorio
          vazio="Escolha…"
          opcoes={opcoesEstado.map((v) => ({ valor: v, rotulo: rotuloEnum(v) }))}
          erros={fEstado.formState.errors}
          registar={fEstado.register}
        />
        <CampoArea
          nome="motivo"
          rotulo="Motivo"
          ajuda="Recomendado ao cancelar (as reservas de stock são libertadas)."
          erros={fEstado.formState.errors}
          registar={fEstado.register}
        />
        <p className="text-xs text-muted-foreground">
          Para pôr em preparação use «Iniciar preparação»: a API só regista a preparação por esse
          caminho, e sem ela não é possível concluir nem criar a entrega.
        </p>
      </DialogoFormulario>

      <DialogoFormulario
        aberto={dialogo === 'entrega'}
        aoMudar={(v) => setDialogo(v ? 'entrega' : null)}
        titulo="Criar entrega"
        aEnviar={mEntrega.isPending}
        erro={mEntrega.error}
        aoSubmeter={fEntrega.handleSubmit((d) =>
          mEntrega.mutate(d, { onError: (er) => aplicarErros(er, fEntrega.setError) }),
        )}
      >
        <CampoArea
          nome="endereco"
          rotulo="Morada de entrega"
          obrigatorio
          erros={fEntrega.formState.errors}
          registar={fEntrega.register}
        />
        <CampoArea
          nome="observacoes"
          rotulo="Observações"
          erros={fEntrega.formState.errors}
          registar={fEntrega.register}
        />
      </DialogoFormulario>

      <DialogoConfirmar
        aberto={dialogo === 'iniciar'}
        aoMudar={(v) => setDialogo(v ? 'iniciar' : null)}
        titulo="Iniciar a preparação?"
        aEnviar={mIniciar.isPending}
        aoConfirmar={() => mIniciar.mutate(undefined)}
      >
        A equipa da fazenda começa a separar os artigos desta encomenda.
      </DialogoConfirmar>
      <DialogoConfirmar
        aberto={dialogo === 'concluir'}
        aoMudar={(v) => setDialogo(v ? 'concluir' : null)}
        titulo="Concluir a preparação?"
        aEnviar={mConcluir.isPending}
        aoConfirmar={() => mConcluir.mutate(undefined)}
      >
        Marca a encomenda como preparada e pronta para entrega.
      </DialogoConfirmar>
    </>
  )
}

function Voltar() {
  return (
    <Link
      to="/admin/encomendas"
      className={buttonVariants({ variant: 'link', size: 'sm', className: 'mb-2 -ml-1' })}
    >
      <ArrowLeft /> Encomendas
    </Link>
  )
}

function CartaoPagamento({
  id,
  invalidar,
  estadoEncomenda,
}: {
  id: string
  invalidar: readonly (readonly unknown[])[]
  estadoEncomenda: string
}) {
  const chave = ['admin', 'pagamento', id]
  const q = useQuery({
    queryKey: chave,
    queryFn: () => fazendaApi.pagamentos.obter(id),
    retry: false,
  })
  const [accao, setAccao] = useState<null | 'confirmar' | 'falhar'>(null)
  const f = useForm({ resolver: zodResolver(esquemaPagamento) })
  const m = useMutacao({
    fn: (d: z.infer<typeof esquemaPagamento>) =>
      accao === 'falhar'
        ? fazendaApi.pagamentos.falhar(id, d)
        : fazendaApi.pagamentos.confirmar(id, d),
    invalidar: [chave, ...invalidar],
    sucesso: accao === 'falhar' ? 'Pagamento marcado como falhado.' : 'Pagamento confirmado.',
    aoConcluir: () => setAccao(null),
  })
  return (
    <div className="space-y-3 rounded-xl border border-menta p-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs">{idCurto(id)}</span>
        {q.data && <EmblemaEstado valor={texto(q.data, 'estado', 'status')} />}
      </div>
      {q.isPending && <Skeleton className="h-10" />}
      {q.isError && <ErroConsulta erro={q.error} titulo="Pagamento não encontrado" />}
      {q.data && (
        <>
          <p className="text-lg font-bold text-floresta">
            {(() => {
              const v = numero(q.data, 'valor', 'montante', 'total', 'amount')
              return v == null ? '' : formatarKz(v)
            })()}
          </p>
          {texto(q.data, 'referencia') && (
            <p className="text-xs text-muted-foreground">
              Referência: {texto(q.data, 'referencia')}
            </p>
          )}
          {texto(q.data, 'estado') === 'PENDENTE' && estadoEncomenda === 'AGUARDANDO_PAGAMENTO' ? (
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => {
                  f.reset({})
                  setAccao('confirmar')
                }}
              >
                <CheckCircle2 /> Confirmar
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  f.reset({})
                  setAccao('falhar')
                }}
              >
                <CircleX /> Falhou
              </Button>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Só se confirma ou recusa um pagamento pendente de uma encomenda que aguarda pagamento.
            </p>
          )}
        </>
      )}
      <DialogoFormulario
        aberto={accao !== null}
        aoMudar={(v) => !v && setAccao(null)}
        titulo={accao === 'falhar' ? 'Marcar pagamento como falhado' : 'Confirmar pagamento'}
        descricao={
          accao === 'falhar'
            ? 'A encomenda volta a «Pendente de aprovação». Não é feita nenhuma cobrança externa.'
            : 'A encomenda passa a «Confirmada». Não é feita nenhuma cobrança externa.'
        }
        rotuloSubmeter={accao === 'falhar' ? 'Marcar como falhado' : 'Confirmar pagamento'}
        aEnviar={m.isPending}
        erro={m.error}
        aoSubmeter={f.handleSubmit((d) => m.mutate(d))}
      >
        <CampoTexto
          nome="referencia"
          rotulo="Referência"
          ajuda="Ex.: referência da transferência ou do comprovativo."
          erros={f.formState.errors}
          registar={f.register}
        />
        <CampoArea
          nome="motivo"
          rotulo="Motivo / nota"
          erros={f.formState.errors}
          registar={f.register}
        />
      </DialogoFormulario>
    </div>
  )
}
