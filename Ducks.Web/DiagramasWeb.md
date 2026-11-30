# Diagramas de Arquitetura e Fluxos do Ducks.Web

Este documento reúne a representação visual da arquitetura e dos fluxos do **Ducks.Web**, o site da plataforma. Os diagramas usam [Mermaid](https://mermaid.js.org/), que o GitHub, o VS Code (com extensão) e a maioria dos editores de Markdown renderizam. A descrição textual está em [`DocWeb.md`](DocWeb.md).

---

## 1. Arquitetura da solução

O navegador conversa só com o site. O servidor do Next entrega as páginas e **repassa** as chamadas `/api/*` para a Ducks.Api, o que dispensa CORS e mantém os cookies da sessão no mesmo endereço.

```mermaid
flowchart LR
    U["Navegador<br/>(aluno, curador, moderador, admin)"]

    subgraph WEB["Ducks.Web - Next.js 15 / React 19"]
        MW["middleware.ts<br/>CSP com nonce"]
        PG["Páginas e componentes<br/>App Router"]
        RW["Repasse /api/*<br/>next.config.ts"]
    end

    subgraph API["Ducks.Api - .NET 10"]
        CT["Controllers<br/>JWT + papéis"]
        SV["Serviços e regras"]
    end

    DB[("Azure SQL<br/>ducks-db")]
    GA["Google Analytics 4<br/>opcional, após consentimento"]

    U -->|"HTTPS: páginas"| MW --> PG
    U -->|"fetch /api/*"| RW
    RW -->|"API_URL_INTERNA"| CT
    CT --> SV --> DB
    U -.->|"só se aceitou cookies de análise"| GA
```

**Modo direto (opcional):** com `NEXT_PUBLIC_API_URL` preenchida, o navegador chama a API sem passar pelo repasse. Nesse caso a API precisa liberar a origem do site no CORS.

---

## 2. Camadas do código

```mermaid
flowchart TD
    APP["src/app<br/>Rotas e telas por área"]
    COMP["src/components<br/>layout, formulários, curadoria,<br/>moderação, simulados, ui"]
    CTX["src/contexts<br/>Auth, Tema, Consentimento, Avisos"]
    HOOK["src/hooks<br/>useMutacao, useNotificacoes,<br/>useDebounce, useIdRota"]
    LIB["src/lib<br/>papéis, validação, formatação,<br/>chaves de cache, analytics"]
    API["src/lib/api<br/>client.ts, endpoints.ts,<br/>sessao.ts, erros.ts"]
    TYPES["src/types/api.ts<br/>Formato das respostas"]
    QUERY["TanStack Query<br/>cache e recarga"]

    APP --> COMP
    APP --> HOOK
    COMP --> CTX
    COMP --> HOOK
    HOOK --> QUERY
    HOOK --> API
    CTX --> API
    COMP --> LIB
    API --> TYPES
    API -->|"HTTP"| EXT["Ducks.Api"]
```

### Ordem dos provedores (`Provedores.tsx`)

```mermaid
flowchart TD
    A["QueryClientProvider"] --> B["TemaProvider"]
    B --> C["ConsentimentoProvider"]
    C --> D["AvisosProvider"]
    D --> E["AuthProvider"]
    E --> F["Páginas"]
    E --> G["BannerCookies"]
    E --> H["RastreadorPaginas"]
```

---

## 3. Autenticação

### 3.1 Login (duas entradas separadas)

O aluno entra por `/login` e a equipe por `/login/equipe`. O perfil é conferido **antes** de abrir a sessão: se a entrada for a errada, a sessão que a API acabou de criar é revogada.

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant W as Ducks.Web (AuthContext)
    participant A as Ducks.Api

    U->>W: Informa e-mail e senha em /login ou /login/equipe
    W->>A: POST /api/auth/login (X-Client-Platform: web)
    A-->>W: 200 { token JWT, csrfToken } + cookie HttpOnly (refresh)
    W->>W: Lê os papéis do token
    alt Papel combina com a entrada
        W->>W: Guarda o token só em memória e marca ducks.sessao
        W-->>U: Redireciona para a página inicial do perfil
    else Entrada errada (conta de equipe em /login, ou aluno em /login/equipe)
        W->>A: POST /api/auth/logout (X-CSRF-Token)
        W-->>U: Mensagem: use a outra entrada
    end
    Note over A,W: Falha de credencial: 401 com mensagem. Excesso de tentativas: 429.
```

### 3.2 Chamada autenticada com renovação da sessão

O JWT dura 15 minutos. Ao receber **401**, o cliente renova uma única vez e repete a chamada. A API troca o refresh token a cada uso; por isso a renovação é **compartilhada** entre chamadas simultâneas e entre abas (Web Locks).

```mermaid
sequenceDiagram
    autonumber
    participant T as Tela (TanStack Query)
    participant C as client.ts
    participant L as Web Locks
    participant A as Ducks.Api

    T->>C: requisitar(/api/educacional/dashboard)
    C->>A: GET com Authorization: Bearer JWT
    A-->>C: 401 (token expirado)
    C->>L: Pede o lock ducks-renovar-sessao
    L-->>C: Lock concedido (uma renovação por vez)
    C->>A: GET /api/auth/csrf (se ainda não tem o token anti-CSRF)
    A-->>C: csrfToken
    C->>A: POST /api/auth/refresh (cookie HttpOnly + X-CSRF-Token)
    alt Renovação ok
        A-->>C: Novo JWT e novo refresh (cookie)
        C->>A: Repete a chamada original
        A-->>C: 200 com os dados
        C-->>T: Dados
    else Renovação falhou
        C->>C: Limpa a sessão local
        C-->>T: Leva ao login com ?expirada=1&proximo=página
    end
```

### 3.3 Restaurar a sessão ao recarregar a página

```mermaid
flowchart TD
    A["Abre ou recarrega o site"] --> B{"Há sessão em memória?"}
    B -->|Sim| OK["status = autenticado"]
    B -->|Não| C{"Marca ducks.sessao<br/>no localStorage?"}
    C -->|Não| AN["status = anônimo"]
    C -->|Sim| D["renovarSessao()<br/>usa o cookie HttpOnly"]
    D --> E{"Renovou?"}
    E -->|Sim| OK
    E -->|Não| F["Remove a marca"] --> AN
```

---

## 4. Proteção de rotas e perfis

### 4.1 Decisão do `ProtegerArea`

Essa proteção só organiza a navegação. Quem decide de verdade é a API, que confere o token em cada chamada.

```mermaid
flowchart TD
    A["Usuário abre uma rota protegida"] --> B{"status da sessão"}
    B -->|carregando| C["Mostra 'Carregando sua sessão...'"]
    B -->|anônimo| D["Redireciona para o login certo<br/>/login ou /login/equipe com ?proximo="]
    B -->|autenticado| E{"Tem o papel exigido<br/>pela área?"}
    E -->|Sim| F["Exibe a tela dentro do AppShell"]
    E -->|Não| G["Redireciona para /acesso-negado"]
```

### 4.2 Quem acessa o quê

```mermaid
flowchart LR
    subgraph PERFIS["Perfis"]
        E["Estudante"]
        CU["Curador"]
        MO["Moderador"]
        AD["Administrador"]
    end

    subgraph AREAS["Áreas do site"]
        AL["/aluno"]
        CUR["/curador"]
        MOD["/moderador"]
        ADM["/admin"]
        COM["/perfil e /notificacoes"]
    end

    E --> AL
    CU --> CUR
    MO --> MOD
    AD --> ADM
    AD --> CUR
    AD --> MOD
    E --> COM
    CU --> COM
    MO --> COM
    AD --> COM
```

### 4.3 Mapa de navegação por perfil

```mermaid
flowchart TD
    HOME["Início /"] --> LA["/login"]
    HOME --> LE["/login/equipe"]
    HOME --> CAD["/cadastro"]
    LA --> ALU
    CAD --> ALU
    LE --> EQ{"Papel"}
    EQ -->|Administrador| ADM
    EQ -->|Moderador| MOD
    EQ -->|Curador| CUR

    subgraph ALU["Aluno"]
        A0["Dashboard"] --> A1["Cursos e Trilhas"] --> A1b["Aula"]
        A0 --> A2["Provas e Simulados"] --> A2b["Tentativa e correção"]
        A0 --> A3["Desempenho"]
        A0 --> A4["Metas e Desafios"]
        A0 --> A5["Conquistas"]
        A0 --> A6["Duck Bot"]
    end

    subgraph CUR["Curador"]
        C0["Painel"] --> C1["Trilhas e Aulas"]
        C0 --> C2["Banco de Questões"]
        C0 --> C3["Simulados"]
        C0 --> C4["Categorias"]
    end

    subgraph MOD["Moderador"]
        M0["Painel"] --> M1["Fila"] --> M1b["Revisar conteúdo"]
        M0 --> M2["Histórico"]
    end

    subgraph ADM["Administrador"]
        D0["Visão Geral"] --> D1["Usuários"]
        D0 --> D2["Perfis e Permissões"]
        D0 --> D3["Gamificação"]
        D0 --> D4["Configurações"]
        D0 --> D5["Auditoria"]
        D0 --> D6["Assistente de IA"]
    end
```

---

## 5. Fluxos do aluno

### 5.1 Estudar: matrícula, aula e XP

```mermaid
sequenceDiagram
    autonumber
    actor A as Aluno
    participant W as Ducks.Web
    participant API as Ducks.Api

    A->>W: Abre Cursos e Trilhas
    W->>API: GET /api/educacional/trilhas
    API-->>W: Trilhas aprovadas
    A->>W: Matricular na trilha
    W->>API: POST /api/educacional/trilhas/{id}/matricula
    A->>W: Abre uma aula e conclui
    W->>API: POST /api/educacional/aulas/{id}/concluir
    API->>API: Atualiza o progresso, concede XP e verifica conquistas
    API-->>W: XP ganho, novo progresso e eventual trilha concluída
    W->>W: Invalida o cache (dashboard, xp, histórico, trilha)
    W-->>A: Tela atualizada com XP, nível e conquistas
```

### 5.2 Resolver um simulado e receber o XP

```mermaid
sequenceDiagram
    autonumber
    actor A as Aluno
    participant W as Ducks.Web
    participant API as Ducks.Api

    A->>W: Escolhe um simulado e clica em Iniciar
    W->>API: POST /api/educacional/simulados/{id}/tentativas
    API-->>W: Tentativa com as questões
    W-->>A: Mostra uma questão por vez
    loop A cada resposta
        A->>W: Seleciona uma alternativa
        W->>API: PUT /api/educacional/tentativas/{id}/respostas
    end
    A->>W: Finalizar
    W->>API: POST /api/educacional/tentativas/{id}/finalizar
    API->>API: Corrige, calcula nota, aprovação e XP
    API-->>W: Resultado e correção comentada
    W-->>A: Nota, XP ganho e explicação de cada questão
    Note over W,API: Se houver prazo, a API encerra a tentativa quando o tempo acaba.
```

### 5.3 Gerar prova (geral ou por tema)

O site não cria questões: ele **escolhe entre os simulados já aprovados** o que mais se aproxima de 10 questões e abre a tentativa.

```mermaid
flowchart TD
    A["Aluno clica em Gerar prova"] --> B["Escolhe Geral ou Específica"]
    B --> C{"Específica?"}
    C -->|Sim| D["Escolhe matéria ou trilha"]
    C -->|Não| E["Todas as matérias"]
    D --> F["Busca todos os simulados<br/>GET /api/educacional/simulados<br/>páginas de 50"]
    E --> F
    F --> G["Remove os que esgotaram as tentativas"]
    G --> H["Ordena por:<br/>1 tentativa em andamento<br/>2 mais perto de 10 questões<br/>3 menos tentativas feitas"]
    H --> I{"Sobrou algum?"}
    I -->|Não| J["Mostra: Ainda não há prova<br/>disponível para este tema"]
    I -->|Sim| K["Sorteia entre os empatados"]
    K --> L["POST .../simulados/{id}/tentativas"]
    L --> M["Abre /aluno/tentativas/{id}"]
    M --> N["Responde, finaliza e a API corrige e concede XP"]
```

### 5.4 Níveis e conquistas

```mermaid
flowchart LR
    X["Aluno ganha XP<br/>aula, simulado, trilha, desafio"] --> T["API soma o XP total"]
    T --> N["Recalcula o nível"]
    T --> Q{"XP total >=<br/>XP necessário<br/>de alguma conquista ativa?"}
    Q -->|Sim| C["Concede a conquista<br/>UsuarioConquistas"]
    Q -->|Não| S["Nada a conceder"]
    C --> UI["Tela Conquistas:<br/>ganha com data"]
    S --> UI2["Tela Conquistas:<br/>bloqueada com XP exigido"]
```

---

## 6. Ciclo de vida do conteúdo (curadoria e moderação)

Trilhas, módulos, aulas, questões e simulados seguem o mesmo fluxo. Só o conteúdo **aprovado** aparece para o aluno.

```mermaid
stateDiagram-v2
    [*] --> RASCUNHO: Curador cria
    RASCUNHO --> PENDENTE: Curador envia para revisão
    REJEITADO --> PENDENTE: Curador reenvia
    PENDENTE --> APROVADO: Moderador aprova
    PENDENTE --> REJEITADO: Moderador pede correção<br/>(justificativa obrigatória)
    APROVADO --> RASCUNHO: Qualquer edição do curador
    REJEITADO --> RASCUNHO: Qualquer edição do curador
    RASCUNHO --> REMOVIDO: Moderador remove<br/>(justificativa obrigatória)
    PENDENTE --> REMOVIDO: Moderador remove
    APROVADO --> REMOVIDO: Moderador remove
    REJEITADO --> REMOVIDO: Moderador remove
    REMOVIDO --> [*]: Estado final, não pode ser editado
```

**Regras da API:** só conteúdo `RASCUNHO` ou `REJEITADO` pode ser enviado para revisão; aprovar e rejeitar só valem para itens `PENDENTE`; qualquer edição de um item que não esteja `REMOVIDO` o devolve para `RASCUNHO`; e um simulado só é aprovado se todas as suas questões já estiverem aprovadas.

```mermaid
sequenceDiagram
    autonumber
    actor CU as Curador
    actor MO as Moderador
    participant W as Ducks.Web
    participant API as Ducks.Api

    CU->>W: Cria ou edita uma trilha, aula, questão ou simulado
    W->>API: POST/PUT /api/admin/content/...
    CU->>W: Enviar para revisão
    W->>API: POST /api/admin/content/{tipo}/{id}/enviar-revisao
    API-->>W: Status PENDENTE
    MO->>W: Abre /moderador/fila
    W->>API: GET /api/moderacao/pendentes
    MO->>W: Abre a revisão de um item
    W->>API: GET /api/moderacao/{tipo}/{id}
    alt Aprovar
        W->>API: POST /api/moderacao/{tipo}/{id}/aprovar
    else Pedir correção
        W->>API: POST /api/moderacao/{tipo}/{id}/rejeitar (justificativa)
    else Remover
        W->>API: POST /api/moderacao/{tipo}/{id}/remover (justificativa)
    end
    API->>API: Registra a decisão no histórico
    API-->>W: Novo status
    W-->>MO: Fila atualizada
```

---

## 7. Notificações

A API não tem tabela de notificações. O site as monta a partir da situação real de cada perfil.

```mermaid
flowchart TD
    H["useNotificacoes()"] --> P{"Papéis do usuário"}
    P -->|Estudante| A["Provas em andamento<br/>Desafios novos"]
    P -->|Curador ou Administrador| C["Conteúdos com correção pedida"]
    P -->|Moderador ou Administrador| M["Itens na fila de moderação"]
    A --> L["Lista no sino e em /notificacoes"]
    C --> L
    M --> L
```

---

## 8. Tratamento de erros

```mermaid
flowchart TD
    R["Chamada à API"] --> F{"Resultado"}
    F -->|"Falha de rede ou demora maior que 20 s"| E0["ApiError status 0<br/>Não foi possível conectar ao servidor"]
    F -->|"401"| RN{"Renovar a sessão<br/>deu certo?"}
    RN -->|Sim| RP["Repete a chamada"] --> F
    RN -->|Não| LG["Limpa a sessão e vai ao login"]
    F -->|"400"| E4["Mostra os erros por campo<br/>do ProblemDetails"]
    F -->|"403"| E3["Sem permissão"]
    F -->|"404"| E44["Não encontrado"]
    F -->|"409"| E9["Conflito: atualize a página"]
    F -->|"429"| E29["Muitas tentativas"]
    F -->|"5xx"| E5["O servidor encontrou um erro<br/>mostra o traceId"]
    F -->|"2xx"| OK["Dados para a tela"]
```

O TanStack Query não repete erros 4xx; erros de rede e 5xx são repetidos até 2 vezes.

---

## 9. Consentimento de cookies e Analytics

```mermaid
flowchart TD
    V["Visitante abre o site"] --> B{"Já escolheu<br/>sobre os cookies?"}
    B -->|Não| BN["BannerCookies é exibido"]
    B -->|Sim| G
    BN --> ES{"Aceitou cookies<br/>de análise?"}
    ES -->|Não| X["Analytics não carrega"]
    ES -->|Sim| G{"Measurement ID válido<br/>e Analytics habilitado?"}
    G -->|Não| X
    G -->|Sim| GA["Carrega o gtag.js do Google"]
    GA --> EV["Envia só o caminho da página<br/>e eventos sem dados pessoais"]
    PR["Preferências em /cookies<br/>podem revogar"] --> RV["Bloqueia o envio<br/>e apaga os cookies _ga"]
```

---

## 10. Segurança em camadas

```mermaid
flowchart LR
    R["Requisição ao site"] --> MW["middleware.ts<br/>CSP com nonce"]
    MW --> HD["next.config.ts<br/>X-Frame-Options, nosniff,<br/>Referrer-Policy, Permissions-Policy"]
    HD --> PG["Página"]
    PG --> TK["JWT só em memória<br/>refresh em cookie HttpOnly<br/>CSRF na renovação"]
    TK --> RT["ProtegerArea<br/>organiza a navegação"]
    RT --> API["Ducks.Api<br/>valida token e papel<br/>em cada rota"]
```

---

## 11. Qualidade e publicação

```mermaid
flowchart LR
    DEV["Desenvolvimento<br/>npm run dev"] --> TS["typecheck"]
    TS --> LT["lint"]
    LT --> UT["Testes unitários<br/>Vitest"]
    UT --> BD["npm run build"]
    BD --> E2E["Testes ponta a ponta<br/>Playwright + axe<br/>API e banco de teste"]
    BD --> PUB["npm start<br/>ou hospedagem Node.js 20.9+"]
    PUB --> ENV["Variáveis de ambiente:<br/>API_URL_INTERNA<br/>NEXT_PUBLIC_*"]
```

`npm run verificar` executa `typecheck`, `lint`, os testes unitários e o `build`, em sequência.