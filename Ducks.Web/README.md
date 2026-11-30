# Ducks.Web

Site da plataforma educacional **Ducks**: trilhas de aprendizado, aulas, simulados com correção automática, desafios, conquistas e XP, com áreas para quatro perfis (Aluno, Curador, Moderador e Administrador).

Feito com **Next.js 15 (App Router)**, **React 19** e **TypeScript**, ligado à **Ducks.Api** (.NET 10 + Azure SQL).

**Site no ar:** [https://ducksplataforma.vercel.app](https://ducksplataforma.vercel.app)

> Documentação completa: [`DocWeb.md`](DocWeb.md) (arquitetura, rotas, telas e configuração) e [`DiagramasWeb.md`](DiagramasWeb.md) (diagramas dos fluxos). A API tem os seus próprios `DocApi.md` e `DiagramasAPI.md`.

---

## Funcionalidades

| Perfil | O que faz no site |
|---|---|
| **Aluno** | Dashboard com XP, nível e atividades; trilhas e aulas; **Provas e Simulados** (inclui o **Gerar prova**: geral ou por tema, 10 questões); desempenho; metas e desafios; conquistas; **Duck Bot** (assistente de estudos com IA); notificações |
| **Curador** | Cria e organiza trilhas, módulos, aulas, questões, simulados e categorias, e envia o conteúdo para revisão |
| **Moderador** | Fila de conteúdos pendentes: aprova, pede correção ou remove, com histórico das decisões |
| **Administrador** | Usuários, perfis e permissões, gamificação (conquistas e desafios), configurações, auditoria e assistente de IA; acessa também a curadoria e a moderação |
| **Todos** | Perfil e configurações (nome, senha, exportar meus dados, desativar conta), tema claro/escuro e preferências de cookies |

Páginas públicas: início, sobre o projeto, termos de uso, política de privacidade, cookies, cadastro, login do aluno, login da equipe e recuperação de senha.

---

## Requisitos

- **Node.js 20.9 ou superior** e npm
- A **Ducks.Api** em execução (local ou no Azure)

## Publicação

O site está publicado na **Vercel** (plano gratuito) em **https://ducksplataforma.vercel.app**, ligado ao repositório do GitHub: cada `git push` na branch `main` gera uma nova versão automaticamente. A API fica no Azure App Service.

Configuração na Vercel:

| Item | Valor |
|---|---|
| Root Directory | `Ducks.Web` |
| Framework | Next.js |
| `API_URL_INTERNA` | URL `https://` da Ducks.Api no Azure |
| `NEXT_PUBLIC_API_URL` | não definir (o site usa o repasse `/api`) |

As variáveis `NEXT_PUBLIC_*` são gravadas no build: depois de mudar uma, faça **Redeploy** na Vercel. Se o primeiro login falhar com erro 500, o banco serverless do Azure estava pausado; espere alguns segundos e tente de novo.

---

## Como rodar

```bash
cd Ducks.Web
cp .env.example .env.local     # no Windows: copy .env.example .env.local
npm install
npm run dev                    # abre em http://localhost:3000
```

Depois, abra:

- Aluno: `http://localhost:3000/login`
- Equipe (administrador, curador e moderador): `http://localhost:3000/login/equipe`

### Ligando o site à API

O padrão é o site chamar `/api/...` no próprio endereço e o Next repassar para a API (sem CORS). Configure no `.env.local`:

```ini
# API local
API_URL_INTERNA=http://localhost:5058
NEXT_PUBLIC_API_URL=

```

Depois de mudar o `.env.local`, pare o servidor (Ctrl+C) e rode `npm run dev` de novo.

**Quando a API é publicada no Azure (App Service):** o banco `ducks-db` é serverless e pausa quando fica parado. A primeira chamada depois de um tempo pode falhar (erro 500 no login). Espere alguns segundos e tente de novo.

---

## Variáveis de ambiente

| Variável | Para que serve |
|---|---|
| `API_URL_INTERNA` | Endereço da Ducks.Api para onde o Next repassa `/api/*`. Padrão: `http://localhost:5058` |
| `NEXT_PUBLIC_API_URL` | Vazio = usa o repasse acima. Preenchida = o navegador chama a API direto (precisa de CORS liberado na API). Deve começar com `https://` |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 4 (opcional). Só carrega depois que o visitante aceita os cookies de análise |
| `NEXT_PUBLIC_ANALYTICS_ENABLED` | `false` desliga o Analytics mesmo com o ID preenchido |
| `NEXT_PUBLIC_CONTROLADOR_NOME` | Nome do responsável exibido na Política de Privacidade e nos Termos |
| `NEXT_PUBLIC_CONTATO_PRIVACIDADE` | Contato de privacidade exibido nessas páginas |

Nada neste arquivo é segredo: tudo que começa com `NEXT_PUBLIC_` vai para o navegador. Nunca coloque chaves da OpenAI, senhas ou a conexão do banco no site.

---

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Modo desenvolvimento (porta 3000) |
| `npm run build` | Gera o build de produção |
| `npm start` | Sobe o build de produção (porta 3000) |
| `npm run typecheck` | Confere os tipos TypeScript |
| `npm run lint` | Análise de código (ESLint) |
| `npm test` | Testes unitários (Vitest) |
| `npm run test:watch` | Testes unitários em modo contínuo |
| `npm run test:e2e` | Testes ponta a ponta (Playwright; precisam da API e do site rodando) |
| `npm run verificar` | `typecheck` + `lint` + testes + `build` |

---

## Estrutura do projeto

```text
Ducks.Web/
├── public/assets/          Logo, mascote (patofundo*.png) e imagens
├── e2e/                    Testes ponta a ponta (Playwright)
├── src/
│   ├── app/                Rotas (App Router): (publico), aluno, curador, moderador, admin, login...
│   ├── components/         Layout, formulários, curadoria, moderação, simulados, UI base
│   ├── contexts/           Autenticação, tema, consentimento de cookies, avisos
│   ├── hooks/              useMutacao, useNotificacoes, useDebounce, useIdRota
│   ├── lib/                Cliente HTTP (api/), papéis, validação, analytics, chaves de cache
│   ├── styles/             CSS do projeto (ducks-style, -components, -paginas, -app)
│   ├── test/               Testes unitários (Vitest)
│   ├── types/              Tipos das respostas da API
│   └── middleware.ts       Content-Security-Policy com nonce
├── next.config.ts          Repasse /api → API e cabeçalhos de segurança
└── .env.example            Modelo das variáveis de ambiente
```

---

## Segurança em resumo

- O **token de acesso (JWT, 15 min)** fica só na memória da aba, nunca em `localStorage`.
- O **refresh token** fica num **cookie HttpOnly** criado pela API; a renovação usa token **anti-CSRF**.
- **Content-Security-Policy** com nonce por requisição, mais `X-Frame-Options`, `nosniff`, `Referrer-Policy` e `Permissions-Policy`.
- As rotas do site são protegidas por papel, mas **quem decide de verdade é a API**, que confere o token em cada chamada.
- Redirecionamentos pós-login só aceitam caminhos internos (proteção contra *open redirect*).
- Analytics só depois do consentimento, e sem dados pessoais.

---

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| "Não foi possível conectar ao servidor" no login | Confira `API_URL_INTERNA` (com `https://`), deixe `NEXT_PUBLIC_API_URL` vazio e reinicie o `npm run dev` |
| Login responde 500 logo ao abrir | O banco serverless estava pausado; espere alguns segundos e tente de novo |
| Tela com erro "O servidor encontrou um erro" | A API respondeu 5xx. Veja o `traceId` na resposta e os logs da API |
| Tela sem estilo ou desatualizada | Recarregue com Ctrl+F5 (no Safari, feche e abra a aba) |
| Dependências desatualizadas | `npm install` |

---

## Tecnologias

Next.js 15.5 · React 19 · TypeScript 5.9 · TanStack Query 5 · Remix Icon · fontes Poppins e Montserrat · Vitest + Testing Library · Playwright + axe-core (acessibilidade) · ESLint 9