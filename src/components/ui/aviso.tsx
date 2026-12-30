import { CircleAlert, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

const estilos = {
  info: ['border-salvia bg-nevoa text-floresta', Info],
  alerta: ['border-amarelo/60 bg-amarelo/10 text-floresta', TriangleAlert],
  erro: ['border-destructive/30 bg-destructive/5 text-destructive', CircleAlert],
} as const

export function Aviso({
  tipo = 'info',
  titulo,
  children,
  accao,
  className,
}: {
  tipo?: keyof typeof estilos
  titulo?: ReactNode
  children?: ReactNode
  accao?: ReactNode
  className?: string
}) {
  const [cls, Icone] = estilos[tipo]
  return (
    <div
      role={tipo === 'erro' ? 'alert' : 'note'}
      className={cn('flex gap-3 rounded-xl border p-4 text-sm', cls, className)}
    >
      <Icone className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className={cn(titulo && 'mt-1', 'text-foreground/80')}>{children}</div>}
        {accao && <div className="mt-3">{accao}</div>}
      </div>
    </div>
  )
}
