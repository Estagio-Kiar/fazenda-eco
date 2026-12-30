import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ErroHttp } from '@/api/fazenda/cliente'

/** Copia os erros por campo da API (ex.: "email: …") para o formulário. */
export function aplicarErros<T extends FieldValues>(erro: unknown, setError: UseFormSetError<T>) {
  if (!(erro instanceof ErroHttp)) return
  for (const [campo, msg] of Object.entries(erro.campos))
    setError(campo as Path<T>, { message: msg })
}
