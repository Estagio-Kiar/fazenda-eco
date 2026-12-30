import { GestaoB2B } from '@/features/identity/componentes/gestao-b2b'
import { CabecalhoPagina } from '../componentes/cabecalho-pagina'

/** Pedidos B2B: a gestão vive na feature Identity (Sprint 03, Missão 04); aqui só é montada. */
export default function PaginaB2B() {
  return (
    <>
      <CabecalhoPagina
        titulo="Pedidos B2B"
        descricao="Pedidos de empresas para comprar com condições B2B. Aprove, rejeite (com motivo) ou cancele."
      />
      <GestaoB2B />
    </>
  )
}
