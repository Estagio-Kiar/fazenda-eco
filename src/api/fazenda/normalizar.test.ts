import { campo, estaActivo, paraLista } from './normalizar'
import { eAdministrador, utilizadorDe } from './sessao'

describe('normalização das respostas', () => {
  it('aceita listas em array ou paginadas { items, meta }', () => {
    expect(paraLista([1, 2]).total).toBe(2)
    expect(paraLista({ items: [{ id: 'a' }], meta: { page: 2, limit: 20, total: 41 } })).toEqual({
      itens: [{ id: 'a' }],
      total: 41,
      pagina: 2,
      limite: 20,
    })
  })

  it('lê campos por vários caminhos possíveis', () => {
    expect(campo({ perfil: { nome: 'ADMINISTRADOR' } }, 'perfilNome', 'perfil.nome')).toBe(
      'ADMINISTRADOR',
    )
    expect(estaActivo({ estado: 'INACTIVO' })).toBe(false)
    expect(estaActivo({ activo: true })).toBe(true)
  })

  it('reconhece o administrador em /auth/me', () => {
    expect(eAdministrador(utilizadorDe({ user: { perfil: { nome: 'ADMINISTRADOR' } } }))).toBe(true)
    expect(eAdministrador({ perfil: 'CLIENTE' })).toBe(false)
    expect(eAdministrador({ email: 'x@y.ao' })).toBeUndefined()
  })
})
