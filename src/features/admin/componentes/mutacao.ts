import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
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

/** Copia os erros por campo da API (ex.: "email: …") para o formulário. */
export function aplicarErros<T extends FieldValues>(erro: unknown, setError: UseFormSetError<T>) {
  if (!(erro instanceof ErroHttp)) return
  for (const [campo, msg] of Object.entries(erro.campos))
    setError(campo as Path<T>, { message: msg })
}
