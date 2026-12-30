import { Tabs } from '@base-ui/react/tabs'
import { z } from 'zod'
import { estaActivo, texto } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { CampoArea, CampoCaixa, CampoTexto } from '@/components/ui/campos'
import { EmblemaEstado } from '../componentes/emblema-estado'
import { PaginaRecurso } from '../componentes/pagina-recurso'
import { K } from '../consultas'
import { nome, opcional, semVazios } from '../esquemas'

const perfil = z.object({
  nome: nome(100).transform((v) => v.toUpperCase()),
  descricao: opcional(z.string().trim().min(2, 'Mínimo de 2 caracteres.').max(255)),
  activo: z.boolean().optional(),
})
const permissao = z.object({
  codigo: z.string().trim().min(2, 'Mínimo de 2 caracteres.').max(150),
  descricao: opcional(z.string().trim().min(2).max(255)),
})

const separador =
  'inline-flex h-9 items-center rounded-full px-4 text-sm font-medium text-muted-foreground outline-none data-[active]:bg-background data-[active]:text-floresta data-[active]:shadow-sm'

export default function PaginaPerfis() {
  return (
    <Tabs.Root defaultValue="perfis">
      <Tabs.List
        className="mb-6 inline-flex rounded-full bg-menta/60 p-1"
        aria-label="Perfis e permissões"
      >
        <Tabs.Tab value="perfis" className={separador}>
          Perfis de acesso
        </Tabs.Tab>
        <Tabs.Tab value="permissoes" className={separador}>
          Permissões
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="perfis">
        <PaginaRecurso
          titulo="Perfis de acesso"
          singular="Perfil"
          descricao="Os perfis CLIENTE e ADMINISTRADOR são obrigatórios. As operações de gestão exigem ADMINISTRADOR."
          chave={K.perfis}
          listar={fazendaApi.acessos.perfis}
          criar={(d) => fazendaApi.acessos.criarPerfil(d)}
          actualizar={(id, d) => fazendaApi.acessos.actualizarPerfil(id, semVazios(d))}
          esquemaCriar={perfil}
          paraFormulario={(r) => ({
            nome: texto(r, 'nome'),
            descricao: texto(r, 'descricao'),
            activo: estaActivo(r) ?? true,
          })}
          colunas={[
            {
              rotulo: 'Nome',
              valor: (r) => <span className="font-medium">{texto(r, 'nome')}</span>,
            },
            { rotulo: 'Descrição', valor: (r) => texto(r, 'descricao') || '—' },
            { rotulo: 'Estado', valor: (r) => <EmblemaEstado valor={estaActivo(r) ?? null} /> },
          ]}
          Campos={({ form }) => (
            <div className="space-y-4">
              <CampoTexto
                nome="nome"
                rotulo="Nome"
                obrigatorio
                ajuda="Em maiúsculas, ex.: GESTOR_STOCK."
                erros={form.formState.errors}
                registar={form.register}
              />
              <CampoArea
                nome="descricao"
                rotulo="Descrição"
                erros={form.formState.errors}
                registar={form.register}
              />
              <CampoCaixa nome="activo" rotulo="Perfil activo" controlo={form.control} />
            </div>
          )}
        />
      </Tabs.Panel>
      <Tabs.Panel value="permissoes">
        <PaginaRecurso
          titulo="Permissões"
          singular="Permissão"
          descricao="Códigos únicos de permissão (ex.: encomendas.gerir)."
          chave={K.permissoes}
          listar={fazendaApi.acessos.permissoes}
          criar={(d) => fazendaApi.acessos.criarPermissao(d as never)}
          esquemaCriar={permissao}
          colunas={[
            {
              rotulo: 'Código',
              valor: (r) => <code className="text-xs">{texto(r, 'codigo')}</code>,
            },
            { rotulo: 'Descrição', valor: (r) => texto(r, 'descricao') || '—' },
          ]}
          Campos={({ form }) => (
            <div className="space-y-4">
              <CampoTexto
                nome="codigo"
                rotulo="Código"
                obrigatorio
                erros={form.formState.errors}
                registar={form.register}
              />
              <CampoArea
                nome="descricao"
                rotulo="Descrição"
                erros={form.formState.errors}
                registar={form.register}
              />
            </div>
          )}
        />
      </Tabs.Panel>
    </Tabs.Root>
  )
}
