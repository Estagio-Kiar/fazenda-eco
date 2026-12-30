import { Tabs } from '@base-ui/react/tabs'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, PackageSearch } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { mensagemDeErro } from '@/api/fazenda/cliente'
import {
  campo,
  estaActivo,
  idCurto,
  idDe,
  numero,
  paraLista,
  texto,
  type Registo,
} from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { formatarKz } from '@/lib/format'
import { Aviso } from '@/components/ui/aviso'
import { CabecalhoPagina } from '../componentes/cabecalho-pagina'
import { DetalheRegisto } from '../componentes/detalhe-registo'
import { EmblemaEstado } from '../componentes/emblema-estado'
import { ErroConsulta } from '../componentes/estado-consulta'
import { TabelaAdmin } from '../componentes/tabela'
import { K } from '../consultas'

const LIMITE = 20
const separador =
  'inline-flex h-9 items-center rounded-full px-4 text-sm font-medium text-muted-foreground outline-none data-[active]:bg-background data-[active]:text-floresta data-[active]:shadow-sm'

/** Apresentações comerciais (embalagens/unidades de venda) de um produto, onde quer que venham. */
function apresentacoesDe(p: Registo): Registo[] {
  const directas = campo(p, 'apresentacoes', 'presentations', 'apresentacoesComerciais')
  if (Array.isArray(directas)) return directas as Registo[]
  const variantes = campo(p, 'variantes', 'variants')
  if (Array.isArray(variantes))
    return (variantes as Registo[]).flatMap((v) => {
      const a = campo(v, 'apresentacoes', 'presentations')
      return Array.isArray(a) ? (a as Registo[]) : []
    })
  return []
}

function quantidadeDe(a: Registo) {
  const n = Number(texto(a, 'quantidade'))
  return Number.isFinite(n) && n > 0 ? n.toLocaleString('pt-PT', { maximumFractionDigits: 3 }) : ''
}

function Paginacao({
  pagina,
  total,
  aoMudar,
}: {
  pagina: number
  total: number
  aoMudar: (p: number) => void
}) {
  const paginas = Math.max(1, Math.ceil(total / LIMITE))
  if (paginas <= 1) return null
  return (
    <div className="mt-3 flex items-center justify-end gap-2 text-sm">
      <Button
        size="sm"
        variant="outline"
        disabled={pagina <= 1}
        onClick={() => aoMudar(pagina - 1)}
        aria-label="Página anterior"
      >
        <ChevronLeft />
      </Button>
      <span className="tabular-nums">
        {pagina} / {paginas}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={pagina >= paginas}
        onClick={() => aoMudar(pagina + 1)}
        aria-label="Página seguinte"
      >
        <ChevronRight />
      </Button>
    </div>
  )
}

function Disponibilidade({ id }: { id: string }) {
  const m = useMutation({ mutationFn: () => fazendaApi.catalogo.disponibilidade(id) })
  return (
    <div className="space-y-2">
      <Button size="sm" variant="outline" onClick={() => m.mutate()} disabled={m.isPending}>
        {m.isPending ? 'A consultar…' : 'Ver disponibilidade em stock'}
      </Button>
      {m.isError && <p className="text-xs text-destructive">{mensagemDeErro(m.error)}</p>}
      {m.data && <DetalheRegisto registo={m.data} />}
    </div>
  )
}

function Produtos() {
  const [pagina, setPagina] = useState(1)
  const [categoria, setCategoria] = useState('')
  const [aberto, setAberto] = useState<Registo | null>(null)
  const cats = useQuery({
    queryKey: [...K.catalogo, 'categorias-todas'],
    queryFn: async () => paraLista(await fazendaApi.catalogo.categorias({ limit: 100 })),
  })
  const q = useQuery({
    queryKey: [...K.catalogo, 'produtos', pagina, categoria],
    queryFn: async () =>
      paraLista(
        await fazendaApi.catalogo.produtos({
          page: pagina,
          limit: LIMITE,
          categoryId: categoria || undefined,
        }),
      ),
    placeholderData: (a) => a,
  })
  const detalhe = useQuery({
    queryKey: [...K.catalogo, 'produto', aberto ? idDe(aberto) : ''],
    queryFn: () => fazendaApi.catalogo.produto(idDe(aberto!)),
    enabled: !!aberto,
  })
  const produto = (detalhe.data ?? aberto) as Registo | null

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <NativeSelect
          value={categoria}
          onChange={(e) => {
            setCategoria(e.target.value)
            setPagina(1)
          }}
          aria-label="Filtrar por categoria"
          className="w-64"
        >
          <option value="">Todas as categorias</option>
          {cats.data?.itens.map((c) => (
            <option key={idDe(c)} value={idDe(c)}>
              {texto(c, 'nome', 'name')}
            </option>
          ))}
        </NativeSelect>
        <span className="text-sm text-muted-foreground">
          {q.data ? `${q.data.total} produtos` : ''}
        </span>
      </div>
      {q.isError ? (
        <ErroConsulta erro={q.error} aoTentar={() => q.refetch()} />
      ) : (
        <TabelaAdmin
          linhas={q.data?.itens ?? []}
          carregando={q.isPending}
          chave={(r, i) => idDe(r) || String(i)}
          aoAbrir={setAberto}
          vazio="A API ainda não tem produtos no catálogo."
          colunas={[
            {
              rotulo: 'Produto',
              valor: (r) => <span className="font-medium">{texto(r, 'nome', 'name')}</span>,
            },
            {
              rotulo: 'Categoria',
              valor: (r) =>
                texto(r, 'categoria.nome', 'categoriaNome', 'category.name') ||
                idCurto(texto(r, 'categoriaId', 'categoryId')) ||
                '—',
            },
            { rotulo: 'Apresentações', valor: (r) => apresentacoesDe(r).length || '—' },
            { rotulo: 'Estado', valor: (r) => <EmblemaEstado valor={estaActivo(r) ?? null} /> },
          ]}
        />
      )}
      {q.data && <Paginacao pagina={pagina} total={q.data.total} aoMudar={setPagina} />}

      <Sheet open={!!aberto} onOpenChange={(v) => !v && setAberto(null)}>
        {produto && (
          <SheetContent
            title={texto(produto, 'nome', 'name') || 'Produto'}
            description={<span className="font-mono text-xs">{idDe(produto)}</span>}
          >
            <div className="space-y-5">
              {apresentacoesDe(produto).length > 0 && (
                <section>
                  <h3 className="mb-2 text-sm font-semibold">Apresentações e stock</h3>
                  <ul className="space-y-3">
                    {apresentacoesDe(produto).map((a) => (
                      <li
                        key={idDe(a)}
                        className="space-y-2 rounded-xl border border-menta p-3 text-sm"
                      >
                        <p className="font-medium">
                          {texto(a, 'nome', 'descricao', 'unidade') || idCurto(idDe(a))}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {[
                            texto(a, 'sku'),
                            [quantidadeDe(a), texto(a, 'unidade')].filter(Boolean).join(' '),
                            (() => {
                              const v = numero(a, 'precos.0.valor')
                              return v == null ? 'sem preço activo' : formatarKz(v)
                            })(),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        <Disponibilidade id={idDe(a)} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <DetalheRegisto registo={produto} />
            </div>
          </SheetContent>
        )}
      </Sheet>
    </>
  )
}

function Categorias() {
  const [pagina, setPagina] = useState(1)
  const q = useQuery({
    queryKey: [...K.catalogo, 'categorias', pagina],
    queryFn: async () =>
      paraLista(await fazendaApi.catalogo.categorias({ page: pagina, limit: LIMITE })),
    placeholderData: (a) => a,
  })
  return q.isError ? (
    <ErroConsulta erro={q.error} aoTentar={() => q.refetch()} />
  ) : (
    <>
      <TabelaAdmin
        linhas={q.data?.itens ?? []}
        carregando={q.isPending}
        chave={(r, i) => idDe(r) || String(i)}
        vazio="A API ainda não tem categorias."
        colunas={[
          {
            rotulo: 'Categoria',
            valor: (r) => <span className="font-medium">{texto(r, 'nome', 'name')}</span>,
          },
          { rotulo: 'Descrição', valor: (r) => texto(r, 'descricao') || '—' },
          {
            rotulo: 'Categoria-mãe',
            valor: (r) =>
              texto(r, 'categoriaPai.nome', 'parent.name') ||
              idCurto(texto(r, 'categoriaPaiId', 'parentId')) ||
              '—',
          },
        ]}
      />
      {q.data && <Paginacao pagina={pagina} total={q.data.total} aoMudar={setPagina} />}
    </>
  )
}

function ConsultarStock() {
  const [id, setId] = useState('')
  const [pedido, setPedido] = useState('')
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setPedido(id.trim())
  }
  return (
    <div className="max-w-xl space-y-4">
      <form onSubmit={enviar} className="flex gap-2">
        <Input
          value={id}
          onChange={(e) => setId(e.target.value)}
          placeholder="ID da apresentação (UUID)"
          aria-label="ID da apresentação"
        />
        <Button type="submit">
          <PackageSearch /> Consultar
        </Button>
      </form>
      {pedido && <Disponibilidade key={pedido} id={pedido} />}
    </div>
  )
}

export default function PaginaCatalogoApi() {
  return (
    <>
      <CabecalhoPagina
        titulo="Catálogo e stock (API)"
        descricao="Produtos, categorias e disponibilidade tal como estão na Fazenda Eco API."
      />
      <Aviso tipo="alerta" titulo="A API do catálogo ainda é só de leitura" className="mb-6">
        Ainda não há endpoints para criar ou editar produtos, categorias e stock. Enquanto isso, a
        montra da loja é gerida em{' '}
        <Link
          to="/admin/loja"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Montra da loja
        </Link>
        .
      </Aviso>
      <Tabs.Root defaultValue="produtos">
        <Tabs.List className="mb-4 inline-flex rounded-full bg-menta/60 p-1">
          <Tabs.Tab value="produtos" className={separador}>
            Produtos
          </Tabs.Tab>
          <Tabs.Tab value="categorias" className={separador}>
            Categorias
          </Tabs.Tab>
          <Tabs.Tab value="stock" className={separador}>
            Consultar stock
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="produtos">
          <Produtos />
        </Tabs.Panel>
        <Tabs.Panel value="categorias">
          <Categorias />
        </Tabs.Panel>
        <Tabs.Panel value="stock">
          <ConsultarStock />
        </Tabs.Panel>
      </Tabs.Root>
    </>
  )
}
