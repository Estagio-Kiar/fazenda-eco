import { apiMock } from './api-mock'
import { useBaseLocal } from './base-local'

beforeEach(() => useBaseLocal.getState().repor())

describe('base local da montra', () => {
  it('o que o painel grava aparece na loja', async () => {
    const p = useBaseLocal.getState().produtos[0]
    useBaseLocal.getState().guardar('produtos', { ...p, preco: 999 })
    expect((await apiMock.obterProduto(p.slug))?.preco).toBe(999)
  })

  it('cupões novos ficam válidos e apagados deixam de existir', async () => {
    useBaseLocal
      .getState()
      .guardar('cupoes', { codigo: 'NATAL', descricao: 'Natal', tipo: 'valor', valor: 500 })
    await expect(apiMock.validarCupao('natal', 1000)).resolves.toMatchObject({ codigo: 'NATAL' })
    useBaseLocal.getState().remover('cupoes', 'NATAL')
    await expect(apiMock.validarCupao('NATAL', 1000)).rejects.toThrow()
  })
})
