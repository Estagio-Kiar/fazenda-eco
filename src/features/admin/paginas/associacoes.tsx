import { z } from 'zod'
import { formatarData, idCurto, texto } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { CampoTexto } from '@/components/ui/campos'
import { EscolherUtilizador } from '../componentes/escolher'
import { PaginaRecurso } from '../componentes/pagina-recurso'
import { K } from '../consultas'
import { uuid } from '../esquemas'

const esquema = z.object({ userId: uuid, empresaId: uuid })

export default function PaginaAssociacoes() {
  return (
    <PaginaRecurso
      titulo="Associações a empresas"
      singular="Associação"
      descricao="Liga utilizadores a empresas clientes, para comprarem em nome delas."
      chave={K.associacoes}
      listar={fazendaApi.associacoes.listar}
      criar={(d) => fazendaApi.associacoes.criar(d as never)}
      esquemaCriar={esquema}
      colunas={[
        {
          rotulo: 'Utilizador',
          valor: (r) =>
            texto(r, 'user.nome', 'user.email', 'utilizador.nome') || idCurto(texto(r, 'userId')),
        },
        {
          rotulo: 'Empresa',
          valor: (r) =>
            texto(r, 'empresa.nomeComercial', 'empresa.razaoSocial', 'empresa.nome') ||
            idCurto(texto(r, 'empresaId')),
        },
        { rotulo: 'Desde', valor: (r) => formatarData(texto(r, 'criadoEm', 'createdAt')) || '—' },
      ]}
      Campos={({ form }) => (
        <div className="space-y-4">
          <EscolherUtilizador form={form} obrigatorio />
          <CampoTexto
            nome="empresaId"
            rotulo="Empresa (ID)"
            obrigatorio
            ajuda="ID da empresa cliente (UUID). A empresa é criada quando se aprova um pedido B2B; a API ainda não tem uma lista de empresas, por isso o ID tem de ser consultado na base de dados ou numa associação existente."
            erros={form.formState.errors}
            registar={form.register}
          />
        </div>
      )}
    />
  )
}
