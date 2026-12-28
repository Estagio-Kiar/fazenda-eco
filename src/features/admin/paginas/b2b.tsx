import { zodResolver } from '@hookform/resolvers/zod'
import { Gavel } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { formatarData, rotuloEnum, texto } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { DECISOES_B2B } from '@/api/fazenda/tipos'
import { Button } from '@/components/ui/button'
import { Aviso } from '../componentes/aviso'
import { CampoArea, CampoEscolha, CampoTexto } from '../componentes/campos'
import { EmblemaEstado } from '../componentes/emblema-estado'
import { EscolherCliente } from '../componentes/escolher'
import { DialogoFormulario } from '../componentes/formulario'
import { aplicarErros, useMutacao } from '../componentes/mutacao'
import { PaginaRecurso } from '../componentes/pagina-recurso'
import { K } from '../consultas'
import { opcional, semVazios, uuid } from '../esquemas'

const novo = z.object({
  nomeEmpresa: z.string().trim().min(2, 'Mínimo de 2 caracteres.').max(150),
  nif: opcional(z.string().trim().min(3).max(30)),
  clienteId: opcional(uuid),
})

const decisao = z
  .object({
    estado: z.enum(DECISOES_B2B, { message: 'Escolha a decisão.' }),
    motivoDecisao: opcional(z.string().trim().min(2).max(500)),
  })
  .superRefine((d, ctx) => {
    if (d.estado === 'REJEITADO' && !d.motivoDecisao)
      ctx.addIssue({
        code: 'custom',
        path: ['motivoDecisao'],
        message: 'Indique o motivo da rejeição.',
      })
  })

function Decidir({ registo, fechar }: { registo: Record<string, unknown>; fechar: () => void }) {
  const [aberto, setAberto] = useState(false)
  const f = useForm({ resolver: zodResolver(decisao) })
  const m = useMutacao({
    fn: (d: z.infer<typeof decisao>) => fazendaApi.b2b.decidir(texto(registo, 'id'), d),
    invalidar: [K.b2b, K.clientes],
    sucesso: 'Decisão registada.',
    aoConcluir: () => {
      setAberto(false)
      fechar()
    },
  })
  if (!/PENDENTE/i.test(texto(registo, 'estado'))) return null
  return (
    <>
      <Button
        onClick={() => {
          f.reset({})
          setAberto(true)
        }}
      >
        <Gavel /> Decidir
      </Button>
      <DialogoFormulario
        aberto={aberto}
        aoMudar={setAberto}
        titulo={`Decidir pedido de ${texto(registo, 'nomeEmpresa')}`}
        descricao="Um pedido decidido não pode voltar a ser decidido."
        aEnviar={m.isPending}
        erro={m.error}
        rotuloSubmeter="Registar decisão"
        aoSubmeter={f.handleSubmit((d) =>
          m.mutate(d, { onError: (e) => aplicarErros(e, f.setError) }),
        )}
      >
        <CampoEscolha
          nome="estado"
          rotulo="Decisão"
          obrigatorio
          vazio="Escolha…"
          opcoes={DECISOES_B2B.map((v) => ({ valor: v, rotulo: rotuloEnum(v) }))}
          erros={f.formState.errors}
          registar={f.register}
        />
        <CampoArea
          nome="motivoDecisao"
          rotulo="Motivo"
          ajuda="Obrigatório ao rejeitar."
          erros={f.formState.errors}
          registar={f.register}
        />
      </DialogoFormulario>
    </>
  )
}

export default function PaginaB2B() {
  return (
    <PaginaRecurso
      titulo="Pedidos B2B"
      singular="Pedido B2B"
      descricao="Pedidos de empresas para comprar com condições B2B. Aprove, rejeite (com motivo) ou cancele."
      chave={K.b2b}
      listar={fazendaApi.b2b.listar}
      criar={(d) => fazendaApi.b2b.criar(semVazios(d) as never)}
      esquemaCriar={novo}
      invalidarTambem={[K.clientes]}
      aviso={
        <Aviso>
          Os pedidos chegam pelo registo público. Também pode registar um pedido em nome de uma
          empresa.
        </Aviso>
      }
      colunas={[
        {
          rotulo: 'Empresa',
          valor: (r) => <span className="font-medium">{texto(r, 'nomeEmpresa')}</span>,
        },
        { rotulo: 'NIF', valor: (r) => texto(r, 'nif') || '—' },
        { rotulo: 'Estado', valor: (r) => <EmblemaEstado valor={texto(r, 'estado')} /> },
        {
          rotulo: 'Pedido em',
          valor: (r) => formatarData(texto(r, 'criadoEm', 'createdAt')) || '—',
        },
        { rotulo: 'Motivo', valor: (r) => texto(r, 'motivoDecisao') || '—' },
      ]}
      AccoesDetalhe={Decidir}
      Campos={({ form }) => (
        <div className="space-y-4">
          <CampoTexto
            nome="nomeEmpresa"
            rotulo="Nome da empresa"
            obrigatorio
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoTexto
            nome="nif"
            rotulo="NIF"
            erros={form.formState.errors}
            registar={form.register}
          />
          <EscolherCliente form={form} rotulo="Cliente associado (opcional)" />
        </div>
      )}
    />
  )
}
