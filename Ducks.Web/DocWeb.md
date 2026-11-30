# Documentação do Ducks.Web

Referência técnica do site da plataforma **Ducks**. Os diagramas estão em [`DiagramasWeb.md`](DiagramasWeb.md). Para rodar o projeto, veja o [`README.md`](README.md). Os endpoints da API estão em `DocApi.md`, no projeto da API.

---

## 1. Visão geral

O Ducks.Web é o cliente web da **Ducks.Api**. Ele não tem banco de dados nem regras de negócio próprias: toda informação vem da API, e toda permissão é conferida de novo pela API em cada chamada.

| Item | Valor |
|---|---|
| Framework | Next.js 15.5 (App Router) |
| Interface | React 19, TypeScript 5.9 |
| Dados do servidor | TanStack Query 5 (cache, recarga e invalidação) |
| Estilo | CSS próprio (`src/styles`), fontes Poppins e Montserrat, ícones Remix Icon |
| Testes | Vitest + Testing Library (unitários); Playwright + axe-core (ponta a ponta e acessibilidade) |
| Requisito | Node.js 20.9 ou superior |
| API | Ducks.Api (.NET 10) em `http://localhost:5058` (local) ou no Azure App Service |

---

## 2. Arquitetura

O site é organizado em camadas simples:

| Camada | Pasta | Responsabilidade |
|---|---|---|
| Rotas e telas | `src/app` | Uma pasta por área (aluno, curador, moderador, admin e páginas públicas). Cada área tem um `layout.tsx` que aplica a proteção por papel |
| Componentes | `src/components` | Estrutura (cabeçalho, menu lateral), formulários, curadoria, moderação, simulados e peças de interface reutilizáveis (`ui/`) |
| Estado global | `src/contexts` | Autenticação, tema, consentimento de cookies e avisos (mensagens na tela) |
| Acesso à API | `src/lib/api` | `client.ts` (cliente HTTP único), `endpoints.ts` (todas as chamadas), `sessao.ts` (sessão em memória), `erros.ts` (erros em português) |
| Regras do cliente | `src/lib` | Papéis e permissões de navegação, validação de formulários, formatação, chaves de cache, Analytics |
| Tipos | `src/types/api.ts` | Formato das respostas e dos pedidos da API |
| Segurança de borda | `src/middleware.ts`, `next.config.ts` | CSP com nonce, cabeçalhos de segurança e repasse `/api` |

### Provedores (ordem em `Provedores.tsx`)

`QueryClientProvider` → `TemaProvider` → `ConsentimentoProvider` → `AvisosProvider` → `AuthProvider` → páginas, mais o `BannerCookies` e o `RastreadorPaginas`.

O cache do TanStack Query usa `staleTime` de 20 s e recarrega ao voltar para a aba. Erros 4xx (401, 403, 404, validação) não são repetidos; erros de rede e 5xx são repetidos até 2 vezes.

---

## 3. Integração com a API

### 3.1 Repasse `/api` (sem CORS)

Por padrão, o navegador chama `/api/...` no próprio endereço do site, e o Next repassa para a API (regra em `next.config.ts`). Assim não é preciso configurar CORS, e os cookies da sessão ficam no mesmo endereço do site.

| Modo | `NEXT_PUBLIC_API_URL` | Como funciona |
|---|---|---|
| Repasse (padrão) | vazio | Navegador → `/api/...` → Next → `API_URL_INTERNA` |
| Direto | `https://...` | Navegador → API. Exige a origem do site liberada no CORS da API e a mesma URL no `connect-src` do CSP |

### 3.2 Cliente HTTP (`lib/api/client.ts`)

Toda chamada passa por um único cliente, que:

- envia o JWT em `Authorization: Bearer ...` e o cabeçalho `X-Client-Platform: web` (a API então guarda o refresh token em cookie HttpOnly em vez de devolvê-lo no JSON);
- usa `credentials: 'include'` e `cache: 'no-store'`;
- cancela a chamada após **20 s** (`tempoLimiteRequisicao`);
- ao receber **401**, renova a sessão uma única vez (`POST /api/auth/refresh`) e repete a chamada; se não conseguir, encerra a sessão e leva ao login;
- converte falhas de rede, demora, JSON inválido e `ProblemDetails` em `ApiError`, com texto em português, status, erros por campo e `traceId`.

### 3.3 Mensagens de erro

| Status | Mensagem exibida |
|---|---|
| 0 (rede) | Não foi possível conectar ao servidor. Verifique sua conexão e se a API está em execução. |
| 400 | Dados inválidos. Revise as informações e tente novamente. |
| 401 | Sua sessão expirou. Entre novamente. |
| 403 | Você não tem permissão para esta ação. |
| 404 | Informação não encontrada. |
| 409 | A operação conflita com o estado atual dos dados. Atualize a página e tente novamente. |
| 429 | Muitas tentativas em pouco tempo. Aguarde alguns minutos. |
| 503 | O serviço está temporariamente indisponível. Tente novamente em instantes. |
| 5xx | O servidor encontrou um erro. Tente novamente mais tarde. |

Quando a API devolve uma mensagem própria (por exemplo, "Já existe uma matéria com esse nome"), ela tem prioridade sobre o texto padrão.

### 3.4 Endpoints usados (`lib/api/endpoints.ts`)

| Grupo | Rotas |
|---|---|
| **Autenticação** (públicas) | `POST /api/auth/login`, `registrar`, `refresh`, `logout`, `esqueci-senha`, `redefinir-senha`; `GET /api/auth/csrf` |
| **Conta** | `GET /api/conta`; `PUT /api/conta/perfil`, `/senha`; `GET /api/conta/meus-dados`, `/conquistas`; `POST /api/conta/desativar` |
| **Aluno** | `/api/educacional/`: `materias`, `trilhas`, `trilhas/{id}` (+ `matricula`, `progresso`), `modulos/{id}`, `aulas/{id}` (+ `concluir`), `matriculas`, `historico`, `dashboard`, `xp/meu`, `simulados`, `simulados/{id}/tentativas`, `tentativas` (+ `respostas`, `finalizar`), `desafios` (+ `participar`, `progresso`, `concluir`) |
| **Duck Bot** | `POST /api/chat/messages`; `GET /api/chat/conversations/{id}/messages` |
| **Curadoria** | `/api/admin/content/`: `materias`, `trilhas`, `modulos`, `aulas`, `questoes`, `simulados` (CRUD, reordenação, sorteio de questões) e `{tipo}/{id}/enviar-revisao` |
| **Moderação** | `/api/moderacao/`: `pendentes`, `historico`, `{tipo}/{id}` e `aprovar`, `rejeitar`, `remover` |
| **Administração** | `/api/admin/`: `metrics/summary`, `users`, `roles`, `audit/logs`, `settings`, `gamification/badges`, `gamification/challenges`, `ai/automate`; `/api/educacional/xp/...` |

---

## 4. Autenticação e sessão

| Elemento | Onde fica | Observação |
|---|---|---|
| Token de acesso (JWT, 15 min) | **Só na memória da aba** (`sessao.ts`) | Não vai para `localStorage` nem `sessionStorage` |
| Refresh token | **Cookie HttpOnly** criado pela API | O JavaScript não consegue ler |
| Token anti-CSRF | Memória; vem no login e em `GET /api/auth/csrf` | Enviado em `X-CSRF-Token` ao renovar e ao sair |
| Marca `ducks.sessao` | `localStorage` | Apenas indica que há uma sessão a restaurar. Não guarda dado pessoal |

**Ao recarregar a página**, o `AuthProvider` vê a marca, chama `renovarSessao()` e restaura o usuário pelo cookie. Sem a marca, o visitante é tratado como anônimo.

**Renovação segura.** A API troca o refresh token a cada uso e encerra a sessão se o mesmo token for usado duas vezes. Por isso, dentro da aba as chamadas simultâneas compartilham uma única renovação, e entre abas o **Web Locks API** garante uma renovação por vez.

**Duas entradas de login.** O aluno entra por `/login` e a equipe por `/login/equipe`. O perfil é conferido antes de abrir a sessão; se for a entrada errada, a sessão criada pela API é revogada e aparece a mensagem orientando a usar a outra entrada.

**Sessão expirada.** Se a renovação falhar, o site volta ao login certo com `?expirada=1&proximo=<página>`, para o usuário retornar de onde parou. O destino aceita só caminhos internos (`destinoSeguro`), o que evita *open redirect*.

---

## 5. Perfis e permissões de navegação

| Papel | Área | Página inicial |
|---|---|---|
| `Estudante` (Aluno) | `/aluno` | `/aluno` |
| `Curador` | `/curador` | `/curador` |
| `Moderador` | `/moderador` | `/moderador` |
| `Administrador` | `/admin`, e também `/curador` e `/moderador` | `/admin` |

Prioridade quando a conta tem mais de um papel: Administrador, depois Moderador, Curador e Estudante.

| Área | Papéis aceitos (`ACESSO_AREA`) |
|---|---|
| `/aluno` | Estudante |
| `/curador` | Curador, Administrador |
| `/moderador` | Moderador, Administrador |
| `/admin` | Administrador |
| `/perfil`, `/notificacoes` | Qualquer usuário logado |

`ProtegerArea` redireciona quem não tem sessão para o login certo (com `?proximo=`) e quem tem o papel errado para `/acesso-negado`. **Isso só organiza a navegação.** Quem decide é a API, que confere o token em cada rota; esconder um menu não protege nada por si só.

O menu lateral (`components/layout/menus.ts`) é montado a partir dos papéis do usuário.

---

## 6. Mapa de rotas

### 6.1 Públicas

| Rota | Tela |
|---|---|
| `/` | Início: apresentação, funcionalidades, como funciona e perfis |
| `/sobre` | Sobre o projeto |
| `/termos`, `/privacidade`, `/cookies` | Documentos legais e preferências de cookies |
| `/cadastro` | Cadastro de aluno |
| `/login` | Login do aluno |
| `/login/equipe` | Login da equipe (administrador, curador, moderador) |
| `/recuperar-senha`, `/redefinir-senha` | Recuperação de senha |
| `/acesso-negado`, `/erro` | Páginas de erro |

### 6.2 Aluno (`/aluno`)

| Rota | Tela |
|---|---|
| `/aluno` | Dashboard: XP, nível, trilhas em andamento, simulados, desafios e conquistas, últimas atividades e recomendações |
| `/aluno/trilhas`, `/aluno/trilhas/[id]` | Cursos e trilhas; detalhe com módulos, aulas e matrícula |
| `/aluno/aulas/[id]` | Aula e botão de concluir |
| `/aluno/simulados`, `/aluno/simulados/[id]` | Provas e simulados; botão **Gerar prova** |
| `/aluno/tentativas`, `/aluno/tentativas/[id]` | Resultados; resolução da prova e correção comentada |
| `/aluno/desempenho` | Histórico e gráficos de desempenho |
| `/aluno/desafios` | Metas e desafios |
| `/aluno/conquistas` | Conquistas ganhas e bloqueadas |
| `/aluno/duckbot` | Chat com o Duck Bot |

### 6.3 Curador (`/curador`)

`/curador` (painel), `/curador/trilhas` e `/curador/trilhas/[id]` (trilhas, módulos e aulas), `/curador/questoes`, `/curador/simulados` e `/curador/simulados/[id]`, `/curador/categorias`.

### 6.4 Moderador (`/moderador`)

`/moderador` (painel), `/moderador/fila` (pendentes), `/moderador/revisar/[tipo]/[id]` (revisão de um conteúdo), `/moderador/historico`.

### 6.5 Administrador (`/admin`)

`/admin` (visão geral), `/admin/usuarios`, `/admin/perfis`, `/admin/gamificacao`, `/admin/configuracoes`, `/admin/auditoria`, `/admin/assistente`.

### 6.6 Comuns a todos os logados

`/perfil` (dados, senha, exportar meus dados, desativar conta) e `/notificacoes`.

---

## 7. Funcionalidades em detalhe

### 7.1 Estudo: trilhas, aulas e XP

O aluno se matricula em uma trilha, conclui as aulas, e a API calcula o progresso, concede XP e atualiza o nível. Ao concluir uma aula ou uma trilha, as consultas do dashboard, do XP e do histórico são atualizadas (invalidadas no cache).

### 7.2 Provas e simulados

- **Simulado:** prova criada pelo curador e aprovada pela moderação. O aluno inicia uma **tentativa** (`POST .../simulados/{id}/tentativas`), responde uma questão por vez, as respostas são gravadas (`PUT .../respostas`) e a prova é finalizada (`POST .../finalizar`). A API corrige, calcula a nota e o XP e devolve a correção comentada.
- **Gerar prova** (`components/simulados/GerarProva.tsx`): o aluno escolhe **Geral** (todas as matérias) ou **Específica** (por matéria ou trilha). O site não monta a prova: ele **escolhe, entre os simulados já aprovados, o que mais se aproxima de 10 questões**, dando preferência a uma tentativa em andamento e a simulados com menos tentativas realizadas. Depois abre a tentativa. Se não houver simulado para o tema, mostra "Ainda não há prova disponível para este tema". A correção automática e o XP são os da API, como em qualquer simulado.

### 7.3 Gamificação

- **XP e nível:** o XP vem das aulas, simulados, trilhas e desafios; o nível é calculado pela API.
- **Conquistas:** concedidas pela API quando o aluno atinge o XP necessário. A tela `/aluno/conquistas` mostra as ganhas (com a data) e as bloqueadas (com o XP exigido).
- **Desafios:** o aluno participa, acompanha o progresso e conclui.
- **Administração:** o administrador cria, edita e exclui conquistas e desafios em `/admin/gamificacao`.

### 7.4 Duck Bot

Chat de estudos com IA. O site envia `POST /api/chat/messages` (com `conversationId` opcional e o contexto de módulo ou aula) e recarrega o histórico da conversa. A chave da OpenAI fica **só na API**.

### 7.5 Curadoria e moderação

Fluxo de status do conteúdo (trilha, módulo, aula, questão e simulado):

`RASCUNHO` → (curador envia para revisão) → `PENDENTE` → (moderador decide) → `APROVADO` ou `REJEITADO` (pede correção).

Regras aplicadas pela API:

- Só conteúdo `RASCUNHO` ou `REJEITADO` pode ser enviado para revisão.
- Aprovar e rejeitar só valem para itens `PENDENTE`, e a rejeição exige justificativa.
- **Qualquer edição** de um item que não esteja removido o devolve para `RASCUNHO`, e ele precisa ser enviado para revisão de novo. Por isso, editar um conteúdo aprovado o tira do ar até a nova aprovação.
- O moderador pode **remover** um conteúdo em qualquer estado (com justificativa). `REMOVIDO` é final: o item não pode mais ser editado nem reenviado.
- Um **simulado** só é aprovado se todas as suas questões já estiverem aprovadas.

Toda decisão é registrada em `/moderador/historico`, com a justificativa. Só conteúdo **aprovado** aparece para o aluno.

### 7.6 Administração

Usuários (criar, bloquear), perfis e permissões, configurações da plataforma, auditoria, métricas e o assistente de IA para tarefas administrativas.

### 7.7 Notificações

A API não tem tabela de notificações. O site as **monta a partir da situação real de cada perfil** (`hooks/useNotificacoes.ts`): provas em andamento e desafios novos (aluno), conteúdos com correção pedida (curador) e fila de moderação (moderador).

### 7.8 Perfil e LGPD

Em `/perfil`: alterar o nome, trocar a senha (a API invalida as sessões e o site leva ao login para entrar com a nova senha), **exportar meus dados** (`GET /api/conta/meus-dados`) e **desativar a conta** (confirmando a senha).

---

## 8. Segurança

| Medida | Onde |
|---|---|
| **CSP com nonce** por requisição; `script-src 'self' 'nonce-...' 'strict-dynamic'`; `frame-ancestors 'none'`; `object-src 'none'` | `src/middleware.ts` |
| Cabeçalhos `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` | `next.config.ts` |
| Token de acesso só em memória; refresh em cookie HttpOnly; CSRF na renovação | `lib/api/sessao.ts`, `client.ts` |
| Proteção contra *open redirect* | `destinoSeguro()` em `lib/papeis.ts` |
| Rotas protegidas por papel (organização; a API decide) | `ProtegerArea` |
| Analytics só após consentimento, sem dados pessoais e sem a *query string* (que pode ter token de senha) | `lib/analytics.ts` |
| Nenhum segredo no site: variáveis `NEXT_PUBLIC_*` são públicas | `.env.example` |

---

## 9. Privacidade e cookies

O `BannerCookies` pede o consentimento na primeira visita, e as preferências podem ser mudadas em `/cookies`. O **Google Analytics 4** é opcional: só carrega com um Measurement ID válido (`G-XXXXXXXX`) **e** depois que o visitante aceita os cookies de análise. Ao revogar, o envio é bloqueado e os cookies `_ga` são apagados. Os dados do controlador exibidos em `/privacidade` e `/termos` vêm de `NEXT_PUBLIC_CONTROLADOR_NOME` e `NEXT_PUBLIC_CONTATO_PRIVACIDADE`.

---

## 10. Interface e acessibilidade

- **Tema:** claro, escuro ou "sistema". A escolha fica no navegador (preferência funcional), e o script inicial evita o "flash" ao carregar.
- **Responsivo:** o cabeçalho público vira menu sanfonado em até **1100 px** (celular e tablet); a barra lateral das áreas internas é aberta por um botão em telas até 900 px.
- **Acessibilidade:** link "Pular para o conteúdo", foco visível, regiões `aria-live` para carregamento e mensagens, alvos de toque de pelo menos 44 px e verificação automática com **axe-core** nos testes ponta a ponta, nos temas claro e escuro e no celular.
- **Identidade visual:** roxo (`--secondary`) e amarelo (`--gold`) da marca, mascote pato e botões em formato de pílula. Os botões amarelos usam **texto branco**.

---

## 11. Configuração (variáveis de ambiente)

Veja a tabela no [`README.md`](README.md#variáveis-de-ambiente). Resumo:

| Variável | Padrão |
|---|---|
| `API_URL_INTERNA` | `http://localhost:5058` |
| `NEXT_PUBLIC_API_URL` | vazio (usa o repasse) |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | vazio (Analytics desligado) |
| `NEXT_PUBLIC_ANALYTICS_ENABLED` | `true` |
| `NEXT_PUBLIC_CONTROLADOR_NOME`, `NEXT_PUBLIC_CONTATO_PRIVACIDADE` | vazio (a página mostra "a definir") |

Usando o site com a API no Azure, mantenha `NEXT_PUBLIC_API_URL` vazio e aponte `API_URL_INTERNA` para a URL `https://` do App Service. Se o navegador chamar a API direto, é preciso liberar a origem do site na configuração `Cors__AllowedOrigins__0` da API.

---

## 12. Testes e qualidade

| Tipo | Comando | O que cobre |
|---|---|---|
| Tipos | `npm run typecheck` | TypeScript sem emitir arquivos |
| Lint | `npm run lint` | ESLint 9 com a configuração do Next |
| Unitários | `npm test` | `src/test/`: erros da API, papéis e redirecionamento seguro, sessão, validação de formulários, consentimento e Analytics |
| Ponta a ponta | `npm run test:e2e` | `e2e/`: páginas públicas e o **fluxo completo com os 4 perfis** contra a API e o banco reais (administrador cria a equipe, o curador cria conteúdo, o moderador aprova, o aluno estuda e faz simulado, e as permissões são conferidas). Inclui acessibilidade (axe), tema escuro e celular sem rolagem lateral |
| Tudo | `npm run verificar` | `typecheck` + `lint` + testes unitários + `build` |

Os testes ponta a ponta precisam da API e do site rodando e de um banco de teste. Variáveis: `E2E_BASE_URL` (padrão `http://localhost:3000`), `E2E_API_URL` (padrão `http://localhost:5058`), `E2E_SQL` e `E2E_API_LOG`. Use um **banco de testes**, nunca o de produção.

---

## 13. Publicação

```bash
npm run build
npm start          # porta 3000
```

O site pode ser publicado em qualquer hospedagem de Node.js 20.9+ (por exemplo, Azure App Service para Node ou um contêiner). Defina `API_URL_INTERNA` (ou `NEXT_PUBLIC_API_URL`) no ambiente de produção e use HTTPS. Com o repasse `/api` ativo (`NEXT_PUBLIC_API_URL` vazio), a API não precisa liberar CORS. As variáveis `NEXT_PUBLIC_*` são gravadas no momento do `npm run build`, então mude-as **antes** do build.

---

## 14. Limitações conhecidas

- **Gerar prova** depende de existirem simulados aprovados para o tema; o site não cria questões nem provas novas por conta própria.
- **Notificações** são calculadas no site a partir de dados da API; não há notificação em tempo real nem histórico de notificações.
- A **cobertura de acessibilidade** automatizada (axe) não substitui um teste com leitores de tela.
- O site **não funciona offline**: toda informação depende da API.
- Com o banco no Azure SQL serverless, a primeira chamada depois de um período parado pode falhar e funciona ao tentar de novo.