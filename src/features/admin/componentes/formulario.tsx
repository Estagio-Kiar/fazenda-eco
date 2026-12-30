import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { ErrosApi } from '@/components/ui/erros-api'

export function DialogoFormulario({
  aberto,
  aoMudar,
  titulo,
  descricao,
  aoSubmeter,
  aEnviar,
  erro,
  rotuloSubmeter = 'Guardar',
  children,
  largo,
}: {
  aberto: boolean
  aoMudar: (v: boolean) => void
  titulo: ReactNode
  descricao?: ReactNode
  aoSubmeter: (e: React.FormEvent) => void
  aEnviar?: boolean
  erro?: unknown
  rotuloSubmeter?: string
  children: ReactNode
  largo?: boolean
}) {
  return (
    <Dialog open={aberto} onOpenChange={aoMudar}>
      <DialogContent
        title={titulo}
        description={descricao}
        className={largo ? 'max-w-2xl' : 'max-w-lg'}
      >
        <form onSubmit={aoSubmeter} noValidate className="space-y-4">
          {children}
          <ErrosApi erro={erro} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => aoMudar(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={aEnviar}>
              {aEnviar ? 'A guardar…' : rotuloSubmeter}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Pedido de confirmação para acções com consequências (desactivar, cancelar, rejeitar). */
export function DialogoConfirmar({
  aberto,
  aoMudar,
  titulo,
  children,
  rotulo = 'Confirmar',
  perigo,
  aoConfirmar,
  aEnviar,
}: {
  aberto: boolean
  aoMudar: (v: boolean) => void
  titulo: ReactNode
  children?: ReactNode
  rotulo?: string
  perigo?: boolean
  aoConfirmar: () => void
  aEnviar?: boolean
}) {
  return (
    <Dialog open={aberto} onOpenChange={aoMudar}>
      <DialogContent title={titulo}>
        <div className="space-y-4 text-sm text-muted-foreground">
          {children}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => aoMudar(false)}>
              Cancelar
            </Button>
            <Button
              variant={perigo ? 'destructive' : 'default'}
              onClick={aoConfirmar}
              disabled={aEnviar}
            >
              {aEnviar ? 'A enviar…' : rotulo}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
