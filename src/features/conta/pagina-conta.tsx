import { Tabs } from '@base-ui/react/tabs'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { LayoutDashboard, LogOut, PackageSearch } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { formatarData, idCurto, idDe, texto } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { consultaSessao, useSessao, useTerminarSessao } from '@/api/fazenda/sessao'
import { Button, buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { CampoTexto } from '@/features/admin/componentes/campos'
import { EmblemaEstado } from '@/features/admin/componentes/emblema-estado'
import { ErroConsulta } from '@/features/admin/componentes/estado-consulta'
import { ErrosApi } from '@/features/admin/componentes/formulario'
import { aplicarErros, useMutacao } from '@/features/admin/componentes/mutacao'
import { TabelaAdmin } from '@/features/admin/componentes/tabela'
import { useListaApi } from '@/features/admin/consultas'
import { confirmar, email, nome, opcional, palavraPasse } from '@/features/admin/esquemas'
import { totalEncomenda } from '@/features/admin/util'
import { MeusDados } from '@/features/admin/paginas/conta'
import { VerificarCredito } from '@/features/admin/paginas/credito'
import { Aviso } from '@/features/admin/componentes/aviso'
import { FormularioEntrar } from '@/features/admin/pagina-entrar'

const esquemaRegisto = z
  .object({ nome: nome(), email, password: palavraPasse, confirmPassword: palavraPasse })
  .superRefine(confirmar)

function CriarConta() {
  const qc = useQueryClient()
  const [erro, setErro] = useState<unknown>(null)
  const f = useForm({ resolver: zodResolver(esquemaRegisto) })
  const submeter = f.handleSubmit(async (d) => {
    setErro(null)
    try {
      await fazendaApi.auth.registar(d)
      await qc.invalidateQueries({ queryKey: consultaSessao.queryKey })
      toast.success('Conta criada. Bem-vindo!')
    } catch (e) {
      aplicarErros(e, f.setError)
      setErro(e)
    }
  })
  const e = f.formState.errors
  return (
    <form onSubmit={submeter} noValidate className="space-y-4">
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
        rotulo="Palavra-passe"
        type="password"
        autoComplete="new-password"
        ajuda="Mínimo de 12 caracteres."
        erros={e}
        registar={f.register}
      />
      <CampoTexto
        nome="confirmPassword"
        rotulo="Confirmar palavra-passe"
        type="password"
        autoComplete="new-password"
        erros={e}
        registar={f.register}
      />
      <ErrosApi erro={erro} />
      <Button type="submit" size="lg" className="w-full" disabled={f.formState.isSubmitting}>
        {f.formState.isSubmitting ? 'A criar…' : 'Criar conta'}
      </Button>
    </form>
  )
}

const separador =
  'flex-1 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground outline-none data-[active]:bg-background data-[active]:text-floresta data-[active]:shadow-sm'

function Encomendas() {
  const q = useListaApi(['conta', 'encomendas'], fazendaApi.encomendas.listar)
  if (q.isError) return <ErroConsulta erro={q.error} aoTentar={() => q.refetch()} />
  if (!q.isPending && !q.data.itens.length)
    return (
      <EmptyState
        icon={PackageSearch}
        title="Ainda não fez encomendas"
        description="As encomendas feitas com esta conta aparecem aqui."
      />
    )
  return (
    <TabelaAdmin
      pesquisavel={false}
      linhas={q.data?.itens ?? []}
      carregando={q.isPending}
      chave={(r, i) => idDe(r) || String(i)}
      colunas={[
        {
          rotulo: 'Encomenda',
          valor: (r) => (
            <span className="font-mono text-xs">
              {texto(r, 'numero', 'codigo') || idCurto(idDe(r))}
            </span>
          ),
        },
        { rotulo: 'Estado', valor: (r) => <EmblemaEstado valor={texto(r, 'estado')} /> },
        { rotulo: 'Total', valor: totalEncomenda },
        { rotulo: 'Data', valor: (r) => formatarData(texto(r, 'criadoEm', 'createdAt')) },
      ]}
    />
  )
}

export default function PaginaConta() {
  const sessao = useSessao()
  const sair = useTerminarSessao()
  const navegar = useNavigate()

  if (sessao.isPending)
    return (
      <div className="container-loja py-10">
        <Skeleton className="h-80 max-w-md rounded-2xl" />
      </div>
    )

  if (!sessao.autenticado)
    return (
      <div className="container-loja flex justify-center py-10 sm:py-16">
        <title>A minha conta — Fazenda</title>
        <div className="w-full max-w-md">
          <h1 className="mb-1 text-3xl font-bold">A minha conta</h1>
          <p className="mb-6 text-muted-foreground">
            Entre ou crie conta para acompanhar as suas encomendas.
          </p>
          {sessao.isError && <ErroConsulta erro={sessao.error} aoTentar={() => sessao.refetch()} />}
          <Tabs.Root defaultValue="entrar" className="rounded-2xl border border-menta p-5">
            <Tabs.List className="mb-5 flex rounded-full bg-nevoa p-1">
              <Tabs.Tab value="entrar" className={separador}>
                Entrar
              </Tabs.Tab>
              <Tabs.Tab value="criar" className={separador}>
                Criar conta
              </Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="entrar">
              <FormularioEntrar aoEntrar={() => toast.success('Sessão iniciada.')} />
            </Tabs.Panel>
            <Tabs.Panel value="criar">
              <CriarConta />
            </Tabs.Panel>
          </Tabs.Root>
        </div>
      </div>
    )

  return (
    <div className="container-loja py-8 sm:py-10">
      <title>A minha conta — Fazenda</title>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">
            Olá, {texto(sessao.utilizador, 'nome') || 'cliente'}
          </h1>
          <p className="mt-1 text-muted-foreground">{texto(sessao.utilizador, 'email')}</p>
        </div>
        <div className="flex gap-2">
          {sessao.admin !== false && (
            <Link to="/admin" className={buttonVariants({ variant: 'outline' })}>
              <LayoutDashboard /> Painel de gestão
            </Link>
          )}
          <Button
            variant="outline"
            onClick={async () => {
              await sair()
              toast('Sessão terminada.')
              navegar('/conta')
            }}
          >
            <LogOut /> Sair
          </Button>
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <section className="rounded-2xl border border-menta p-5">
          <h2 className="mb-4 text-lg font-bold">Os meus dados</h2>
          <MeusDados chave={['conta']} />
        </section>
        <section>
          <h2 className="mb-4 text-lg font-bold">As minhas encomendas</h2>
          <Encomendas />
        </section>
      </div>
      <section className="mt-8 grid gap-8 rounded-2xl border border-menta p-5 lg:grid-cols-2">
        <div>
          <h2 className="mb-1 text-lg font-bold">Conta de empresa</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Compra para um restaurante, hotel ou loja? Peça o registo como empresa (B2B). A equipa
            da fazenda analisa o pedido.
          </p>
          <PedidoEmpresa />
        </div>
        <div>
          <h2 className="mb-1 text-lg font-bold">Crédito comercial</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Para empresas com crédito aprovado: veja se um valor pode ser pago a crédito.
          </p>
          <VerificarCredito />
        </div>
      </section>
    </div>
  )
}

const esquemaEmpresa = z.object({
  nomeEmpresa: z
    .string()
    .trim()
    .min(2, 'Indique o nome da empresa (mínimo 2 caracteres).')
    .max(150, 'Máximo de 150 caracteres.'),
  nif: opcional(
    z.string().trim().min(3, 'NIF demasiado curto.').max(30, 'Máximo de 30 caracteres.'),
  ),
})

/** POST /identity/b2b-registration, ligado à ficha de cliente da conta quando ela existe. */
function PedidoEmpresa() {
  const cliente = useQuery({
    queryKey: ['conta', 'cliente'],
    queryFn: fazendaApi.clientes.eu,
    retry: false,
  })
  const f = useForm({ resolver: zodResolver(esquemaEmpresa) })
  const [enviado, setEnviado] = useState(false)
  const m = useMutacao({
    fn: (d: z.infer<typeof esquemaEmpresa>) =>
      fazendaApi.b2b.criar({ ...d, clienteId: idDe(cliente.data) || undefined }),
    aoConcluir: () => setEnviado(true),
  })
  if (enviado)
    return (
      <Aviso tipo="info" titulo="Pedido enviado">
        Recebemos o seu pedido de conta de empresa. Será contactado depois da análise.
      </Aviso>
    )
  return (
    <form
      onSubmit={f.handleSubmit((d) => m.mutate(d, { onError: (e) => aplicarErros(e, f.setError) }))}
      noValidate
      className="space-y-4"
    >
      <CampoTexto
        nome="nomeEmpresa"
        rotulo="Nome da empresa"
        obrigatorio
        erros={f.formState.errors}
        registar={f.register}
      />
      <CampoTexto nome="nif" rotulo="NIF" erros={f.formState.errors} registar={f.register} />
      <ErrosApi erro={m.error} />
      <Button type="submit" disabled={m.isPending}>
        {m.isPending ? 'A enviar…' : 'Pedir conta de empresa'}
      </Button>
    </form>
  )
}
