import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ErroHttp } from '@/api/fazenda/cliente'
import { urlEntrarGoogle } from './api'
import { FormularioEntrar } from './componentes/formulario-entrar'
import { FormularioRegisto } from './componentes/formulario-registo'
import { GestaoB2B } from './componentes/gestao-b2b'
import { FormularioPedidoB2B } from './componentes/pedido-b2b'
import PaginaConta from './paginas/pagina-conta'
import { alteracoes, segundosDeEspera } from './regras'
import { eAdministrador, perfilDe } from './sessao'
import { SEM_SESSAO, UTILIZADOR, renderizar, simularApi } from './testes/utilitarios'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const preencher = async (rotulo: RegExp | string, valor: string) => {
  const campo = screen.getByLabelText(rotulo)
  await userEvent.clear(campo)
  await userEvent.type(campo, valor)
}

describe('Missão 02 — registo com confirmação por e-mail', () => {
  const dados = async () => {
    await preencher(/^Nome/, 'Maria Silva')
    await preencher(/^E-mail/, 'maria@exemplo.ao')
    await preencher(/^Palavra-passe/, 'uma-senha-longa-1')
    await preencher(/^Confirmar palavra-passe/, 'uma-senha-longa-1')
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
  }

  it('valida os campos antes de enviar', async () => {
    const api = simularApi([])
    renderizar(<FormularioRegisto aoConcluir={() => {}} />)
    await preencher(/^Palavra-passe/, 'curta')
    await preencher(/^Confirmar palavra-passe/, 'outra')
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText(/pelo menos 12 caracteres/)).toBeInTheDocument()
    expect(screen.getByText('Indique um e-mail válido.')).toBeInTheDocument()
    expect(api.chamadas).toHaveLength(0)
  })

  it('só cria a conta depois de o código ser confirmado, e entra sem pedir credenciais', async () => {
    let sessao = false
    const aoConcluir = vi.fn()
    const api = simularApi([
      {
        metodo: 'POST',
        caminho: '/auth/sign-up',
        corpo: { verificationRequired: true, expiresInSeconds: 300, resendAfterSeconds: 60 },
      },
      {
        metodo: 'POST',
        caminho: '/auth/sign-up/verify',
        estado: 400,
        corpo: { message: 'Código inválido ou expirado', statusCode: 400 },
      },
      { metodo: 'GET', caminho: '/auth/me', corpo: () => (sessao ? UTILIZADOR : null) },
    ])
    renderizar(<FormularioRegisto aoConcluir={aoConcluir} />)
    await dados()

    expect(await screen.findByText(/A\s+conta só é criada depois de confirmar/)).toBeInTheDocument()
    expect(screen.getByText(/O código expira em [45]:\d\d/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Reenviar código em [01]:\d\d/ })).toBeDisabled()
    expect(api.chamadas[0].corpo).toEqual({
      nome: 'Maria Silva',
      email: 'maria@exemplo.ao',
      password: 'uma-senha-longa-1',
      confirmPassword: 'uma-senha-longa-1',
    })

    await preencher(/^Código de confirmação/, '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar e criar conta' }))
    expect(await screen.findByText(/Código inválido ou expirado\. Confirme/)).toBeInTheDocument()
    expect(aoConcluir).not.toHaveBeenCalled()

    api.fetch.mockRestore()
    sessao = true
    const api2 = simularApi([
      { metodo: 'POST', caminho: '/auth/sign-up/verify', corpo: { user: { id: UTILIZADOR.id } } },
      { metodo: 'GET', caminho: '/auth/me', corpo: UTILIZADOR },
    ])
    await preencher(/^Código de confirmação/, '654321')
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar e criar conta' }))
    await waitFor(() => expect(aoConcluir).toHaveBeenCalled())
    expect(api2.chamadas[0].corpo).toEqual({ email: 'maria@exemplo.ao', code: '654321' })
  })

  it('mostra e-mail já registado sem avançar para o código', async () => {
    simularApi([
      {
        metodo: 'POST',
        caminho: '/auth/sign-up',
        estado: 409,
        corpo: { message: 'Email já registado', statusCode: 409 },
      },
    ])
    renderizar(<FormularioRegisto aoConcluir={() => {}} />)
    await dados()
    expect(await screen.findByText('Email já registado')).toBeInTheDocument()
    expect(screen.queryByLabelText(/Código de confirmação/)).not.toBeInTheDocument()
  })

  it('respeita a espera de reenvio comunicada pela API', () => {
    const e = new ErroHttp(400, { message: 'Aguarde 42 segundos antes de pedir outro código.' })
    expect(segundosDeEspera(e)).toBe(42)
    expect(segundosDeEspera(new ErroHttp(400, { message: 'Outro erro' }))).toBeNull()
  })

  it('explica a falha de rede', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    renderizar(<FormularioRegisto aoConcluir={() => {}} />)
    await dados()
    expect(await screen.findByText(/Sem ligação ao servidor/)).toBeInTheDocument()
  })
})

describe('Missão 03 — sessão e início de sessão', () => {
  const entrar = async (password = 'a-minha-senha') => {
    await preencher(/^E-mail/, 'maria@exemplo.ao')
    await preencher(/^Palavra-passe/, password)
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  }

  it('credenciais erradas: mensagem genérica e sem pedir código 2FA', async () => {
    simularApi([
      {
        metodo: 'POST',
        caminho: '/auth/sign-in',
        estado: 401,
        corpo: { message: 'Email ou password inválidos', statusCode: 401 },
      },
    ])
    renderizar(<FormularioEntrar aoEntrar={() => {}} />)
    await entrar()
    expect(
      await screen.findByText(/E-mail, palavra-passe ou código incorrectos/),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText(/Código de verificação/)).not.toBeInTheDocument()
  })

  it('pede o código só quando a API responde TWO_FACTOR_REQUIRED', async () => {
    const aoEntrar = vi.fn()
    let tentativa = 0
    const api = simularApi([
      {
        metodo: 'POST',
        caminho: '/auth/sign-in',
        estado: 401,
        corpo: () =>
          tentativa++ === 0
            ? { code: 'TWO_FACTOR_REQUIRED', message: 'É necessário um código' }
            : { message: 'x' },
      },
    ])
    renderizar(<FormularioEntrar aoEntrar={aoEntrar} />)
    await entrar()
    expect(await screen.findByLabelText(/Código de verificação/)).toBeInTheDocument()

    api.fetch.mockRestore()
    const api2 = simularApi([
      { metodo: 'POST', caminho: '/auth/sign-in', corpo: { user: { id: UTILIZADOR.id } } },
      { metodo: 'GET', caminho: '/auth/me', corpo: UTILIZADOR },
    ])
    await preencher(/Código de verificação/, '123456')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    await waitFor(() => expect(aoEntrar).toHaveBeenCalled())
    expect(api2.chamadas[0].corpo).toMatchObject({ twoFactorCode: '123456' })
    expect(api2.chamadas.some((c) => c.url === '/api/auth/me')).toBe(true)
  })

  it('recupera a sessão pela API ao abrir /conta e termina-a no back-end', async () => {
    const api = simularApi([
      { metodo: 'GET', caminho: '/auth/me', corpo: UTILIZADOR },
      { metodo: 'GET', caminho: '/identity/users/me', corpo: UTILIZADOR },
      { metodo: 'GET', caminho: '/orders', corpo: [] },
      { metodo: 'POST', caminho: '/auth/sign-out', corpo: { signedOut: true } },
    ])
    renderizar(<PaginaConta />, '/conta')
    expect(await screen.findByText('Olá, Maria Silva')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Painel de gestão/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Sair/ }))
    expect(await screen.findByRole('tab', { name: 'Entrar' })).toBeInTheDocument()
    expect(api.chamadas.some((c) => c.metodo === 'POST' && c.url === '/api/auth/sign-out')).toBe(
      true,
    )
  })

  it('sem sessão mostra entrar, criar conta e Google; a loja não precisa de sessão', async () => {
    simularApi([SEM_SESSAO])
    renderizar(<PaginaConta />, '/conta')
    expect(await screen.findByRole('tab', { name: 'Criar conta' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Continuar com Google/ })).toHaveAttribute(
      'href',
      '/api/auth/oidc/google/login?redirectTo=%2Fconta',
    )
  })

  it('o Google usa o redireccionamento da API e só caminhos relativos', () => {
    expect(urlEntrarGoogle('/conta')).toBe('/api/auth/oidc/google/login?redirectTo=%2Fconta')
    expect(urlEntrarGoogle('https://outro.site')).toContain('redirectTo=%2Fconta')
    expect(urlEntrarGoogle('//outro.site')).toContain('redirectTo=%2Fconta')
  })

  it('reconhece o perfil sem conceder autorização', () => {
    expect(perfilDe(UTILIZADOR)).toBe('CLIENTE')
    expect(eAdministrador({ roles: ['ADMINISTRADOR'] })).toBe(true)
    expect(eAdministrador(UTILIZADOR)).toBe(false)
    expect(eAdministrador({ email: 'x@y.ao' })).toBeUndefined()
  })
})

describe('Missão 04 — pedidos B2B', () => {
  const PEDIDO = {
    id: 'p1',
    clienteId: null,
    nomeEmpresa: 'Restaurante Sabor',
    nif: '5000000000',
    estado: 'PENDENTE',
    motivoDecisao: null,
    decididoEm: null,
    criadoEm: '2026-12-29T10:00:00.000Z',
  }

  it('confirma o pedido só depois do sucesso da API', async () => {
    simularApi([{ metodo: 'POST', caminho: '/identity/b2b-registration', corpo: PEDIDO }])
    renderizar(<FormularioPedidoB2B comSessao={false} />)
    expect(screen.getByText(/não fica ligado a nenhuma conta/)).toBeInTheDocument()
    await preencher(/^Nome da empresa/, 'Restaurante Sabor')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }))
    expect(await screen.findByText('Pedido enviado')).toBeInTheDocument()
  })

  it('mostra erros de validação da API junto dos campos', async () => {
    simularApi([
      {
        metodo: 'POST',
        caminho: '/identity/b2b-registration',
        estado: 400,
        corpo: { message: ['nif: Too small'], statusCode: 400 },
      },
    ])
    renderizar(<FormularioPedidoB2B comSessao />)
    await preencher(/^Nome da empresa/, 'Restaurante Sabor')
    await preencher(/^NIF/, '12345')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }))
    expect(await screen.findByText('Too small')).toBeInTheDocument()
    expect(screen.queryByText('Pedido enviado')).not.toBeInTheDocument()
  })

  it('lista paginada e acesso negado tratado como falta de permissão', async () => {
    const api = simularApi([
      {
        metodo: 'GET',
        caminho: '/identity/b2b-registration',
        estado: 403,
        corpo: { message: 'É necessário o perfil administrador para gerir utilizadores' },
      },
    ])
    renderizar(<GestaoB2B />)
    expect(
      await screen.findByText('Sem permissão para gerir pedidos de empresas'),
    ).toBeInTheDocument()
    expect(api.chamadas[0].url).toBe('/api/identity/b2b-registration?page=1&limit=20')
  })

  it('exige motivo ao rejeitar e mostra «já decidido» sem simular sucesso', async () => {
    const api = simularApi([
      {
        metodo: 'GET',
        caminho: '/identity/b2b-registration',
        corpo: { items: [PEDIDO], meta: { page: 1, limit: 20, total: 21 } },
      },
      { metodo: 'GET', caminho: '/identity/b2b-registration/p1', corpo: PEDIDO },
      {
        metodo: 'PATCH',
        caminho: '/identity/b2b-registration/p1/decision',
        estado: 400,
        corpo: { message: 'O pedido B2B já foi decidido', statusCode: 400 },
      },
    ])
    renderizar(<GestaoB2B />)
    expect(await screen.findByText('página 1 de 2', { exact: false })).toBeInTheDocument()
    await userEvent.click(screen.getByText('Restaurante Sabor'))
    const escolha = await screen.findByLabelText('Decisão')
    fireEvent.change(escolha, { target: { value: 'REJEITADO' } })
    await userEvent.click(screen.getByRole('button', { name: 'Registar decisão' }))
    expect(await screen.findByText('Indique o motivo da rejeição.')).toBeInTheDocument()
    expect(api.chamadas.some((c) => c.metodo === 'PATCH')).toBe(false)

    await preencher(/^Motivo/, 'NIF inválido')
    await userEvent.click(screen.getByRole('button', { name: 'Registar decisão' }))
    expect(await screen.findByText('O pedido B2B já foi decidido')).toBeInTheDocument()
    const patch = api.chamadas.find((c) => c.metodo === 'PATCH')
    expect(patch?.corpo).toEqual({ estado: 'REJEITADO', motivoDecisao: 'NIF inválido' })
  })
})

describe('Missão 05 — perfil próprio', () => {
  it('envia só os campos alterados', () => {
    const o = { nome: 'Maria Silva', email: 'maria@exemplo.ao' }
    expect(alteracoes(o, { nome: 'Maria Silva', email: 'MARIA@exemplo.ao' })).toEqual({})
    expect(alteracoes(o, { nome: 'Maria S.', email: 'maria@exemplo.ao', password: '' })).toEqual({
      nome: 'Maria S.',
    })
    expect(alteracoes(o, { ...o, password: 'nova-senha-longa' })).toEqual({
      password: 'nova-senha-longa',
    })
  })

  it('a sessão expirada noutro pedido devolve o ecrã de entrada', async () => {
    simularApi([
      { metodo: 'GET', caminho: '/auth/me', corpo: UTILIZADOR },
      {
        metodo: 'GET',
        caminho: '/identity/users/me',
        estado: 401,
        corpo: { message: 'Unauthorized', statusCode: 401 },
      },
      { metodo: 'GET', caminho: '/orders', corpo: [] },
    ])
    renderizar(<PaginaConta />, '/conta')
    expect(await screen.findByRole('tab', { name: 'Entrar' })).toBeInTheDocument()
    await act(async () => {})
  })
})
