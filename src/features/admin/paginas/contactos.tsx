import { z } from 'zod'
import { estaActivo, rotuloEnum, texto } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { TIPOS_CONTACTO } from '@/api/fazenda/tipos'
import { Aviso } from '@/components/ui/aviso'
import { CampoCaixa, CampoEscolha, CampoTexto } from '@/components/ui/campos'
import { EmblemaEstado } from '../componentes/emblema-estado'
import { PaginaRecurso } from '../componentes/pagina-recurso'
import { K } from '../consultas'
import { semVazios } from '../esquemas'

const esquema = z.object({
  tipo: z.enum(TIPOS_CONTACTO, { message: 'Escolha o tipo.' }),
  valor: z.string().trim().min(1, 'Indique o contacto.').max(255),
  principal: z.boolean().optional(),
  activo: z.boolean().optional(),
})

export default function PaginaContactos() {
  return (
    <PaginaRecurso
      titulo="Contactos"
      singular="Contacto"
      descricao="E-mails, telefones e WhatsApp registados na API."
      chave={K.contactos}
      listar={fazendaApi.contactos.listar}
      criar={({ activo: _a, ...d }) => fazendaApi.contactos.criar(d)}
      actualizar={(id, d) => fazendaApi.contactos.actualizar(id, semVazios(d))}
      esquemaCriar={esquema}
      paraFormulario={(r) => ({
        tipo: texto(r, 'tipo'),
        valor: texto(r, 'valor'),
        principal: !!r.principal,
        activo: estaActivo(r) ?? true,
      })}
      aviso={
        <Aviso>
          A API não indica a quem pertence um contacto criado aqui: é associado à conta com sessão
          iniciada.
        </Aviso>
      }
      colunas={[
        { rotulo: 'Tipo', valor: (r) => rotuloEnum(texto(r, 'tipo')) },
        {
          rotulo: 'Contacto',
          valor: (r) => <span className="font-medium">{texto(r, 'valor')}</span>,
        },
        { rotulo: 'Principal', valor: (r) => (r.principal ? 'Sim' : 'Não') },
        { rotulo: 'Estado', valor: (r) => <EmblemaEstado valor={estaActivo(r) ?? null} /> },
      ]}
      Campos={({ form, modo }) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoEscolha
            nome="tipo"
            rotulo="Tipo"
            obrigatorio
            vazio="Escolha…"
            opcoes={TIPOS_CONTACTO.map((v) => ({ valor: v, rotulo: rotuloEnum(v) }))}
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoTexto
            nome="valor"
            rotulo="Contacto"
            obrigatorio
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoCaixa nome="principal" rotulo="Contacto principal" controlo={form.control} />
          {modo === 'editar' && (
            <CampoCaixa nome="activo" rotulo="Activo" controlo={form.control} />
          )}
        </div>
      )}
    />
  )
}
