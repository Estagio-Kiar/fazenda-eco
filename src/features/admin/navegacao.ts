import {
  Boxes,
  Building2,
  ClipboardList,
  Contact,
  CreditCard,
  Handshake,
  LayoutDashboard,
  type LucideIcon,
  ShieldCheck,
  Store,
  UserCog,
  UserRound,
  Users,
  IdCard,
} from 'lucide-react'

export type ItemMenu = { para: string; rotulo: string; icone: LucideIcon; exacto?: boolean }

export const MENU_ADMIN: { grupo: string; itens: ItemMenu[] }[] = [
  {
    grupo: 'Geral',
    itens: [
      { para: '/admin', rotulo: 'Visão geral', icone: LayoutDashboard, exacto: true },
      { para: '/admin/encomendas', rotulo: 'Encomendas', icone: ClipboardList },
    ],
  },
  {
    grupo: 'Catálogo',
    itens: [
      { para: '/admin/catalogo', rotulo: 'Catálogo e stock (API)', icone: Boxes },
      { para: '/admin/loja', rotulo: 'Montra da loja', icone: Store },
    ],
  },
  {
    grupo: 'Clientes',
    itens: [
      { para: '/admin/clientes', rotulo: 'Clientes', icone: Users },
      { para: '/admin/b2b', rotulo: 'Pedidos B2B', icone: Building2 },
      { para: '/admin/associacoes', rotulo: 'Associações a empresas', icone: Handshake },
      { para: '/admin/contactos', rotulo: 'Contactos', icone: Contact },
      { para: '/admin/credito', rotulo: 'Crédito comercial', icone: CreditCard },
    ],
  },
  {
    grupo: 'Equipa e acessos',
    itens: [
      { para: '/admin/utilizadores', rotulo: 'Utilizadores', icone: UserCog },
      { para: '/admin/perfis', rotulo: 'Perfis e permissões', icone: ShieldCheck },
      { para: '/admin/funcionarios', rotulo: 'Funcionários', icone: IdCard },
    ],
  },
  { grupo: 'Conta', itens: [{ para: '/admin/conta', rotulo: 'A minha conta', icone: UserRound }] },
]
