import { ErroHttp, EVENTO_SESSAO_EXPIRADA, pedido } from './cliente'

const resposta = (estado: number, corpo: unknown) =>
  new Response(corpo == null ? '' : JSON.stringify(corpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json' },
  })

afterEach(() => vi.restoreAllMocks())

describe('cliente da Fazenda Eco API', () => {
  it('envia o cookie de sessão e o corpo em JSON para /api', async () => {
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(200, { ok: true }))
    await pedido('POST', '/auth/sign-in', { corpo: { email: 'a@b.ao' } })
    const [url, init] = f.mock.calls[0]
    expect(url).toBe('/api/auth/sign-in')
    expect(init?.credentials).toBe('include')
    expect(init?.body).toBe('{"email":"a@b.ao"}')
  })

  it('liga as mensagens de validação da API aos campos', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      resposta(400, {
        message: ['email: Invalid input', 'password: Too small'],
        error: 'Bad Request',
        statusCode: 400,
      }),
    )
    const e = (await pedido('POST', '/auth/sign-in', { corpo: {} }).catch((x) => x)) as ErroHttp
    expect(e).toBeInstanceOf(ErroHttp)
    expect(e.estado).toBe(400)
    expect(e.campos).toEqual({ email: 'Invalid input', password: 'Too small' })
    expect(e.message).toBe('Verifique os dados introduzidos.')
  })

  it('avisa a aplicação quando a sessão expira (401), excepto se for silenciado', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      resposta(401, { message: 'Unauthorized', statusCode: 401, errorCode: 'missing_credentials' }),
    )
    const ouvinte = vi.fn()
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, ouvinte)
    await pedido('GET', '/identity/users').catch(() => {})
    await pedido('GET', '/auth/me', { silenciar401: true }).catch(() => {})
    expect(ouvinte).toHaveBeenCalledTimes(1)
    window.removeEventListener(EVENTO_SESSAO_EXPIRADA, ouvinte)
  })

  it('mostra a mensagem de 404 da API e trata falhas de rede', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      resposta(404, { message: 'Produto não encontrado ou inativo', statusCode: 404 }),
    )
    await expect(pedido('GET', '/catalogue/products/x')).rejects.toThrow(
      'Produto não encontrado ou inativo',
    )
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await expect(pedido('GET', '/health')).rejects.toMatchObject({ estado: 0 })
  })
})
