import { Badge } from '@/components/ui/badge'
import { rotuloEnum } from '@/api/fazenda/normalizar'

const VERDES = [
  'ACTIVO',
  'ATIVO',
  'APROVADO',
  'CONFIRMADA',
  'CONFIRMADO',
  'PAGO',
  'UP',
  'OK',
  'DATABASE UP',
  'ENTREGUE',
  'CONCLUIDA',
  'CONCLUIDO',
]
const VERMELHOS = [
  'INACTIVO',
  'INATIVO',
  'REJEITADO',
  'CANCELADA',
  'CANCELADO',
  'FALHADO',
  'FALHOU',
  'DOWN',
  'ERRO',
]
const AMARELOS = [
  'PENDENTE',
  'PENDENTE_APROVACAO',
  'AGUARDANDO_PAGAMENTO',
  'EM_PREPARACAO',
  'EM_CURSO',
]

export function EmblemaEstado({ valor }: { valor?: string | boolean | null }) {
  if (valor == null || valor === '') return <span className="text-muted-foreground">—</span>
  if (typeof valor === 'boolean')
    return <Badge variant={valor ? 'default' : 'alerta'}>{valor ? 'Activo' : 'Inactivo'}</Badge>
  const v = valor.toUpperCase()
  const variante = VERDES.includes(v)
    ? 'default'
    : VERMELHOS.includes(v)
      ? 'alerta'
      : AMARELOS.includes(v)
        ? 'promocao'
        : 'neutro'
  return <Badge variant={variante}>{rotuloEnum(valor)}</Badge>
}
