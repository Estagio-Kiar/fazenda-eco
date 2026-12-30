import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { urlEntrarGoogle } from '../api'

function LogoGoogle() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24Z"
      />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1Z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"
      />
    </svg>
  )
}

/**
 * Entrada com Google pelo redireccionamento da API (/auth/oidc/google/login).
 * É uma navegação normal: a API trata do Google, cria a sessão e volta para `voltarPara`.
 */
export function BotaoGoogle({
  voltarPara = '/conta',
  className,
}: {
  voltarPara?: string
  className?: string
}) {
  return (
    <a
      href={urlEntrarGoogle(voltarPara)}
      className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full gap-2', className)}
    >
      <LogoGoogle /> Continuar com Google
    </a>
  )
}

export function Separador({ texto = 'ou' }: { texto?: string }) {
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground" role="separator">
      <span className="h-px flex-1 bg-border" />
      {texto}
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}
