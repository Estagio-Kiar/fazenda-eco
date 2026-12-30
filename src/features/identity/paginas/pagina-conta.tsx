import { Tabs } from '@base-ui/react/tabs'
import { ArrowLeft, Building2, LayoutDashboard, LogOut } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Aviso } from '@/components/ui/aviso'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CreditoComercial, MinhasEncomendas } from '@/features/conta/seccoes-cliente'
import { BotaoGoogle, Separador } from '../componentes/botao-google'
import { FormularioEntrar } from '../componentes/formulario-entrar'
import { FormularioRegisto } from '../componentes/formulario-registo'
import { FormularioPedidoB2B } from '../componentes/pedido-b2b'
import { PerfilProprio } from '../componentes/perfil-proprio'
import { useAoExpirarSessao, useSessao, useTerminarSessao } from '../sessao'

const separador =
  'flex-1 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground outline-none data-[active]:bg-background data-[active]:text-floresta data-[active]:shadow-sm'

function Acesso() {
  const [separadorActivo, setSeparadorActivo] = useState<string>('entrar')
  return (
    <div className="container-loja flex justify-center py-10 sm:py-16">
      <div className="w-full max-w-md">
        <h1 className="mb-1 text-3xl font-bold">A minha conta</h1>
        <p className="mb-6 text-muted-foreground">
          Entre ou crie conta para acompanhar as suas encomendas.
        </p>
        <div className="space-y-5 rounded-2xl border border-menta p-5">
          <BotaoGoogle voltarPara="/conta" />
          <Separador texto="ou com e-mail" />
          <Tabs.Root value={separadorActivo} onValueChange={(v) => setSeparadorActivo(String(v))}>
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
              <FormularioRegisto aoConcluir={() => toast.success('Conta criada. Bem-vindo!')} />
            </Tabs.Panel>
          </Tabs.Root>
        </div>
        <Link
          to="/conta/empresa"
          className="mt-5 flex items-center justify-center gap-1.5 text-sm text-primary hover:underline"
        >
          <Building2 className="size-4" /> Compra para uma empresa? Peça o registo B2B
        </Link>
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

/**
 * /conta (Sprint 03, Missões 02, 03 e 05). Sem sessão: entrar, criar conta ou Google.
 * Com sessão (recuperada da API ao abrir ou actualizar a página): perfil próprio, pedido B2B,
 * encomendas e crédito.
 */
export default function PaginaConta() {
  const sessao = useSessao()
  const sair = useTerminarSessao()
  const aoExpirar = useCallback(() => toast('A sua sessão terminou. Entre de novo.'), [])
  useAoExpirarSessao(aoExpirar)

  if (sessao.isPending)
    return (
      <div className="container-loja flex justify-center py-10">
        <title>A minha conta — Fazenda</title>
        <Skeleton className="h-96 w-full max-w-md rounded-2xl" />
      </div>
    )

  if (sessao.isError)
    return (
      <div className="container-loja flex justify-center py-10">
        <title>A minha conta — Fazenda</title>
        <Aviso
          tipo="erro"
          titulo="Não foi possível confirmar a sessão."
          className="w-full max-w-md"
          accao={
            <Button size="sm" variant="outline" onClick={() => sessao.refetch()}>
              Tentar de novo
            </Button>
          }
        >
          {sessao.error.message}
        </Aviso>
      </div>
    )

  if (!sessao.utilizador)
    return (
      <>
        <title>A minha conta — Fazenda</title>
        <Acesso />
      </>
    )

  const u = sessao.utilizador
  return (
    <div className="container-loja py-8 sm:py-10">
      <title>A minha conta — Fazenda</title>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Olá, {u.nome || 'cliente'}</h1>
          <p className="mt-1 text-muted-foreground">{u.email}</p>
        </div>
        <div className="flex gap-2">
          {sessao.admin && (
            <Link to="/admin" className={buttonVariants({ variant: 'outline' })}>
              <LayoutDashboard /> Painel de gestão
            </Link>
          )}
          <Button
            variant="outline"
            onClick={async () => {
              await sair()
              toast('Sessão terminada.')
            }}
          >
            <LogOut /> Sair
          </Button>
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <section className="rounded-2xl border border-menta p-5">
          <h2 className="mb-4 text-lg font-bold">Os meus dados</h2>
          <PerfilProprio />
        </section>
        <section>
          <h2 className="mb-4 text-lg font-bold">As minhas encomendas</h2>
          <MinhasEncomendas />
        </section>
      </div>
      <section className="mt-8 grid gap-8 rounded-2xl border border-menta p-5 lg:grid-cols-2">
        <div>
          <h2 className="mb-1 text-lg font-bold">Conta de empresa</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Compra para um restaurante, hotel ou loja? Peça o registo como empresa (B2B). A equipa
            da fazenda analisa o pedido.
          </p>
          <FormularioPedidoB2B comSessao />
        </div>
        <div>
          <CreditoComercial />
        </div>
      </section>
    </div>
  )
}
