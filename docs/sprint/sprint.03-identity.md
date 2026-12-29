# SPRINT 03 — MÓDULO IDENTITY (FRONTEND)

## 1. Informações gerais

| Campo | Informação |
|---|---|
| Projecto | Fazenda Eco |
| Sprint | Sprint 03 |
| Responsável | Goven Leya (frontend) |
| Apoio de integração | Artur M. Paulo (API), quando necessário |
| Data de início | 29-12-2026 |
| Data de término | 31-12-2026 |
| Estado | Planeado |

## 2. Contexto e alinhamento arquitectural

O frontend já organiza as funcionalidades da loja em `src/features/`, mantém os componentes
transversais em `src/components/` e concentra a composição inicial em `src/main.tsx` e
`src/rotas.tsx`. Esta é uma boa base e segue a essência da organização por funcionalidades
proposta, sem exigir que toda a estrutura de pastas seja movida agora.

Neste momento, ainda não existe uma feature de identidade no frontend: `/conta/*` apresenta uma
página provisória, e o cliente HTTP e os tipos em `src/api/` estão orientados à loja. O
`sprint.02.md` descreve um painel administrativo demonstrativo; este Sprint não o apaga nem o
continua. O objectivo agora é entregar uma primeira experiência de Identity integrada com a API,
mantendo as restantes áreas como estão.

## 3. Objectivo do Sprint

Criar a primeira fatia utilizável do módulo Identity no frontend: registo com confirmação de
email, início e encerramento de sessão, entrada com Google, acesso ao perfil próprio e fluxo de
registo e gestão de pedidos de empresas B2B. Preparar a estrutura por feature para evoluir sem
misturar regras de identidade com catálogo, carrinho ou componentes visuais genéricos.

## 4. Âmbito

### Incluído

- Criar `src/features/identity/` com páginas, componentes, hooks, chamadas à API e tipos da
  funcionalidade, conforme a necessidade real.
- Fluxo de registo em duas etapas: pedir o código por email e só concluir a criação da conta
  depois de o código ser validado.
- Formulário de início de sessão e encerramento de sessão.
- Integração do início de sessão Google através do redireccionamento da API.
- Recuperar a sessão e a identidade actual através de `/auth/me`; apresentar e actualizar o
  perfil próprio através dos endpoints `/identity/users/me` disponíveis.
- Fluxo B2B do módulo Identity: submeter um pedido de registo de empresa e disponibilizar aos
  utilizadores autorizados a consulta, detalhe e decisão dos pedidos através de
  `/identity/b2b-registration`.
- Apresentar os estados pendente, aprovado, rejeitado ou cancelado e recolher motivo quando
  aplicável, respeitando as validações e permissões da API.
- Ligar as páginas de identidade às rotas existentes, substituindo a página provisória de
  `/conta` apenas para os fluxos entregues neste Sprint.
- Estados de carregamento, sucesso e erro, validação dos formulários e testes dos fluxos
  principais.
- Confirmar a comunicação com a API publicada: URL base e prefixo efectivos, CORS com
  credenciais, cookies de sessão e comportamento de protecção CSRF.

### Não incluído neste Sprint

- Alterações ao catálogo, produtos, cabazes, carrinho, favoritos ou checkout.
- Painel administrativo, dashboards, gestão de stock, encomendas ou pagamentos.
- Gestão CRUD geral de utilizadores, funcionários, clientes, empresas, perfis ou permissões.
  A excepção é a gestão dos pedidos de registo B2B, que pertence ao módulo Identity e está
  incluída neste Sprint; não depende da implementação de catálogo, encomendas ou pagamentos.
- Refactor geral da aplicação ou migração de todas as pastas para a estrutura de referência.
- Implementação ou alteração de endpoints no backend. Qualquer incompatibilidade de contrato
  deve ser comunicada e alinhada antes de se assumir comportamento no frontend.

## 5. Missões

### Missão 01 — Base da feature Identity e integração HTTP

- **Prioridade:** Alta
- **Estado:** Pendente
- **Descrição:** Preparar a fronteira da feature e ligar as suas chamadas ao cliente HTTP e à
  configuração já existentes, evitando duplicar tratamento de erros ou alterar os pedidos da
  loja sem necessidade.

**Critérios de aceitação:**

- [ ] A lógica e os tipos de Identity ficam em `src/features/identity/`; componentes neutros
  reutilizam `src/components/ui/`.
- [ ] A URL base vem da configuração pública da aplicação; nenhum segredo de servidor é
  colocado em variáveis `VITE_` ou no bundle.
- [ ] Os pedidos de sessão incluem credenciais de forma compatível com a API, e erros HTTP são
  apresentados sem mensagens de sucesso falsas.
- [ ] Os contratos usados no frontend correspondem aos endpoints reais, confirmados no Swagger
  ou directamente com o responsável da API.

### Missão 02 — Registo e confirmação de email

- **Prioridade:** Alta
- **Estado:** Pendente
- **Descrição:** Implementar o registo como fluxo em duas etapas, incluindo o formulário para
  introduzir o código recebido por email.

**Orientações técnicas:**

- `POST /auth/sign-up` recebe `email`, `nome`, `password` e `confirmPassword`.
- Mostrar a etapa do código apenas após a API confirmar que a verificação é necessária.
- `POST /auth/sign-up/verify` recebe `email` e `code`; não tratar o registo como concluído antes
  da resposta bem-sucedida.
- Usar os limites de expiração e reenvio comunicados pela API; não inventar um fluxo de reenvio
  se o endpoint não estiver disponível.

**Critérios de aceitação:**

- [ ] O formulário valida email, nome, password e confirmação antes do envio.
- [ ] A conta não é apresentada como criada antes da validação do código.
- [ ] Código inválido/expirado, espera para reenvio e falha de rede têm feedback claro e
  permitem uma nova tentativa apropriada.
- [ ] Depois de confirmar o código, a interface reflecte a sessão iniciada pela API sem pedir
  credenciais novamente.

### Missão 03 — Sessão, início de sessão e Google

- **Prioridade:** Alta
- **Estado:** Pendente
- **Descrição:** Ligar os formulários de acesso aos endpoints existentes e manter a interface
  sincronizada com a sessão gerida pelo backend.

**Orientações técnicas:**

- Usar `POST /auth/sign-in`, `GET /auth/me` e `POST /auth/sign-out`.
- O início de sessão pode receber `twoFactorCode` opcional. Até existir uma resposta de desafio
  2FA distinta no contrato, não inferir que uma falha genérica significa que o utilizador precisa
  de um código.
- Iniciar Google através de `/auth/oidc/google/login`, usando o redireccionamento definido pela
  API e uma rota de retorno aprovada.
- Os controlos de rota no frontend melhoram a navegação, mas não substituem a autorização da API.

**Critérios de aceitação:**

- [ ] Credenciais incorrectas e erros de rede são apresentados sem expor detalhes internos.
- [ ] Ao abrir ou actualizar uma rota autenticada, a sessão é recuperada pela API quando válida.
- [ ] Terminar sessão invalida a sessão no backend e actualiza a navegação do frontend.
- [ ] O início de sessão Google conclui o redireccionamento e regressa à aplicação com a sessão
  reconhecida.
- [ ] A loja pública permanece acessível sem sessão.

### Missão 04 — Registo e gestão de pedidos B2B

- **Prioridade:** Alta
- **Estado:** Pendente
- **Descrição:** Integrar o pedido público de registo de empresa e a gestão dos pedidos por
  utilizadores autorizados, usando exclusivamente os endpoints do módulo Identity.

**Orientações técnicas:**

- `POST /identity/b2b-registration` recebe `nomeEmpresa` e `nif` opcional. A API permite pedido
  sem sessão e também pedido por utilizador autenticado.
- `GET /identity/b2b-registration` aceita `page` e `limit`; `GET
  /identity/b2b-registration/:id` consulta o detalhe.
- `PATCH /identity/b2b-registration/:id/decision` recebe `estado` (`APROVADO`, `REJEITADO` ou
  `CANCELADO`) e `motivoDecisao` opcional. A API exige motivo válido para rejeição.
- A interface não deve presumir autorização administrativa: tratar respostas de acesso negado e
  deixar a autorização efectiva a cargo do backend.
- Esta missão cobre os pedidos B2B de Identity, não um painel administrativo geral nem a gestão
  operacional de empresas fora destes endpoints.

**Critérios de aceitação:**

- [ ] Um visitante ou utilizador autenticado consegue enviar um pedido com os dados válidos e
  recebe confirmação apenas depois do sucesso da API.
- [ ] Um utilizador autorizado consegue listar pedidos paginados, consultar um pedido e submeter
  uma decisão.
- [ ] O formulário de decisão exige motivo ao rejeitar e mostra correctamente o estado e a
  mensagem devolvidos pela API.
- [ ] Erros de validação, acesso negado, pedido já decidido e falha de rede são apresentados
  claramente, sem simular uma decisão bem-sucedida.
- [ ] Os fluxos são implementados dentro da feature Identity e testados sem depender de
  credenciais reais.

### Missão 05 — Perfil próprio, rotas e validação

- **Prioridade:** Média
- **Estado:** Pendente
- **Descrição:** Apresentar a identidade actual e ligar as páginas de conta entregues a rotas
  coerentes, mantendo o restante router simples.

**Critérios de aceitação:**

- [ ] O utilizador consegue consultar e, quando permitido pelo contrato, actualizar os seus
  próprios dados através de `/identity/users/me`.
- [ ] As rotas de conta tratam sessão ausente ou expirada de forma previsível e permitem voltar
  à loja.
- [ ] Existem testes para registo/verificação, sessão, erros de autenticação e redireccionamento
  Google e pedidos B2B; os testes não dependem de credenciais reais.
- [ ] `npm run verificar` passa, ou qualquer falha preexistente fica registada separadamente
  antes da entrega.

## 6. Dependências e observações

- A API expõe actualmente `POST /auth/sign-up`, `POST /auth/sign-up/verify`,
  `POST /auth/sign-in`, `GET /auth/me`, `POST /auth/sign-out` e os caminhos OIDC sob
  `/auth/oidc`. O módulo Identity também expõe `POST`, `GET`, `GET :id` e `PATCH :id/decision`
  sob `/identity/b2b-registration`. Confirmar o prefixo público efectivo e o redireccionamento
  Google no ambiente publicado; não assumir que `/api` faz parte do caminho.
- A sessão usa cookie gerido pelo backend. A integração deve ser validada no navegador com o
  domínio real, CORS e credenciais; não guardar passwords, códigos de verificação ou segredos
  OAuth no armazenamento local.
- A API também disponibiliza endpoints de 2FA. A sua experiência completa de configuração pode
  ser planeada numa continuação de Identity; neste Sprint, manter o campo de código de acesso
  compatível com o contrato sem criar um desafio que o backend não comunica.
- O backend é a autoridade para autenticação e permissões. Ocultar ou proteger uma página no
  frontend não concede nem substitui autorização.
- Manter a nomenclatura e os padrões existentes do projecto. A estrutura sugerida é uma
  orientação: não mover `src/main.tsx`, `src/rotas.tsx` nem as features da loja apenas para
  corresponder literalmente ao exemplo arquitectural.

## 7. Entregáveis

- [ ] Feature `src/features/identity/` integrada nas rotas existentes.
- [ ] Registo com confirmação por email e início de sessão funcional.
- [ ] Entrada Google e recuperação/encerramento da sessão integrados com a API.
- [ ] Consulta e actualização do perfil próprio, conforme permitido pelos endpoints.
- [ ] Submissão e gestão autorizada de pedidos B2B integradas com os endpoints de Identity.
- [ ] Testes e validação documentada no próprio fluxo de revisão do Sprint.
- [ ] Nenhuma funcionalidade fora do âmbito Identity alterada; os pedidos B2B incluídos não
  dependem de módulos operacionais externos.

## 8. Revisão do Sprint

Preencher no final do Sprint.

**Resultados alcançados:**
- [Descrever o que foi concluído.]

**Missões não concluídas:**
- [Identificar actividades pendentes e justificar.]

**Bloqueios ou alinhamentos necessários com a API:**
- [Registar contratos, configuração de sessão ou redireccionamentos a confirmar.]

**Observações para a continuação de Identity:**
- [Registar próximos passos sem os incluir retroactivamente neste Sprint.]

---

*Documento de acompanhamento. A estrutura actual do frontend é preservada; este Sprint aplica
gradualmente a organização por feature apenas ao âmbito Identity.*
