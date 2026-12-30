import { ErroHttp, mensagemDeErro } from '@/api/fazenda/cliente'
import { Aviso } from '@/components/ui/aviso'

/** Lista de erros da API que não correspondem a nenhum campo visível. */
export function ErrosApi({ erro }: { erro: unknown }) {
  if (!erro) return null
  const detalhes = erro instanceof ErroHttp && erro.detalhes.length > 1 ? erro.detalhes : []
  return (
    <Aviso tipo="erro" titulo={mensagemDeErro(erro)}>
      {detalhes.length > 0 && (
        <ul className="list-disc pl-4">
          {detalhes.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </Aviso>
  )
}
