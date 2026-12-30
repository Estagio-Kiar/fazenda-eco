import type { ReactNode } from 'react'
import {
  Controller,
  type Control,
  type FieldErrors,
  type FieldValues,
  type Path,
  type UseFormRegister,
} from 'react-hook-form'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

type Base<T extends FieldValues> = {
  nome: Path<T>
  rotulo: ReactNode
  ajuda?: ReactNode
  erros: FieldErrors<T>
  className?: string
  obrigatorio?: boolean
}

function mensagem<T extends FieldValues>(erros: FieldErrors<T>, nome: Path<T>) {
  const e = nome
    .split('.')
    .reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], erros) as
    { message?: string } | undefined
  return e?.message
}

function Envolvente({
  id,
  rotulo,
  ajuda,
  erro,
  obrigatorio,
  className,
  children,
}: {
  id: string
  rotulo: ReactNode
  ajuda?: ReactNode
  erro?: string
  obrigatorio?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-medium text-floresta">
        {rotulo}
        {obrigatorio && <span className="text-destructive"> *</span>}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-erro`} className="text-xs text-destructive">
          {erro}
        </p>
      ) : (
        ajuda && <p className="text-xs text-muted-foreground">{ajuda}</p>
      )}
    </div>
  )
}

export function CampoTexto<T extends FieldValues>({
  nome,
  rotulo,
  ajuda,
  erros,
  registar,
  className,
  obrigatorio,
  ...props
}: Base<T> & { registar: UseFormRegister<T> } & Omit<React.ComponentProps<'input'>, 'name'>) {
  const erro = mensagem(erros, nome)
  const id = `campo-${nome}`
  return (
    <Envolvente
      id={id}
      rotulo={rotulo}
      ajuda={ajuda}
      erro={erro}
      obrigatorio={obrigatorio}
      className={className}
    >
      <Input
        id={id}
        aria-invalid={!!erro}
        aria-describedby={erro ? `${id}-erro` : undefined}
        {...props}
        {...registar(nome, props.type === 'number' ? { valueAsNumber: true } : undefined)}
      />
    </Envolvente>
  )
}

export function CampoArea<T extends FieldValues>({
  nome,
  rotulo,
  ajuda,
  erros,
  registar,
  className,
  obrigatorio,
  ...props
}: Base<T> & { registar: UseFormRegister<T> } & Omit<React.ComponentProps<'textarea'>, 'name'>) {
  const erro = mensagem(erros, nome)
  const id = `campo-${nome}`
  return (
    <Envolvente
      id={id}
      rotulo={rotulo}
      ajuda={ajuda}
      erro={erro}
      obrigatorio={obrigatorio}
      className={className}
    >
      <Textarea id={id} aria-invalid={!!erro} {...props} {...registar(nome)} />
    </Envolvente>
  )
}

export function CampoEscolha<T extends FieldValues>({
  nome,
  rotulo,
  ajuda,
  erros,
  registar,
  opcoes,
  vazio,
  className,
  obrigatorio,
}: Base<T> & {
  registar: UseFormRegister<T>
  opcoes: { valor: string; rotulo: string }[]
  vazio?: string
}) {
  const erro = mensagem(erros, nome)
  const id = `campo-${nome}`
  return (
    <Envolvente
      id={id}
      rotulo={rotulo}
      ajuda={ajuda}
      erro={erro}
      obrigatorio={obrigatorio}
      className={className}
    >
      <NativeSelect id={id} aria-invalid={!!erro} {...registar(nome)}>
        {vazio !== undefined && <option value="">{vazio}</option>}
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </NativeSelect>
    </Envolvente>
  )
}

export function CampoCaixa<T extends FieldValues>({
  nome,
  rotulo,
  ajuda,
  controlo,
  className,
}: {
  nome: Path<T>
  rotulo: ReactNode
  ajuda?: ReactNode
  controlo: Control<T>
  className?: string
}) {
  return (
    <Controller
      control={controlo}
      name={nome}
      render={({ field }) => (
        <label
          className={cn('flex cursor-pointer items-start gap-3 text-sm text-floresta', className)}
        >
          <Checkbox
            checked={!!field.value}
            onCheckedChange={(v) => field.onChange(!!v)}
            className="mt-0.5"
          />
          <span>
            <span className="font-medium">{rotulo}</span>
            {ajuda && <span className="block text-xs text-muted-foreground">{ajuda}</span>}
          </span>
        </label>
      )}
    />
  )
}
