import { z } from 'zod'

/** Validação local com os mesmos limites dos esquemas zod da API (auth.schemas.ts e afins). */

const vazioParaUndefined = (v: unknown) => (v === '' || v === null ? undefined : v)
const opcional = <T extends z.ZodType>(s: T) => z.preprocess(vazioParaUndefined, s.optional())

export const email = z.email('Indique um e-mail válido.').max(254)
export const nome = z
  .string()
  .trim()
  .min(2, 'Indique o nome (mínimo 2 caracteres).')
  .max(150, 'Máximo de 150 caracteres.')
export const palavraPasse = z
  .string()
  .min(12, 'A palavra-passe precisa de pelo menos 12 caracteres.')
  .max(128, 'Máximo de 128 caracteres.')

export const esquemaRegisto = z
  .object({ nome, email, password: palavraPasse, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'As palavras-passe não coincidem.',
    path: ['confirmPassword'],
  })

export const esquemaCodigoEmail = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'O código tem 6 algarismos.'),
})

/** Código da app autenticadora (6 algarismos) ou código de recuperação (32 hexadecimais). */
export const codigoDoisPassos = z
  .string()
  .trim()
  .regex(/^(?:\d{6}|[A-Fa-f0-9]{32})$/, 'Use os 6 algarismos da app ou um código de recuperação.')

export const esquemaEntrada = z.object({
  email,
  password: z.string().min(1, 'Introduza a palavra-passe.').max(128),
  twoFactorCode: opcional(codigoDoisPassos),
})

export const esquemaPerfilProprio = z
  .object({
    nome,
    email,
    password: opcional(palavraPasse),
    confirmPassword: z.string().optional(),
  })
  .refine((d) => !d.password || d.password === d.confirmPassword, {
    message: 'As palavras-passe não coincidem.',
    path: ['confirmPassword'],
  })

export const esquemaPedidoB2B = z.object({
  nomeEmpresa: z
    .string()
    .trim()
    .min(2, 'Indique o nome da empresa (mínimo 2 caracteres).')
    .max(150, 'Máximo de 150 caracteres.'),
  nif: opcional(
    z.string().trim().min(3, 'NIF demasiado curto.').max(30, 'Máximo de 30 caracteres.'),
  ),
})

export const esquemaDecisaoB2B = z
  .object({
    estado: z.enum(['APROVADO', 'REJEITADO', 'CANCELADO'], { message: 'Escolha a decisão.' }),
    motivoDecisao: opcional(
      z.string().trim().min(2, 'Mínimo de 2 caracteres.').max(500, 'Máximo de 500 caracteres.'),
    ),
  })
  .refine((d) => d.estado !== 'REJEITADO' || !!d.motivoDecisao, {
    message: 'Indique o motivo da rejeição.',
    path: ['motivoDecisao'],
  })
