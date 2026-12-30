import { z } from 'zod'
import { idCurto, rotuloEnum, texto } from '@/api/fazenda/normalizar'
import { fazendaApi, type DadosFuncionario } from '@/api/fazenda/recursos'
import { ESTADOS_REGISTO } from '@/api/fazenda/tipos'
import { CampoEscolha, CampoTexto } from '@/components/ui/campos'
import { EmblemaEstado } from '../componentes/emblema-estado'
import { EscolherUtilizador } from '../componentes/escolher'
import { PaginaRecurso } from '../componentes/pagina-recurso'
import { K } from '../consultas'
import { nome, opcional, uuid } from '../esquemas'

const esquema = z.object({
  userId: opcional(uuid),
  nome: nome(),
  numeroInterno: opcional(z.string().trim().min(1).max(50)),
  cargo: opcional(z.string().trim().min(1).max(100)),
  estado: opcional(z.enum(ESTADOS_REGISTO)),
})

/** No PATCH, campos vazios passam a null (a API aceita null para desligar o utilizador, número e cargo). */
const paraPatch = (d: Record<string, unknown>): DadosFuncionario => ({
  nome: d.nome as string,
  estado: d.estado as DadosFuncionario['estado'],
  userId: (d.userId as string | undefined) ?? null,
  numeroInterno: (d.numeroInterno as string | undefined) ?? null,
  cargo: (d.cargo as string | undefined) ?? null,
})

export default function PaginaFuncionarios() {
  return (
    <PaginaRecurso
      titulo="Funcionários"
      singular="Funcionário"
      descricao="Equipa da fazenda. Cada utilizador pode ter no máximo um perfil de funcionário."
      chave={K.funcionarios}
      listar={fazendaApi.funcionarios.listar}
      criar={(d) => fazendaApi.funcionarios.criar(d)}
      actualizar={(id, d) => fazendaApi.funcionarios.actualizar(id, paraPatch(d))}
      esquemaCriar={esquema}
      paraFormulario={(r) => ({
        userId: texto(r, 'userId'),
        nome: texto(r, 'nome'),
        numeroInterno: texto(r, 'numeroInterno'),
        cargo: texto(r, 'cargo'),
        estado: texto(r, 'estado'),
      })}
      colunas={[
        { rotulo: 'Nome', valor: (r) => <span className="font-medium">{texto(r, 'nome')}</span> },
        { rotulo: 'Nº interno', valor: (r) => texto(r, 'numeroInterno') || '—' },
        { rotulo: 'Cargo', valor: (r) => texto(r, 'cargo') || '—' },
        {
          rotulo: 'Utilizador',
          valor: (r) => texto(r, 'user.email') || idCurto(texto(r, 'userId')) || '—',
        },
        { rotulo: 'Estado', valor: (r) => <EmblemaEstado valor={texto(r, 'estado')} /> },
      ]}
      Campos={({ form }) => (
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
            nome="numeroInterno"
            rotulo="Número interno"
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoTexto
            nome="cargo"
            rotulo="Cargo"
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoEscolha
            nome="estado"
            rotulo="Estado"
            vazio="(por omissão)"
            opcoes={ESTADOS_REGISTO.map((v) => ({ valor: v, rotulo: rotuloEnum(v) }))}
            erros={form.formState.errors}
            registar={form.register}
          />
          <EscolherUtilizador form={form} rotulo="Conta de utilizador (opcional)" />
        </div>
      )}
    />
  )
}
