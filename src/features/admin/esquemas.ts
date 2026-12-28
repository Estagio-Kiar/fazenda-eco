import { z } from 'zod'

/** Regras iguais às do Swagger da API, para avisar o utilizador antes de enviar. */

const vazioParaUndefined = (v: unknown) =>
  v === '' || v === null || (typeof v === 'number' && Number.isNaN(v)) ? undefined : v

export const opcional = <T extends z.ZodType>(s: T) =>
  z.preprocess(vazioParaUndefined, s.optional())

export const email = z.email('Introduza um e-mail válido.')
export const nome = (max = 150) =>
  z.string().trim().min(2, 'Mínimo de 2 caracteres.').max(max, `Máximo de ${max} caracteres.`)
export const palavraPasse = z
  .string()
  .min(12, 'A palavra-passe tem de ter pelo menos 12 caracteres.')
  .max(128, 'Máximo de 128 caracteres.')
export const uuid = z.uuid('Identificador inválido (UUID).')
export const codigo2fa = z.string().regex(/^\d{6}$/, 'O código tem 6 dígitos.')

/** Valida confirmação da palavra-passe num esquema com password / confirmPassword. */
export const confirmar = <T extends { password?: string; confirmPassword?: string }>(
  d: T,
  ctx: z.RefinementCtx,
) => {
  if ((d.password || d.confirmPassword) && d.password !== d.confirmPassword)
    ctx.addIssue({
      code: 'custom',
      path: ['confirmPassword'],
      message: 'As palavras-passe não coincidem.',
    })
}

/** Remove campos vazios antes de enviar um PATCH, para não apagar dados sem querer. */
export function semVazios<T extends Record<string, unknown>>(o: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined && v !== ''),
  ) as Partial<T>
}
