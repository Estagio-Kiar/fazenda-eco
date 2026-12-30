# Fazenda: loja online (front-end)

Loja online da Fazenda, com os produtos apresentados em 3D. Projecto da **KIAR Group**.

- Front-end (UI/UX e Arquitetura Técnica): Goven Leya
- Back-end (API): Artur M. Paulo

> Estado: **partes 1 a 6 concluídas**, **painel /admin** ligado à Fazenda Eco API e **conta do cliente** (`/conta`).
> A montra da loja continua com dados locais até o catálogo da API ter produtos e endpoints de escrita.

## Começar

Precisa do Node.js 20.19 ou mais recente.

```bash
npm install
npm run dev          # http://localhost:5173
```

| Comando                     | O que faz                                                        |
| --------------------------- | ---------------------------------------------------------------- |
| `npm run dev`               | Servidor de desenvolvimento                                      |
| `npm run build`             | Verifica os tipos e gera a versão de produção em `dist/`         |
| `npm run preview`           | Serve a versão de produção localmente                            |
| `npm run verificar`         | Tipos + ESLint + Prettier + testes (correr antes de cada commit) |
| `npm test`                  | Testes (Vitest)                                                  |
| `npm run format`            | Formata o código com o Prettier                                  |
| `npm run gerar:modelos`     | Gera os modelos 3D de teste em `public/modelos/`                 |
| `npm run gerar:ilustracoes` | Gera as ilustrações provisórias em `public/produtos/`            |

### Ligar à API

Por omissão, `npm run dev` já liga o painel à API publicada (`/api` → `https://fazenda-eco-server.onrender.com`).
Para usar uma API local, copie `.env.example` para `.env.local` e mude `API_PROXY_TARGET` (ex.: `http://localhost:8080`).
A montra da loja continua com os dados locais enquanto `VITE_USE_MOCK` não for `false`.

## Páginas

| Rota             | Página                                                                                                                                                 | Parte |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| `/`              | Início: Hero com 3D, destaques, cabazes, categorias, como funciona, sobre                                                                              | 5     |
| `/loja`          | Catálogo com filtros (categoria, preço, época, promoções), pesquisa, ordenação e paginação. Os filtros ficam no endereço (`?categoria=frutas&min=500`) | 5     |
| `/produto/:slug` | Visualizador 3D + fotos, preço por kg/unidade, stock, quantidade, relacionados                                                                         | 6     |
| `/cabazes`       | Cabazes da semana                                                                                                                                      | 5     |
| `/carrinho`      | Quantidades, subtotal, zona e custo de entrega, cupões                                                                                                 | 6     |
| `/favoritos`     | Produtos guardados                                                                                                                                     | 6     |
| `/guia`          | Guia de componentes (design system)                                                                                                                    | 2     |
| `/conta`         | Conta (Identity): entrar, criar conta com código por e-mail, Google, perfil próprio, pedido B2B, encomendas                                            | 7     |
| `/conta/empresa` | Pedido público de registo de empresa (B2B), com ou sem sessão                                                                                          | 7     |
| `/checkout`      | Reservada: precisa do catálogo da API com produtos e apresentações                                                                                     | 7     |
| `/admin`         | Painel de gestão ligado à Fazenda Eco API (ver secção abaixo)                                                                                          | 8     |

Cupões de teste (mock): `FAZENDA10` (10%), `BEMVINDO` (1 000 Kz a partir de 8 000 Kz), `ENTREGAGRATIS`.

## Estrutura

```
src/
  api/                 contrato da API, tipos, cliente HTTP, mock e consultas (TanStack Query)
    contrato.ts        interface ApiLoja: o que o front precisa da API
    tipos.ts           Produto, Cabaz, Categoria, Cupao, ZonaEntrega…
    api-http.ts        implementação com fetch (endpoints propostos)
    mock/              dados fictícios + implementação mock
    consultas.ts       chaves e funções de cada pedido
  components/
    ui/                componentes base (botão, selo, sheet, diálogo, carrossel, slider…)
    layout/            cabeçalho, rodapé, layout raiz
  features/            organização por funcionalidade
    inicio/  catalogo/  produto/  produto-3d/  carrinho/  favoritos/  cabazes/  guia/  em-breve/
    identity/          sessão, registo, Google, perfil próprio e pedidos B2B (ver abaixo)
    conta/             secções da conta que não são Identity (encomendas, crédito)
    admin/             painel de gestão
  lib/                 utilitários (cn, formatação em kwanzas)
  rotas.tsx            rotas (React Router 7), cada página num ficheiro à parte
public/
  modelos/             .glb de teste + posters
  produtos/            ilustrações provisórias (SUBSTITUIR por fotos reais)
scripts/               geradores dos modelos e ilustrações de teste
```

## Identidade visual

A paleta do relatório (A.4) está em `src/index.css` como variáveis do tema Tailwind:
`bg-nevoa`, `bg-menta`, `border-salvia`, `text-folha`, `bg-campo` / `bg-primary`, `text-floresta`,
`text-cinza-verde` / `text-muted-foreground`, `bg-amarelo`, `text-vermelho` / `text-destructive`.

Regras: nunca usar verde folha, sálvia ou amarelo como cor de texto sobre branco. Os botões de compra
são verde campo com texto branco. O amarelo é só para promoções e selos, sempre com texto verde floresta.

## Produtos em 3D

- `features/produto-3d/visualizador-3d.tsx` mostra primeiro o **poster** e só descarrega o Three.js e o
  modelo quando o cliente toca em «Ver em 3D». No Hero o 3D carrega sozinho quando fica visível,
  **excepto** se o cliente tiver o modo de poupança de dados ou estiver numa rede 2G.
- `frameloop="demand"`: só desenha quando há movimento (poupa bateria).
- Sem WebGL, ou se o modelo falhar, a página mostra as fotos e um aviso.
- Controlos por teclado: setas para rodar, `+`/`-` para zoom, `0` para repor.
- «Ver em AR» abre o `<model-viewer>` da Google (Scene Viewer no Android, Quick Look no iPhone).
  Só é descarregado quando o cliente abre o diálogo.
- Na grelha do catálogo usamos só imagens; o 3D aparece apenas na página do produto e no Hero.

Os modelos em `public/modelos/` são **de teste**, gerados por código (`npm run gerar:modelos`). Para um
modelo real (Polycam / RealityScan + Blender):

```bash
npx gltf-transform optimize entrada.glb public/modelos/tomate.glb \
  --texture-compress webp --texture-size 1024
```

Meta: 1 a 3 MB por modelo. Evite a compressão Draco: o descodificador vem de um CDN externo.
A Meshopt funciona no visualizador, mas convém testar o «Ver em AR» no Android antes de a usar.

## Identity (Sprint 03)

A feature `src/features/identity/` concentra a autenticação e a identidade do utilizador:

| Ficheiro                   | Conteúdo                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------ |
| `api.ts`                   | Chamadas a `/auth/*`, `/identity/users/me` e `/identity/b2b-registration` (cliente HTTP central) |
| `tipos.ts`                 | Contratos conferidos com o back-end (`*.response.ts`, `*.schemas.ts`)                            |
| `sessao.ts`                | Sessão lida de `GET /auth/me`, terminar sessão, reacção a sessão expirada                        |
| `esquemas.ts`, `regras.ts` | Validação com os limites da API; regras puras testáveis                                          |
| `componentes/`             | Entrar, registo em duas etapas, botão Google, perfil próprio, pedido e gestão B2B                |
| `paginas/`                 | `/conta` e `/conta/empresa`                                                                      |

- **Registo:** `POST /auth/sign-up` envia um código de 6 algarismos por e-mail (válido 5 minutos, novo envio após
  60 segundos, até 5 tentativas). A conta só é criada em `POST /auth/sign-up/verify`, que também inicia a sessão.
  Pedir outro código repete `POST /auth/sign-up` com os mesmos dados, guardados apenas em memória.
- **Entrar:** o campo do código em dois passos só aparece quando a API responde `401` com
  `code: "TWO_FACTOR_REQUIRED"`; aceita os 6 algarismos da app ou um código de recuperação.
- **Google:** o botão navega para `/api/auth/oidc/google/login?redirectTo=/conta`; a API trata do Google, cria a
  sessão e volta para `/conta`. Para o cookie ficar no domínio da loja, o regresso do Google tem de passar pelo
  mesmo `/api` (ver «Para acertar com o back-end»).
- **B2B:** o pedido é público (`/conta/empresa`); com sessão fica ligado à ficha de cliente. A gestão (lista paginada,
  detalhe e decisão) está em `/admin/b2b`, e a API recusa com 403 quem não for administrador.
- Nenhuma palavra-passe, código ou token é guardado no navegador: a sessão é só o cookie `sid` da API.

## Painel de gestão (/admin) e Fazenda Eco API

O painel em `/admin` gere o e-commerce através da [Fazenda Eco API](https://fazenda-eco-server.onrender.com/docs).
Entra-se em `/admin/entrar` com uma conta com perfil **ADMINISTRADOR** (o login aceita código 2FA).

| Secção                 | Endpoints da API                                                                                                                                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visão geral            | `/health/*`, contagens de encomendas, clientes, pedidos B2B, produtos e utilizadores                                                                                                                                 |
| Encomendas             | `GET /orders`, `GET /orders/{id}`, `PATCH /orders/{id}/state`, `/fulfillment/orders/{id}/preparation/start\|finish`, `/fulfillment/orders/{id}/delivery`, `GET /payments/{id}`, `PATCH /payments/{id}/confirm\|fail` |
| Catálogo e stock (API) | `GET /catalogue/products`, `/catalogue/products/{id}`, `/catalogue/categories`, `/stock/presentations/{id}/availability` (só leitura)                                                                                |
| Montra da loja         | Base local no navegador (ver abaixo)                                                                                                                                                                                 |
| Clientes               | `/identity/clients` (listar, criar, editar)                                                                                                                                                                          |
| Pedidos B2B            | `/identity/b2b-registration` (listar, registar, decidir com motivo)                                                                                                                                                  |
| Associações a empresas | `/identity/company-memberships`                                                                                                                                                                                      |
| Contactos              | `/identity/contacts`                                                                                                                                                                                                 |
| Crédito comercial      | `GET /credit/eligibility?amount=`                                                                                                                                                                                    |
| Utilizadores           | `/identity/users` (listar, criar, editar, desactivar)                                                                                                                                                                |
| Perfis e permissões    | `/identity/access-control/profiles`, `/identity/access-control/permissions`                                                                                                                                          |
| Funcionários           | `/identity/employees`                                                                                                                                                                                                |
| A minha conta          | `/identity/users/me`, `/identity/two-factor-auth/*` (2FA com código QR)                                                                                                                                              |

A conta do cliente na loja (`/conta`) usa `/auth/sign-up`, `/auth/sign-in`, `/auth/me`, `/identity/users/me` e `GET /orders`.

**Como o front-end fala com a API (Sprint 05, Missão 03)**

- Cliente HTTP único em `src/api/fazenda/cliente.ts`, com a base URL em `VITE_API_URL` (por omissão `/api`).
- `/api` é encaminhado para a API: em desenvolvimento pelo Vite (`server.proxy`, alvo em `API_PROXY_TARGET`) e no
  Render pela regra de rewrite do `render.yaml`. O cookie de sessão `sid` fica assim no domínio da loja, sem depender de
  CORS nem de cookies de terceiros (loja e API estão em subdomínios diferentes de `onrender.com`).
- O proxy é obrigatório: a API activa `enableCsrfProtection()` do NestJS, que recusa `POST`/`PATCH`/`DELETE` vindos de
  outro site (`Sec-Fetch-Site: cross-site`). Através de `/api` o navegador envia `same-origin` e o pedido passa.
- Sessão validada por `GET /auth/me`. 401 leva ao login, 403 mostra «Sem permissão», 400/409 aparecem junto dos campos.
- O Swagger ainda não publica os esquemas das respostas (`components.schemas` vazio), por isso
  `src/api/fazenda/normalizar.ts` lê as respostas de forma tolerante (listas em array ou `{ items, meta }`, nomes de campos
  alternativos). Quando os esquemas forem publicados, convém gerar os tipos a partir deles.

**Regras da API respeitadas no painel** (lidas no código do back-end)

- Encomendas: «Iniciar preparação» só com a encomenda `CONFIRMADA`, «Concluir» só `EM_PREPARACAO`, «Criar entrega» só
  `PRONTA_EXPEDICAO`. Encomendas `CANCELADA`/`ENTREGUE` não mudam de estado.
- Pagamentos: confirmar ou recusar só um pagamento `PENDENTE` de uma encomenda `AGUARDANDO_PAGAMENTO`.
- Mudar a palavra-passe (`PATCH /identity/users/me`) termina todas as sessões, incluindo a actual.
- `GET /credit/eligibility` verifica o crédito do cliente da conta com sessão; por isso está também em `/conta`.

**Montra da loja (dados locais)**

A API ainda não tem endpoints para criar produtos, categorias, stock, cabazes, cupões nem zonas de entrega. Até existirem,
`/admin/loja` gere estes dados numa base local (`src/api/mock/base-local.ts`, guardada no navegador) e a loja mostra-os
de imediato. As alterações ficam só nesse navegador. «Repor dados de exemplo» volta ao início.

## Publicação (Render)

A loja é publicada no Render como **site estático**, com a configuração em `render.yaml`:

1. Fazer push para a branch `main` no GitHub.
2. No Render: **New → Blueprint** e escolher o repositório `Estagio-Kiar/fazenda-girassol`.
3. O Render corre `npm ci && npm run build` e publica a pasta `dist`. Cada push para `main` publica de novo.

Notas:

- A regra de rewrite (`/*` → `/index.html`) é obrigatória: sem ela, abrir `/loja` directamente ou fazer refresh dá 404.
- As variáveis `VITE_` são lidas no build. Depois de as mudar, fazer **Manual Deploy → Clear build cache & deploy**.
- Quando a API existir: `VITE_USE_MOCK=false` e `VITE_API_URL=https://<api>.onrender.com`. A API tem de permitir (CORS) o endereço da loja.

## Para acertar com o back-end (Artur)

**Google (Sprint 03):** no Render da API, `GOOGLE_CALLBACK_URL` deve ser
`https://fazenda-eco-cnma.onrender.com/api/auth/oidc/:provider/callback` (e o mesmo URI registado no Google Cloud),
para o cookie de sessão e o cookie `__Host-oidc_tx` ficarem no domínio da loja. Em desenvolvimento:
`http://localhost:5173/api/auth/oidc/:provider/callback`. Se o callback for directo ao domínio da API, o utilizador
volta para `fazenda-eco-server.onrender.com/conta` e a loja não vê a sessão.

O contrato está em `src/api/contrato.ts` e os caminhos propostos em `src/api/api-http.ts`:

| Método | Caminho                                                                                       | Notas                                                       |
| ------ | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| GET    | `/produtos?q=&categoria=&epoca=&preco_min=&preco_max=&promocao=&ordenar=&pagina=&por_pagina=` | Devolve `{ itens, total, pagina, porPagina, totalPaginas }` |
| GET    | `/produtos?id=…&id=…`                                                                         | Favoritos                                                   |
| GET    | `/produtos/:slug`                                                                             | 404 se não existir                                          |
| GET    | `/produtos/destaques`                                                                         |                                                             |
| GET    | `/produtos/:slug/relacionados?limite=8`                                                       |                                                             |
| GET    | `/categorias` · `/cabazes` · `/cabazes/:slug` · `/zonas-entrega`                              |                                                             |
| POST   | `/cupoes/validar` `{ codigo, subtotal }`                                                      | 4xx com `{ mensagem }` se inválido                          |

Campos do produto para o 3D: `model_url` e `poster_url` (no front: `modelo3d.modeloUrl` / `posterUrl`).
Os erros devem vir como `{ "mensagem": "…" }`. Quando o Swagger estiver pronto, gerar os tipos a partir dele
(por exemplo com `openapi-typescript`) e alinhar `src/api/tipos.ts`.

## Notas técnicas

- **Versões:** a stack segue o relatório, com dois ajustes:
  - **Vitest 4** em vez de 3, porque o 3 não suporta o Vite 8.
  - **three 0.183**, porque é a versão que o `<model-viewer>` 4.4 exige.
- **`.npmrc` com `legacy-peer-deps=true`:** o npm 10 tem um erro ao resolver os peers opcionais do Vitest 4.
- **Motion em modo lazy** (`LazyMotion` + componentes `m.`): as animações chegam num ficheiro à parte.
  Use sempre `m.div`, nunca `motion.div`.
- **Carrinho e favoritos** ficam guardados no navegador (Zustand + localStorage). Os preços guardados são uma
  cópia; no checkout (parte 7) a API tem de confirmar preços e stock.
- O **jQuery**, o **React Hook Form** e o **Zod** já estão instalados, para a parte 7 (checkout e widget de pagamento).
- **Conteúdo provisório:** imagens, contactos, preços e o texto «Sobre» precisam de ser confirmados no levantamento (fase 1).

## Próximas partes

7. Checkout: criar encomendas com `POST /orders` quando o catálogo da API tiver produtos e apresentações
8. Painel: gestão de produtos, stock e upload de fotos e `.glb` quando a API tiver esses endpoints
9. Testes ponta-a-ponta (Playwright), desempenho em telemóveis e publicação no Render
