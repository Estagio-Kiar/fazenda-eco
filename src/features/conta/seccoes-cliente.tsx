import { PackageSearch } from 'lucide-react'
import { fazendaApi } from '@/api/fazenda/recursos'
import { formatarData, idCurto, idDe, texto } from '@/api/fazenda/normalizar'
import { EmptyState } from '@/components/ui/empty-state'
import { EmblemaEstado } from '@/features/admin/componentes/emblema-estado'
import { ErroConsulta } from '@/features/admin/componentes/estado-consulta'
import { TabelaAdmin } from '@/features/admin/componentes/tabela'
import { useListaApi } from '@/features/admin/consultas'
import { VerificarCredito } from '@/features/admin/paginas/credito'
import { totalEncomenda } from '@/features/admin/util'

/**
 * Secções da conta do cliente que não pertencem a Identity (encomendas e crédito).
 * Mantêm-se como estavam; a página /conta passou para src/features/identity/.
 */
export function MinhasEncomendas() {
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

export function CreditoComercial() {
  return (
    <>
      <h2 className="mb-1 text-lg font-bold">Crédito comercial</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Para empresas com crédito aprovado: veja se um valor pode ser pago a crédito.
      </p>
      <VerificarCredito />
    </>
  )
}
