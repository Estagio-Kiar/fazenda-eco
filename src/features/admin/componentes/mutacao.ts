import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ErroHttp, mensagemDeErro } from '@/api/fazenda/cliente'

/** Mutação com notificação, actualização das listas e erros da API ligados aos campos do formulário. */
export function useMutacao<D, R = unknown>({
  fn,
  invalidar = [],
  sucesso,
  aoConcluir,
}: {
  fn: (dados: D) => Promise<R>
  invalidar?: QueryKey[]
  sucesso?: string
  aoConcluir?: (r: R) => void
}) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: async (r) => {
      await Promise.all(invalidar.map((k) => qc.invalidateQueries({ queryKey: k })))
      if (sucesso) toast.success(sucesso)
      aoConcluir?.(r)
    },
    onError: (e) => {
      if (!(e instanceof ErroHttp) || !Object.keys(e.campos).length) toast.error(mensagemDeErro(e))
    },
  })
}
