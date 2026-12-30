import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { idCurto, idDe, texto } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { K, useListaApi } from '../consultas'
import { CampoEscolha, CampoTexto } from '@/components/ui/campos'

/** Lista de escolha alimentada por um endpoint da API; se a lista falhar, aceita o UUID escrito à mão. */
function EscolhaApi({
  form,
  nome,
  rotulo,
  ajuda,
  obrigatorio,
  q,
  rotuloDe,
}: {
  form: UseFormReturn<FieldValues>
  nome: string
  rotulo: string
  ajuda?: string
  obrigatorio?: boolean
  q: ReturnType<typeof useListaApi>
  rotuloDe: (r: Record<string, unknown>) => string
}) {
  if (q.isError || (q.data && q.data.itens.length === 0))
    return (
      <CampoTexto
        nome={nome}
        rotulo={rotulo}
        ajuda={ajuda ?? 'Identificador (UUID).'}
        obrigatorio={obrigatorio}
        erros={form.formState.errors}
        registar={form.register}
      />
    )
  return (
    <CampoEscolha
      nome={nome}
      rotulo={rotulo}
      ajuda={ajuda}
      obrigatorio={obrigatorio}
      vazio={q.isPending ? 'A carregar…' : obrigatorio ? 'Escolha…' : '(nenhum)'}
      opcoes={(q.data?.itens ?? []).map((r) => ({ valor: idDe(r), rotulo: rotuloDe(r) }))}
      erros={form.formState.errors}
      registar={form.register}
    />
  )
}

export function EscolherUtilizador(p: {
  form: UseFormReturn<FieldValues>
  nome?: string
  rotulo?: string
  obrigatorio?: boolean
  ajuda?: string
}) {
  const q = useListaApi(['admin', 'utilizadores'], fazendaApi.utilizadores.listar)
  return (
    <EscolhaApi
      {...p}
      nome={p.nome ?? 'userId'}
      rotulo={p.rotulo ?? 'Utilizador'}
      q={q}
      rotuloDe={(r) =>
        `${texto(r, 'nome', 'name') || '(sem nome)'} — ${texto(r, 'email') || idCurto(idDe(r))}`
      }
    />
  )
}

export function EscolherPerfil(p: { form: UseFormReturn<FieldValues>; obrigatorio?: boolean }) {
  const q = useListaApi(K.perfis, fazendaApi.acessos.perfis)
  return (
    <EscolhaApi
      {...p}
      nome="perfilId"
      rotulo="Perfil de acesso"
      q={q}
      rotuloDe={(r) => texto(r, 'nome', 'name') || idCurto(idDe(r))}
    />
  )
}

export function EscolherCliente(p: {
  form: UseFormReturn<FieldValues>
  nome?: string
  rotulo?: string
  obrigatorio?: boolean
  ajuda?: string
}) {
  const q = useListaApi(K.clientes, fazendaApi.clientes.listar)
  return (
    <EscolhaApi
      {...p}
      nome={p.nome ?? 'clienteId'}
      rotulo={p.rotulo ?? 'Cliente'}
      q={q}
      rotuloDe={(r) =>
        `${texto(r, 'nome') || '(sem nome)'}${texto(r, 'nif') ? ` — NIF ${texto(r, 'nif')}` : ''}`
      }
    />
  )
}
