import { RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { eErro, mensagemDeErro } from '@/api/fazenda/cliente'
import { Button } from '@/components/ui/button'
import { Aviso } from '@/components/ui/aviso'

/** Mostra o erro de uma consulta, com explicação para 403 e botão para tentar de novo. */
export function ErroConsulta({
  erro,
  aoTentar,
  titulo,
}: {
  erro: unknown
  aoTentar?: () => void
  titulo?: ReactNode
}) {
  // A API também usa 403 para «Encomenda não encontrada»: nesse caso mostra-se a mensagem dela.
  const semPermissao = eErro(erro, 403) && !/não encontrad/i.test(mensagemDeErro(erro))
  return (
    <Aviso
      tipo={semPermissao ? 'alerta' : 'erro'}
      titulo={titulo ?? (semPermissao ? 'Sem permissão' : 'Não foi possível carregar')}
      accao={
        aoTentar && !semPermissao ? (
          <Button size="sm" variant="outline" onClick={aoTentar}>
            <RefreshCw /> Tentar de novo
          </Button>
        ) : undefined
      }
    >
      {semPermissao
        ? 'A sua conta não tem permissão para ver esta área. As operações de gestão exigem o perfil ADMINISTRADOR.'
        : mensagemDeErro(erro)}
    </Aviso>
  )
}
