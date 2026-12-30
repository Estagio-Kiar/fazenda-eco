import { Tabs } from '@base-ui/react/tabs'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useFieldArray, useForm, type FieldValues, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { chaveDe, useBaseLocal } from '@/api/mock/base-local'
import {
  EPOCAS,
  UNIDADES,
  type Cabaz,
  type Cupao,
  type Produto,
  type ZonaEntrega,
} from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { formatarKz } from '@/lib/format'
import { Aviso } from '@/components/ui/aviso'
import { CabecalhoPagina } from '../componentes/cabecalho-pagina'
import { CampoArea, CampoCaixa, CampoEscolha, CampoTexto } from '@/components/ui/campos'
import { DialogoConfirmar, DialogoFormulario } from '../componentes/formulario'
import { TabelaAdmin, type Coluna } from '../componentes/tabela'
import { opcional } from '../esquemas'

const separador =
  'inline-flex h-9 items-center rounded-full px-4 text-sm font-medium text-muted-foreground outline-none data-[active]:bg-background data-[active]:text-floresta data-[active]:shadow-sm'

const MODELOS = ['tomate', 'laranja', 'cenoura', 'cebola-roxa', 'abacate']

const paraSlug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

const kz = z.number({ message: 'Indique um valor.' }).min(0, 'Não pode ser negativo.')
const texto2 = (min = 2) => z.string().trim().min(min, `Mínimo de ${min} caracteres.`)

/** Depois de gravar na base local, a loja volta a pedir os dados. */
function useActualizarLoja() {
  const qc = useQueryClient()
  return () => {
    for (const k of ['produtos', 'cabazes', 'categorias', 'zonas-entrega'])
      qc.invalidateQueries({ queryKey: [k] })
  }
}

/** Tabela + formulário para uma colecção da base local. */
function Colecao<T extends object>({
  linhas,
  colunas,
  singular,
  esquema,
  paraFormulario,
  paraRegisto,
  colecao,
  Campos,
}: {
  linhas: T[]
  colunas: Coluna<T>[]
  singular: string
  esquema: z.ZodType<FieldValues>
  paraFormulario: (r?: T) => FieldValues
  paraRegisto: (d: FieldValues, anterior?: T) => T
  colecao: 'produtos' | 'cabazes' | 'cupoes' | 'zonasEntrega'
  Campos: (p: { form: UseFormReturn<FieldValues>; novo: boolean }) => ReactNode
}) {
  const guardar = useBaseLocal((s) => s.guardar)
  const remover = useBaseLocal((s) => s.remover)
  const actualizarLoja = useActualizarLoja()
  const [editar, setEditar] = useState<T | null | undefined>(undefined)
  const [apagar, setApagar] = useState<T | null>(null)
  const form = useForm<FieldValues>({ resolver: zodResolver(esquema as never) })

  const abrir = (r: T | null) => {
    form.reset(paraFormulario(r ?? undefined))
    setEditar(r)
  }

  const submeter = form.handleSubmit((d) => {
    const registo = paraRegisto(d, editar ?? undefined)
    if (!editar && linhas.some((l) => chaveDe(l) === chaveDe(registo))) {
      form.setError(colecao === 'cupoes' ? 'codigo' : 'nome', {
        message: 'Já existe um registo com este identificador.',
      })
      return
    }
    guardar(colecao, registo as never)
    actualizarLoja()
    toast.success(`${singular} guardado.`)
    setEditar(undefined)
  })

  return (
    <>
      <TabelaAdmin
        linhas={linhas}
        colunas={[
          ...colunas,
          {
            rotulo: 'Acções',
            className: 'w-28 text-right',
            valor: (r) => (
              <span className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                <Button size="icon-sm" variant="ghost" aria-label="Editar" onClick={() => abrir(r)}>
                  <Pencil />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Apagar"
                  onClick={() => setApagar(r)}
                >
                  <Trash2 />
                </Button>
              </span>
            ),
          },
        ]}
        chave={(r) => chaveDe(r)}
        aoAbrir={abrir}
        accoes={
          <Button onClick={() => abrir(null)}>
            <Plus /> Novo {singular.toLowerCase()}
          </Button>
        }
      />
      <DialogoFormulario
        aberto={editar !== undefined}
        aoMudar={(v) => !v && setEditar(undefined)}
        titulo={editar ? `Editar ${singular.toLowerCase()}` : `Novo ${singular.toLowerCase()}`}
        aoSubmeter={submeter}
        largo
      >
        <Campos form={form} novo={!editar} />
      </DialogoFormulario>
      <DialogoConfirmar
        aberto={!!apagar}
        aoMudar={(v) => !v && setApagar(null)}
        titulo={`Apagar ${singular.toLowerCase()}?`}
        perigo
        rotulo="Apagar"
        aoConfirmar={() => {
          remover(colecao, chaveDe(apagar!))
          actualizarLoja()
          toast.success(`${singular} apagado.`)
          setApagar(null)
        }}
      >
        Deixa de aparecer na loja. Pode repor os dados de exemplo mais tarde.
      </DialogoConfirmar>
    </>
  )
}

/* ------------------------------------------------------------ produtos */

const esquemaProduto = z.object({
  nome: texto2(),
  slug: opcional(z.string().regex(/^[a-z0-9-]+$/, 'Só letras minúsculas, números e hífenes.')),
  categoria: z.string().min(1, 'Escolha a categoria.'),
  descricaoCurta: texto2(),
  descricao: texto2(10),
  preco: kz.positive('O preço tem de ser maior que zero.'),
  precoAnterior: opcional(kz),
  unidade: z.string().min(1),
  passo: z.number({ message: 'Indique o passo.' }).positive('Maior que zero.'),
  minimo: z.number({ message: 'Indique o mínimo.' }).positive('Maior que zero.'),
  stock: z.number({ message: 'Indique o stock.' }).min(0),
  epoca: z.string().min(1),
  origem: opcional(z.string()),
  imagem1: z.string().trim().min(1, 'Indique o endereço da imagem.'),
  imagem2: opcional(z.string().trim()),
  modelo: opcional(z.string()),
  destaque: z.boolean().optional(),
})

function Produtos() {
  const produtos = useBaseLocal((s) => s.produtos)
  const categorias = useBaseLocal((s) => s.categorias)
  return (
    <Colecao<Produto>
      linhas={produtos}
      singular="Produto"
      colecao="produtos"
      esquema={esquemaProduto}
      colunas={[
        {
          rotulo: 'Produto',
          valor: (p) => (
            <span className="flex items-center gap-3">
              <img src={p.imagens[0]} alt="" className="size-9 rounded-md bg-nevoa object-cover" />
              <span className="font-medium">{p.nome}</span>
            </span>
          ),
          pesquisa: (p) => p.nome,
        },
        {
          rotulo: 'Categoria',
          valor: (p) => categorias.find((c) => c.id === p.categoria)?.nome ?? p.categoria,
        },
        { rotulo: 'Preço', valor: (p) => `${formatarKz(p.preco)} ${UNIDADES[p.unidade].longa}` },
        {
          rotulo: 'Stock',
          valor: (p) =>
            p.stock <= 0 ? <span className="text-destructive">Esgotado</span> : p.stock,
        },
        { rotulo: '3D', valor: (p) => (p.modelo3d ? 'Sim' : '—') },
      ]}
      paraFormulario={(p) =>
        p
          ? {
              ...p,
              imagem1: p.imagens[0],
              imagem2: p.imagens[1] ?? '',
              modelo: p.modelo3d?.modeloUrl.match(/modelos\/(.+)\.glb/)?.[1] ?? '',
              precoAnterior: p.precoAnterior ?? undefined,
            }
          : {
              unidade: 'kg',
              passo: 0.5,
              minimo: 0.5,
              stock: 0,
              epoca: 'todo-ano',
              categoria: categorias[0]?.id,
              destaque: false,
              origem: 'Fazenda',
            }
      }
      paraRegisto={(d, anterior) => ({
        id: anterior?.id ?? `p${Date.now().toString(36)}`,
        criadoEm: anterior?.criadoEm ?? new Date().toISOString(),
        slug: d.slug || paraSlug(d.nome),
        nome: d.nome,
        descricaoCurta: d.descricaoCurta,
        descricao: d.descricao,
        categoria: d.categoria,
        epoca: d.epoca,
        preco: d.preco,
        precoAnterior: d.precoAnterior,
        unidade: d.unidade,
        passo: d.passo,
        minimo: d.minimo,
        stock: d.stock,
        destaque: !!d.destaque,
        origem: d.origem || 'Fazenda',
        imagens: [d.imagem1, d.imagem2].filter(Boolean),
        modelo3d: d.modelo
          ? { modeloUrl: `/modelos/${d.modelo}.glb`, posterUrl: `/modelos/${d.modelo}-poster.svg` }
          : undefined,
      })}
      Campos={({ form }) => {
        const e = form.formState.errors
        const r = form.register
        return (
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto nome="nome" rotulo="Nome" obrigatorio erros={e} registar={r} />
            <CampoTexto
              nome="slug"
              rotulo="Endereço (slug)"
              ajuda="Vazio = gerado a partir do nome."
              erros={e}
              registar={r}
            />
            <CampoEscolha
              nome="categoria"
              rotulo="Categoria"
              obrigatorio
              opcoes={categorias.map((c) => ({ valor: c.id, rotulo: c.nome }))}
              erros={e}
              registar={r}
            />
            <CampoEscolha
              nome="epoca"
              rotulo="Época"
              obrigatorio
              opcoes={Object.entries(EPOCAS).map(([v, l]) => ({ valor: v, rotulo: l }))}
              erros={e}
              registar={r}
            />
            <CampoTexto
              nome="descricaoCurta"
              rotulo="Descrição curta"
              obrigatorio
              ajuda="Ex.: 1 kg · Fazenda"
              erros={e}
              registar={r}
              className="sm:col-span-2"
            />
            <CampoArea
              nome="descricao"
              rotulo="Descrição"
              obrigatorio
              erros={e}
              registar={r}
              className="sm:col-span-2"
            />
            <CampoTexto
              nome="preco"
              rotulo="Preço (Kz)"
              type="number"
              step="any"
              obrigatorio
              erros={e}
              registar={r}
            />
            <CampoTexto
              nome="precoAnterior"
              rotulo="Preço anterior (promoção)"
              type="number"
              step="any"
              erros={e}
              registar={r}
            />
            <CampoEscolha
              nome="unidade"
              rotulo="Unidade de venda"
              obrigatorio
              opcoes={Object.entries(UNIDADES).map(([v, u]) => ({ valor: v, rotulo: u.longa }))}
              erros={e}
              registar={r}
            />
            <CampoTexto
              nome="stock"
              rotulo="Stock"
              type="number"
              step="any"
              obrigatorio
              erros={e}
              registar={r}
            />
            <CampoTexto
              nome="passo"
              rotulo="Passo da quantidade"
              type="number"
              step="any"
              obrigatorio
              ajuda="Ex.: 0,5 para vender ao meio quilo."
              erros={e}
              registar={r}
            />
            <CampoTexto
              nome="minimo"
              rotulo="Quantidade mínima"
              type="number"
              step="any"
              obrigatorio
              erros={e}
              registar={r}
            />
            <CampoTexto
              nome="imagem1"
              rotulo="Imagem principal (URL)"
              obrigatorio
              ajuda="Ex.: /produtos/tomate-maduro.svg ou endereço do Cloudinary."
              erros={e}
              registar={r}
            />
            <CampoTexto nome="imagem2" rotulo="Segunda imagem (URL)" erros={e} registar={r} />
            <CampoEscolha
              nome="modelo"
              rotulo="Modelo 3D"
              vazio="Sem 3D"
              opcoes={MODELOS.map((m) => ({ valor: m, rotulo: m }))}
              erros={e}
              registar={r}
            />
            <CampoTexto nome="origem" rotulo="Origem" erros={e} registar={r} />
            <CampoCaixa
              nome="destaque"
              rotulo="Destaque da colheita"
              ajuda="Aparece no início da loja."
              controlo={form.control}
              className="sm:col-span-2"
            />
          </div>
        )
      }}
    />
  )
}

/* ------------------------------------------------------------ cabazes */

const esquemaCabaz = z.object({
  nome: texto2(),
  slug: opcional(z.string().regex(/^[a-z0-9-]+$/, 'Só letras minúsculas, números e hífenes.')),
  descricao: texto2(),
  serve: texto2(),
  preco: kz.positive('O preço tem de ser maior que zero.'),
  precoAnterior: opcional(kz),
  stock: z.number({ message: 'Indique o stock.' }).min(0),
  imagem: z.string().trim().min(1, 'Indique o endereço da imagem.'),
  itens: z
    .array(
      z.object({
        produtoId: z.string().min(1, 'Escolha o produto.'),
        quantidade: z.number({ message: 'Indique a quantidade.' }).positive('Maior que zero.'),
      }),
    )
    .min(1, 'Adicione pelo menos um produto.'),
})

function ItensCabaz({ form }: { form: UseFormReturn<FieldValues> }) {
  const produtos = useBaseLocal((s) => s.produtos)
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'itens' })
  const erros = form.formState.errors.itens as unknown as
    | {
        message?: string
        [i: number]: { produtoId?: { message?: string }; quantidade?: { message?: string } }
      }
    | undefined
  return (
    <fieldset className="space-y-2 sm:col-span-2">
      <legend className="mb-1 text-sm font-medium text-floresta">
        Produtos do cabaz <span className="text-destructive">*</span>
      </legend>
      {fields.map((f, i) => (
        <div key={f.id} className="flex items-start gap-2">
          <div className="flex-1">
            <NativeSelect
              aria-label={`Produto ${i + 1}`}
              {...form.register(`itens.${i}.produtoId`)}
            >
              <option value="">Escolha…</option>
              {produtos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({UNIDADES[p.unidade].curta})
                </option>
              ))}
            </NativeSelect>
            {erros?.[i]?.produtoId && (
              <p className="mt-1 text-xs text-destructive">{erros[i].produtoId?.message}</p>
            )}
          </div>
          <input
            type="number"
            step="any"
            aria-label={`Quantidade ${i + 1}`}
            className="h-10 w-24 rounded-lg border border-input px-3 text-sm"
            {...form.register(`itens.${i}.quantidade`, { valueAsNumber: true })}
          />
          <Button
            size="icon"
            variant="ghost"
            aria-label="Remover produto"
            onClick={() => remove(i)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {erros?.message && <p className="text-xs text-destructive">{erros.message}</p>}
      <Button size="sm" variant="outline" onClick={() => append({ produtoId: '', quantidade: 1 })}>
        <Plus /> Adicionar produto
      </Button>
    </fieldset>
  )
}

function Cabazes() {
  const cabazes = useBaseLocal((s) => s.cabazes)
  const produtos = useBaseLocal((s) => s.produtos)
  return (
    <Colecao<Cabaz>
      linhas={cabazes}
      singular="Cabaz"
      colecao="cabazes"
      esquema={esquemaCabaz}
      colunas={[
        {
          rotulo: 'Cabaz',
          valor: (c) => <span className="font-medium">{c.nome}</span>,
          pesquisa: (c) => c.nome,
        },
        { rotulo: 'Serve', valor: (c) => c.serve },
        { rotulo: 'Preço', valor: (c) => formatarKz(c.preco) },
        { rotulo: 'Produtos', valor: (c) => c.itens.length },
        { rotulo: 'Stock', valor: (c) => c.stock },
      ]}
      paraFormulario={(c) =>
        c
          ? {
              ...c,
              itens: c.itens.map((i) => ({ produtoId: i.produtoId, quantidade: i.quantidade })),
            }
          : {
              stock: 10,
              itens: [{ produtoId: '', quantidade: 1 }],
              imagem: '/produtos/cabaz-familia.svg',
            }
      }
      paraRegisto={(d, anterior) => ({
        id: anterior?.id ?? `c${Date.now().toString(36)}`,
        slug: d.slug || paraSlug(d.nome),
        nome: d.nome,
        descricao: d.descricao,
        serve: d.serve,
        preco: d.preco,
        precoAnterior: d.precoAnterior,
        stock: d.stock,
        imagem: d.imagem,
        itens: (d.itens as { produtoId: string; quantidade: number }[]).map((i) => {
          const p = produtos.find((x) => x.id === i.produtoId)!
          return { produtoId: p.id, nome: p.nome, unidade: p.unidade, quantidade: i.quantidade }
        }),
      })}
      Campos={({ form }) => {
        const e = form.formState.errors
        const r = form.register
        return (
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto nome="nome" rotulo="Nome" obrigatorio erros={e} registar={r} />
            <CampoTexto
              nome="slug"
              rotulo="Endereço (slug)"
              ajuda="Vazio = gerado a partir do nome."
              erros={e}
              registar={r}
            />
            <CampoArea
              nome="descricao"
              rotulo="Descrição"
              obrigatorio
              erros={e}
              registar={r}
              className="sm:col-span-2"
            />
            <CampoTexto
              nome="serve"
              rotulo="Serve"
              obrigatorio
              ajuda="Ex.: 4 pessoas · 1 semana"
              erros={e}
              registar={r}
            />
            <CampoTexto nome="imagem" rotulo="Imagem (URL)" obrigatorio erros={e} registar={r} />
            <CampoTexto
              nome="preco"
              rotulo="Preço (Kz)"
              type="number"
              step="any"
              obrigatorio
              erros={e}
              registar={r}
            />
            <CampoTexto
              nome="precoAnterior"
              rotulo="Preço anterior"
              type="number"
              step="any"
              erros={e}
              registar={r}
            />
            <CampoTexto
              nome="stock"
              rotulo="Stock"
              type="number"
              obrigatorio
              erros={e}
              registar={r}
            />
            <ItensCabaz form={form} />
          </div>
        )
      }}
    />
  )
}

/* ------------------------------------------------------------ cupões e zonas */

const esquemaCupao = z
  .object({
    codigo: z
      .string()
      .trim()
      .min(3, 'Mínimo de 3 caracteres.')
      .max(30)
      .regex(/^[A-Za-z0-9_-]+$/, 'Só letras, números, - e _.')
      .transform((v) => v.toUpperCase()),
    descricao: texto2(),
    tipo: z.enum(['percentagem', 'valor', 'entrega-gratis']),
    valor: z.number().min(0).optional(),
    minimo: opcional(kz),
  })
  .superRefine((d, ctx) => {
    if (d.tipo === 'percentagem' && !(d.valor && d.valor > 0 && d.valor <= 100))
      ctx.addIssue({ code: 'custom', path: ['valor'], message: 'Entre 1 e 100 %.' })
    if (d.tipo === 'valor' && !(d.valor && d.valor > 0))
      ctx.addIssue({ code: 'custom', path: ['valor'], message: 'Indique o desconto em Kz.' })
  })

const TIPOS_CUPAO = {
  percentagem: 'Percentagem',
  valor: 'Valor fixo (Kz)',
  'entrega-gratis': 'Entrega grátis',
} as const

function Cupoes() {
  const cupoes = useBaseLocal((s) => s.cupoes)
  return (
    <Colecao<Cupao>
      linhas={cupoes}
      singular="Cupão"
      colecao="cupoes"
      esquema={esquemaCupao}
      colunas={[
        {
          rotulo: 'Código',
          valor: (c) => <code className="font-semibold">{c.codigo}</code>,
          pesquisa: (c) => c.codigo,
        },
        { rotulo: 'Descrição', valor: (c) => c.descricao },
        { rotulo: 'Tipo', valor: (c) => TIPOS_CUPAO[c.tipo] },
        {
          rotulo: 'Desconto',
          valor: (c) =>
            c.tipo === 'percentagem'
              ? `${c.valor} %`
              : c.tipo === 'valor'
                ? formatarKz(c.valor)
                : '—',
        },
        { rotulo: 'Compra mínima', valor: (c) => (c.minimo ? formatarKz(c.minimo) : '—') },
      ]}
      paraFormulario={(c) =>
        c ? { ...c, minimo: c.minimo ?? undefined } : { tipo: 'percentagem', valor: 10 }
      }
      paraRegisto={(d) => ({
        codigo: d.codigo,
        descricao: d.descricao,
        tipo: d.tipo,
        valor: d.tipo === 'entrega-gratis' ? 0 : (d.valor ?? 0),
        minimo: d.minimo,
      })}
      Campos={({ form, novo }) => {
        const e = form.formState.errors
        const r = form.register
        return (
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto
              nome="codigo"
              rotulo="Código"
              obrigatorio
              readOnly={!novo}
              ajuda={novo ? 'Ex.: FAZENDA10' : 'O código não pode ser mudado.'}
              erros={e}
              registar={r}
            />
            <CampoEscolha
              nome="tipo"
              rotulo="Tipo"
              obrigatorio
              opcoes={Object.entries(TIPOS_CUPAO).map(([v, l]) => ({ valor: v, rotulo: l }))}
              erros={e}
              registar={r}
            />
            <CampoTexto
              nome="descricao"
              rotulo="Descrição"
              obrigatorio
              erros={e}
              registar={r}
              className="sm:col-span-2"
            />
            <CampoTexto
              nome="valor"
              rotulo="Valor"
              type="number"
              step="any"
              ajuda="Percentagem ou Kz, conforme o tipo."
              erros={e}
              registar={r}
            />
            <CampoTexto
              nome="minimo"
              rotulo="Compra mínima (Kz)"
              type="number"
              step="any"
              erros={e}
              registar={r}
            />
          </div>
        )
      }}
    />
  )
}

const esquemaZona = z.object({ nome: texto2(), custo: kz, prazo: texto2() })

function Zonas() {
  const zonas = useBaseLocal((s) => s.zonasEntrega)
  return (
    <Colecao<ZonaEntrega>
      linhas={zonas}
      singular="Zona de entrega"
      colecao="zonasEntrega"
      esquema={esquemaZona}
      colunas={[
        {
          rotulo: 'Zona',
          valor: (z) => <span className="font-medium">{z.nome}</span>,
          pesquisa: (z) => z.nome,
        },
        { rotulo: 'Custo', valor: (z) => (z.custo ? formatarKz(z.custo) : 'Grátis') },
        { rotulo: 'Prazo', valor: (z) => z.prazo },
      ]}
      paraFormulario={(z) => z ?? { custo: 1500, prazo: 'Dia seguinte' }}
      paraRegisto={(d, anterior) => ({
        id: anterior?.id ?? paraSlug(d.nome),
        nome: d.nome,
        custo: d.custo,
        prazo: d.prazo,
      })}
      Campos={({ form }) => (
        <div className="grid gap-4 sm:grid-cols-3">
          <CampoTexto
            nome="nome"
            rotulo="Zona"
            obrigatorio
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoTexto
            nome="custo"
            rotulo="Custo (Kz)"
            type="number"
            step="any"
            obrigatorio
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoTexto
            nome="prazo"
            rotulo="Prazo"
            obrigatorio
            erros={form.formState.errors}
            registar={form.register}
          />
        </div>
      )}
    />
  )
}

export default function PaginaMontra() {
  const repor = useBaseLocal((s) => s.repor)
  const actualizarLoja = useActualizarLoja()
  const [confirmar, setConfirmar] = useState(false)
  return (
    <>
      <CabecalhoPagina
        titulo="Montra da loja"
        descricao="Produtos, cabazes, cupões e zonas de entrega que a loja mostra aos clientes."
        accoes={
          <Button variant="outline" onClick={() => setConfirmar(true)}>
            <RotateCcw /> Repor dados de exemplo
          </Button>
        }
      />
      <Aviso tipo="alerta" titulo="Gestão local, até a API ter estes endpoints" className="mb-6">
        A Fazenda Eco API ainda não permite criar produtos, cabazes, cupões nem zonas de entrega.
        Por isso, estas alterações ficam guardadas neste navegador e a loja (com dados de exemplo)
        passa a mostrá-las logo. Quando a API as suportar, estas páginas passam a gravar no
        servidor.
      </Aviso>
      <Tabs.Root defaultValue="produtos">
        <Tabs.List className="mb-4 inline-flex flex-wrap rounded-full bg-menta/60 p-1">
          <Tabs.Tab value="produtos" className={separador}>
            Produtos
          </Tabs.Tab>
          <Tabs.Tab value="cabazes" className={separador}>
            Cabazes
          </Tabs.Tab>
          <Tabs.Tab value="cupoes" className={separador}>
            Cupões
          </Tabs.Tab>
          <Tabs.Tab value="zonas" className={separador}>
            Zonas de entrega
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="produtos">
          <Produtos />
        </Tabs.Panel>
        <Tabs.Panel value="cabazes">
          <Cabazes />
        </Tabs.Panel>
        <Tabs.Panel value="cupoes">
          <Cupoes />
        </Tabs.Panel>
        <Tabs.Panel value="zonas">
          <Zonas />
        </Tabs.Panel>
      </Tabs.Root>
      <DialogoConfirmar
        aberto={confirmar}
        aoMudar={setConfirmar}
        titulo="Repor os dados de exemplo?"
        perigo
        rotulo="Repor"
        aoConfirmar={() => {
          repor()
          actualizarLoja()
          toast.success('Dados de exemplo repostos.')
          setConfirmar(false)
        }}
      >
        Apaga as alterações feitas neste navegador e volta aos produtos, cabazes, cupões e zonas de
        exemplo.
      </DialogoConfirmar>
    </>
  )
}
