import { UserX } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { estaActivo, formatarData, texto } from '@/api/fazenda/normalizar'
import { fazendaApi } from '@/api/fazenda/recursos'
import { perfilDe } from '@/features/identity/sessao'
import { Button } from '@/components/ui/button'
import { Aviso } from '@/components/ui/aviso'
import { CampoCaixa, CampoTexto } from '@/components/ui/campos'
import { EmblemaEstado } from '../componentes/emblema-estado'
import { EscolherPerfil } from '../componentes/escolher'
import { DialogoConfirmar } from '../componentes/formulario'
import { useMutacao } from '../componentes/mutacao'
import { PaginaRecurso } from '../componentes/pagina-recurso'
import { K } from '../consultas'
import { confirmar, email, nome, opcional, palavraPasse, semVazios, uuid } from '../esquemas'

const criar = z
  .object({
    perfilId: uuid,
    email,
    nome: nome(),
    password: palavraPasse,
    confirmPassword: palavraPasse,
  })
  .superRefine(confirmar)

const editar = z
  .object({
    perfilId: opcional(uuid),
    email: opcional(email),
    nome: opcional(nome()),
    password: opcional(palavraPasse),
    confirmPassword: opcional(palavraPasse),
    activo: z.boolean().optional(),
  })
  .superRefine(confirmar)

function Desactivar({ registo, fechar }: { registo: Record<string, unknown>; fechar: () => void }) {
  const [aberto, setAberto] = useState(false)
  const m = useMutacao({
    fn: () => fazendaApi.utilizadores.desactivar(texto(registo, 'id')),
    invalidar: [K.utilizadores],
    sucesso: 'Utilizador desactivado.',
    aoConcluir: () => {
      setAberto(false)
      fechar()
    },
  })
  if (estaActivo(registo) === false) return null
  return (
    <>
      <Button variant="outline" onClick={() => setAberto(true)}>
        <UserX /> Desactivar
      </Button>
      <DialogoConfirmar
        aberto={aberto}
        aoMudar={setAberto}
        perigo
        rotulo="Desactivar"
        titulo="Desactivar este utilizador?"
        aEnviar={m.isPending}
        aoConfirmar={() => m.mutate(undefined)}
      >
        <p>
          {texto(registo, 'nome')} ({texto(registo, 'email')}) deixa de poder entrar e as sessões
          abertas são terminadas. O histórico não é apagado.
        </p>
      </DialogoConfirmar>
    </>
  )
}

export default function PaginaUtilizadores() {
  return (
    <PaginaRecurso
      titulo="Utilizadores"
      singular="Utilizador"
      descricao="Contas que entram na loja e no painel. O perfil define o que cada conta pode fazer."
      chave={K.utilizadores}
      listar={fazendaApi.utilizadores.listar}
      criar={(d) => fazendaApi.utilizadores.criar(d)}
      actualizar={(id, d) => {
        const { confirmPassword: _c, ...resto } = semVazios(d)
        return fazendaApi.utilizadores.actualizar(id, resto)
      }}
      esquemaCriar={criar}
      esquemaEditar={editar}
      paraFormulario={(r) => ({
        perfilId: texto(r, 'perfilId', 'perfil.id'),
        email: texto(r, 'email'),
        nome: texto(r, 'nome'),
        activo: estaActivo(r) ?? true,
      })}
      colunas={[
        {
          rotulo: 'Nome',
          valor: (r) => <span className="font-medium">{texto(r, 'nome', 'name') || '—'}</span>,
        },
        { rotulo: 'E-mail', valor: (r) => texto(r, 'email') },
        { rotulo: 'Perfil', valor: (r) => perfilDe(r) || '—' },
        { rotulo: 'Estado', valor: (r) => <EmblemaEstado valor={estaActivo(r) ?? null} /> },
        {
          rotulo: 'Último acesso',
          valor: (r) => formatarData(texto(r, 'ultimoAcesso', 'ultimoLogin', 'lastLoginAt')) || '—',
        },
      ]}
      AccoesDetalhe={Desactivar}
      Campos={({ form, modo }) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoTexto
            nome="nome"
            rotulo="Nome"
            obrigatorio={modo === 'criar'}
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoTexto
            nome="email"
            rotulo="E-mail"
            type="email"
            obrigatorio={modo === 'criar'}
            erros={form.formState.errors}
            registar={form.register}
          />
          <EscolherPerfil form={form} obrigatorio={modo === 'criar'} />
          <div className="hidden sm:block" />
          <CampoTexto
            nome="password"
            rotulo={modo === 'editar' ? 'Nova palavra-passe' : 'Palavra-passe'}
            type="password"
            autoComplete="new-password"
            obrigatorio={modo === 'criar'}
            ajuda={
              modo === 'editar'
                ? 'Deixe em branco para manter. Mudar termina as sessões da conta.'
                : 'Mínimo de 12 caracteres.'
            }
            erros={form.formState.errors}
            registar={form.register}
          />
          <CampoTexto
            nome="confirmPassword"
            rotulo="Confirmar palavra-passe"
            type="password"
            autoComplete="new-password"
            obrigatorio={modo === 'criar'}
            erros={form.formState.errors}
            registar={form.register}
          />
          {modo === 'editar' && (
            <CampoCaixa
              nome="activo"
              rotulo="Conta activa"
              controlo={form.control}
              className="sm:col-span-2"
            />
          )}
          {modo === 'criar' && (
            <Aviso className="sm:col-span-2">
              Para criar um cliente da loja, a própria pessoa pode registar-se em /conta/criar
              (perfil CLIENTE).
            </Aviso>
          )}
        </div>
      )}
    />
  )
}
