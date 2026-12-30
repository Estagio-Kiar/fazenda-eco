import { z } from 'zod'
import { formatarData, idCurto, texto } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { ESTADOS_REGISTO } from '@/api/fazenda/tipos'
import { rotuloEnum } from '@/api/fazenda/normalizar'
import { CampoEscolha, CampoTexto } from '@/components/ui/campos'
import { EmblemaEstado } from '../componentes/emblema-estado'
import { EscolherUtilizador } from '../componentes/escolher'
import { PaginaRecurso } from '../componentes/pagina-recurso'
import { K } from '../consultas'
import { nome, opcional, semVazios, uuid } from '../esquemas'

const esquema = z.object({
  userId: opcional(uuid),
  nome: nome(),
  tipo: opcional(z.string().trim().min(2, 'Mínimo de 2 caracteres.').max(50)),
  nif: opcional(z.string().trim().min(3, 'Mínimo de 3 caracteres.').max(30)),
  estado: opcional(z.enum(ESTADOS_REGISTO)),
})

export default function PaginaClientes() {
  return (
    <PaginaRecurso
      titulo="Clientes"
      singular="Cliente"
      descricao="Clientes individuais ou empresas. Um cliente pode estar ligado a uma conta de utilizador."
      chave={K.clientes}
      listar={fazendaApi.clientes.listar}
      criar={(d) => fazendaApi.clientes.criar(semVazios(d))}
      actualizar={(id, d) => {
        const { userId: _u, ...resto } = semVazios(d)
        return fazendaApi.clientes.actualizar(id, resto)
      }}
      esquemaCriar={esquema}
      paraFormulario={(r) => ({
        nome: texto(r, 'nome'),
        tipo: texto(r, 'tipo'),
        nif: texto(r, 'nif'),
        estado: texto(r, 'estado'),
      })}
      colunas={[
        { rotulo: 'Nome', valor: (r) => <span className="font-medium">{texto(r, 'nome')}</span> },
        { rotulo: 'Tipo', valor: (r) => texto(r, 'tipo') || '—' },
        { rotulo: 'NIF', valor: (r) => texto(r, 'nif') || '—' },
        {
          rotulo: 'Conta',
          valor: (r) =>
            texto(r, 'user.email', 'utilizador.email') || idCurto(texto(r, 'userId')) || '—',
        },
        { rotulo: 'Estado', valor: (r) => <EmblemaEstado valor={texto(r, 'estado')} /> },
        { rotulo: 'Criado', valor: (r) => formatarData(texto(r, 'criadoEm', 'createdAt')) || '—' },
      ]}
      Campos={({ form, modo }) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoTexto
            nome="nome"
            rotulo="Nome"
            obrigatorio
            erros={form.formState.errors}
            registar={form.register}
            className="sm:col-span-2"
          />
          <CampoTexto
            nome="tipo"
            rotulo="Tipo"
            ajuda="Ex.: PARTICULAR ou EMPRESA."
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoTexto
            nome="nif"
            rotulo="NIF"
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoEscolha
            nome="estado"
            rotulo="Estado"
            vazio="(manter)"
            opcoes={ESTADOS_REGISTO.map((v) => ({ valor: v, rotulo: rotuloEnum(v) }))}
            erros={form.formState.errors}
            registar={form.register}
          />
          {modo === 'criar' && (
            <EscolherUtilizador form={form} rotulo="Conta de utilizador (opcional)" />
          )}
        </div>
      )}
    />
  )
}
