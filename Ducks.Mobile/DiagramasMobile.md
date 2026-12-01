# DiagramasMobile — diagramas do Ducks.Mobile

Diagramas em [Mermaid](https://mermaid.js.org) dos principais fluxos do app do aluno. Eles aparecem desenhados no GitHub e no VS Code (com a extensão Mermaid). Detalhes de cada fluxo em [`DocMobile.md`](DocMobile.md).

---

## 1. Arquitetura geral

```mermaid
flowchart LR
    subgraph Celular["Celular (Ducks.Mobile)"]
        Telas["Telas<br/>expo-router"] --> Comp["Componentes<br/>design system"]
        Telas --> Lib["Camada lib<br/>sessão · offline · validação"]
        Lib --> Http["Cliente HTTP<br/>requisitar()"]
        Lib --> Cofre[("Cofre seguro<br/>refresh token")]
        Lib --> Local[("AsyncStorage<br/>cache + fila")]
        Http --> Mem["Token JWT<br/>só na memória"]
    end
    Http -- "HTTPS + X-Client-Platform: mobile" --> API["Ducks.Api<br/>.NET 10 · Azure App Service"]
    API --> DB[("Azure SQL<br/>ducks-db")]
    API --> IA["OpenAI<br/>Duck Bot"]
    Site["Site (Vercel)"] -- "mesma API" --> API
```

---

## 2. Provedores na raiz do app

```mermaid
flowchart TD
    A[SafeAreaProvider] --> B[ProvedorTema]
    B --> C[ProvedorSessao]
    C --> D["ProvedorResumo<br/>XP e notificações"]
    D --> E["ProvedorConquistas<br/>modal de conquista"]
    E --> F["Navegacao<br/>guarda de rotas + pilha"]
    F --> G["FaixasGlobais<br/>sem conexão · acordando · pendentes"]
```

---

## 3. Mapa de telas

```mermaid
flowchart TD
    Splash([Splash]) -->|"logado"| Inicio
    Splash -->|"anônimo"| Login

    subgraph Entrada["(auth)"]
        Login[Login] --> Esqueci[Esqueci a senha]
        Esqueci -. "link do e-mail" .-> Redefinir[Nova senha]
        Login --> Cad1["Cadastro<br/>passo 1"]
        Cad1 --> Cad2["Cadastro passo 2<br/>avatar · interesses · termos"]
        Cad2 --> Criada[Conta criada]
    end
    Criada --> Inicio
    Login --> Inicio

    subgraph Abas["Abas"]
        Inicio[Início]
        Cursos[Cursos]
        Desafios[Desafios]
        Perfil[Perfil]
    end

    Inicio --> Notif[Notificações]
    Inicio --> Simulados["Provas e simulados"]
    Cursos --> Curso[Detalhe do curso]
    Curso --> Mapa[Mapa da trilha]
    Mapa --> Aula[Aula]
    Aula --> Duck["Duck Bot<br/>(modal)"]
    Inicio --> Duck
    Simulados --> Gerar[Gerar prova]
    Simulados --> Sim[Simulado]
    Sim --> Prova["Atividade<br/>+ modal Sair"]
    Prova --> Resultado[Resultado]
    Perfil --> Conq[Conquistas]
    Perfil --> Desemp[Meu desempenho]
    Perfil --> Edit[Editar perfil]
    Perfil --> Senha[Trocar senha]
    Perfil --> Priv["Privacidade e dados"]
    Priv --> Desat[Desativar conta]
```

---

## 4. Login e restauração da sessão

```mermaid
sequenceDiagram
    autonumber
    actor A as Aluno
    participant App as App
    participant Est as sessaoEstado
    participant Cofre as Cofre seguro
    participant API as Ducks.Api

    Note over App: Ao abrir o app
    App->>Cofre: ler refresh token e dados da conta
    alt nada guardado
        App-->>A: vai ao Login (anônimo)
    else tem refresh guardado
        App->>API: POST /api/auth/refresh {refreshToken}
        alt 200 e papel Estudante
            API-->>App: token + novo refreshToken
            App->>Est: aplicar (token em memória)
            App->>Cofre: gravar novo refresh
            App-->>A: vai ao Início (logado)
        else 400/401 (vencido ou revogado)
            App->>Cofre: limpar
            App-->>A: vai ao Login
        else sem internet
            App-->>A: Início com dados guardados (modo offline)
        end
    end

    Note over A,API: Login manual
    A->>App: e-mail e senha
    App->>API: POST /api/auth/login (X-Client-Platform: mobile)
    API-->>App: token + refreshToken + usuário
    alt papel Estudante
        App->>Est: aplicar
        App->>Cofre: gravar refresh e usuário
        App-->>A: Início
    else outro papel
        App->>API: POST /api/auth/logout {refreshToken}
        App-->>A: "Esta área é só para alunos"
    end
```

---

## 5. Cliente HTTP: renovação do token e retentativas

```mermaid
flowchart TD
    Inicio(["requisitar(caminho)"]) --> Aut{"Rota<br/>autenticada?"}
    Aut -- sim --> Exp{"Sem token ou<br/>vence em menos de 60 s?"}
    Exp -- sim --> Ren["renovarSessao()<br/>uma só renovação compartilhada"]
    Exp -- não --> Env
    Ren --> Env
    Aut -- não --> Env["enviar(): timeout de 15 s"]

    Env --> St{"Status"}
    St -- "500 · 502 · 503 · 504<br/>ou tempo esgotado" --> Rep{"Tentativas<br/>restantes?<br/>(até 2)"}
    Rep -- sim --> Esp["faixa 'Acordando o servidor…'<br/>espera 2 s"] --> Env
    Rep -- não --> Err
    St -- 401 --> Ren2["renovarSessao()"]
    Ren2 -- ok --> Env2["repete a chamada uma vez"] --> St2{"Ainda 401?"}
    Ren2 -- falhou --> Sair
    St2 -- sim --> Sair["limpar sessão<br/>voltar ao Login"]
    St2 -- não --> Ok
    St -- "2xx" --> Ok(["devolve os dados"])
    St -- "4xx · 429 · 5xx final" --> Err(["ApiError<br/>com texto em português"])
```

```mermaid
stateDiagram-v2
    [*] --> carregando
    carregando --> logado: refresh silencioso ok
    carregando --> anonimo: sem refresh, vencido ou revogado
    carregando --> logado: sem internet, com dados guardados
    anonimo --> logado: login ou cadastro (papel Estudante)
    logado --> logado: token renovado (a cada ~15 min)
    logado --> anonimo: sair
    logado --> anonimo: refresh recusado ou 401 após renovar
    logado --> anonimo: trocar senha ou desativar conta
```

---

## 6. Modo offline

```mermaid
flowchart TD
    Acao(["Aluno: concluir aula<br/>ou responder questão"]) --> On{"Online?"}
    On -- sim --> Api["Chama a API"] --> Fim(["Pronto"])
    On -- não --> Fila[("Fila no aparelho<br/>por usuário")]
    Fila --> UI["Tela já mostra como feito<br/>faixa com itens pendentes"]
    Net(["Internet volta<br/>ou 'Sincronizar agora'"]) --> Sinc["sincronizar()"]
    Fila --> Sinc
    Sinc --> Item{"Resultado<br/>de cada item"}
    Item -- "sucesso ou 409" --> Feito["remove da fila"]
    Item -- "outro 4xx" --> Desc["descarta"]
    Item -- "sem rede · 401 · 429 · 5xx" --> Guarda["mantém este e os próximos"]
    Feito --> Rec["telas recarregam<br/>XP e progresso"]
    Desc --> Rec
```

```mermaid
sequenceDiagram
    autonumber
    participant T as Tela
    participant C as comCache()
    participant API as Ducks.Api
    participant L as AsyncStorage

    T->>C: consulta(chave)
    C->>API: GET
    alt online
        API-->>C: dados
        C->>L: gravar cópia (por usuário)
        C-->>T: dados (doCache = false)
    else sem conexão
        C->>L: ler última cópia
        L-->>C: cópia
        C-->>T: dados (doCache = true) + aviso "cópia salva"
    end
```

---

## 7. Aluno: do curso à aula

```mermaid
sequenceDiagram
    autonumber
    actor A as Aluno
    participant App as App
    participant API as Ducks.Api

    A->>App: abre Cursos
    App->>API: GET trilhas, matriculas, materias
    API-->>App: lista de cursos
    A->>App: toca em um curso e em "Matricular"
    App->>API: POST trilhas/{id}/matricula
    API-->>App: matrícula (EM_ANDAMENTO)
    A->>App: abre o mapa da trilha
    App->>API: GET trilhas/{id} e trilhas/{id}/progresso
    API-->>App: módulos, aulas e % concluído
    A->>App: abre uma aula
    App->>API: GET aulas/{id}
    API-->>App: título, conteúdo e mídia
    A->>App: "Concluir aula"
    App->>API: POST aulas/{id}/concluir
    API-->>App: XP ganho
    App->>API: GET /api/conta/conquistas
    API-->>App: conquistas do aluno
    opt surgiu conquista nova
        App-->>A: modal "Conquista desbloqueada"
    end
```

---

## 8. Simulado e atividade

```mermaid
sequenceDiagram
    autonumber
    actor A as Aluno
    participant App as App
    participant API as Ducks.Api

    A->>App: escolhe um simulado
    App->>API: GET simulados/{id}
    API-->>App: regras, tentativas restantes, tentativa em andamento?
    A->>App: "Iniciar" (ou "Continuar")
    App->>API: POST simulados/{id}/tentativas
    API-->>App: tentativa com questões e prazo
    loop a cada alternativa escolhida
        A->>App: marca a resposta
        App->>API: PUT tentativas/{id}/respostas (debounce)
        Note over App,API: sem internet, a resposta vai para a fila
    end
    alt aluno finaliza ou o tempo do servidor acaba
        App->>API: POST tentativas/{id}/finalizar
        API-->>App: nota, aprovado, XP e explicações
        App-->>A: tela de resultado
        App->>API: GET /api/conta/conquistas
    else aluno tenta voltar
        App-->>A: modal "Sair da atividade? Seu progresso fica salvo"
    end
```

```mermaid
stateDiagram-v2
    [*] --> SemTentativa
    SemTentativa --> EmAndamento: POST simulados/{id}/tentativas
    EmAndamento --> EmAndamento: PUT respostas
    EmAndamento --> EmAndamento: sair e voltar (retoma)
    EmAndamento --> Concluida: POST finalizar
    EmAndamento --> Concluida: tempo esgotado
    Concluida --> [*]
    Concluida --> SemTentativa: nova tentativa (se houver restantes)
```

---

## 9. Detecção de conquista nova

```mermaid
flowchart TD
    A(["Depois de concluir aula,<br/>finalizar simulado"]) --> B["GET /api/conta/conquistas"]
    B --> C["Filtra as que têm conquistadaEm"]
    C --> D[("IDs já vistos<br/>por usuário")]
    D --> E{"Já havia<br/>registro?"}
    E -- "não (primeira vez no aparelho)" --> F["só registra os IDs"]
    E -- sim --> G["novas = ganhas − vistas"]
    G --> H{"Tem nova?"}
    H -- sim --> I["fila de modais<br/>'Conquista desbloqueada'"]
    H -- não --> J(["nada a mostrar"])
    I --> K["grava IDs vistos"]
    F --> K
    J --> K
    Desafio(["Concluir desafio"]) -. "a API já devolve o nome da medalha" .-> I
```

---

## 10. Notificações montadas no app

```mermaid
flowchart LR
    T(["A cada 60 s com o app aberto,<br/>ao voltar para o app<br/>e após sincronizar a fila"]) --> P{"Promise.allSettled"}
    P --> A["tentativas EM_ANDAMENTO"]
    P --> B["desafios disponíveis"]
    P --> C["desafios participando"]
    A --> N1["'Prova em andamento'"]
    B --> N2["'Desafios disponíveis'"]
    C --> N3["'Desafio pronto para concluir'"]
    N1 & N2 & N3 --> Sino["Sino do cabeçalho<br/>contador de não lidas"]
```

---

## 11. Cadastro em dois passos

```mermaid
sequenceDiagram
    autonumber
    actor A as Aluno
    participant P1 as Passo 1
    participant R as rascunhoCadastro
    participant P2 as Passo 2
    participant API as Ducks.Api

    A->>P1: nome, e-mail, senha e confirmação
    P1->>P1: valida (nome 3–100, senha 8–128, força)
    P1->>R: guarda o rascunho (na memória)
    A->>P2: avatar, interesses e aceite dos termos
    P2->>API: POST /api/auth/registrar {nomeUsuario, email, senha}
    API-->>P2: token + refreshToken
    P2->>P2: aplica a sessão (só Estudante)
    P2->>API: GET materias (já logado)
    P2-->>A: tela "Conta criada" → Início
    Note over P2: avatar e interesses ficam só no aparelho
```

---

## 12. Build e distribuição do APK

```mermaid
flowchart LR
    Dev["Código em<br/>C:\dev\Ducks.Mobile"] --> Login["eas-cli login<br/>conta Expo"]
    Login --> Build["eas build -p android<br/>--profile preview"]
    Build --> Nuvem["Fila e build<br/>na nuvem da Expo"]
    Nuvem --> Apk[("Arquivo .apk")]
    Apk --> Link["Link e QR code<br/>da Expo"]
    Apk --> Rel["Release no GitHub<br/>com o .apk anexado"]
    Link --> Cel["Instalar no Android<br/>(fontes desconhecidas)"]
    Rel --> Cel
    Build -. "profile production" .-> Aab[("AAB")] -.-> Play["Google Play<br/>(conta paga)"]
```