# Ducks Desktop Admin: Diagramas e Fluxogramas

Índice:

1. [Arquitetura em camadas](#1-arquitetura-em-camadas)
2. [Dependências entre projetos](#2-dependências-entre-projetos)
3. [Injeção de dependência](#3-injeção-de-dependência)
4. [Inicialização e fluxo de janelas](#4-inicialização-e-fluxo-de-janelas)
5. [Navegação entre módulos](#5-navegação-entre-módulos)
6. [Login (sequência)](#6-login-sequência)
7. [Requisição HTTP com renovação de token](#7-requisição-http-com-renovação-de-token)
8. [Tratamento de erros](#8-tratamento-de-erros)
9. [Padrão MVVM de uma tela](#9-padrão-mvvm-de-uma-tela)
10. [Classes principais](#10-classes-principais)
11. [Mapa de módulos e rotas da API](#11-mapa-de-módulos-e-rotas-da-api)
12. [Fluxos de negócio](#12-fluxos-de-negócio)
13. [Fluxo de diagnóstico de erro 500](#13-fluxo-de-diagnóstico-de-erro-500)

---

## 1. Arquitetura em camadas

```mermaid
flowchart TB
    subgraph UI["Ducks.Desktop.UI (WPF, net10.0-windows)"]
        V["Views XAML + DataTemplates"]
        T["Theme.xaml / Converters / StatusBanner"]
        D["DialogService"]
        A["App.xaml.cs (Host, DI, HttpClient)"]
    end
    subgraph APP["Ducks.Desktop.Application (net10.0)"]
        VM["ViewModels (CommunityToolkit.Mvvm)"]
        S["Services de API"]
        H["ApiClient / ApiErrorParser / ApiRoutes"]
    end
    subgraph CORE["Ducks.Desktop.Core (net10.0)"]
        M["DTOs e modelos"]
    end
    API[("Ducks.Api (Azure ou localhost)")]
    DB[("Azure SQL ducks-db")]

    V -- "Binding / Commands" --> VM
    VM --> S
    S --> H
    VM --> M
    S --> M
    H -- "HTTPS + JWT" --> API
    API --> DB
    D -. "IDialogService" .-> VM
```

## 2. Dependências entre projetos

```mermaid
flowchart LR
    UI["Ducks.Desktop.UI"] --> APP["Ducks.Desktop.Application"]
    APP --> CORE["Ducks.Desktop.Core"]
    TESTS["Ducks.Desktop.Tests"] --> APP
    TESTS --> CORE
```

## 3. Injeção de dependência

```mermaid
flowchart TB
    HOST["Host (Microsoft.Extensions.Hosting)"]
    HOST --> HC["HttpClient nomeado: DucksApi\nBaseAddress, Timeout 30s, TLS 1.2"]
    HOST --> SING["Singletons"]
    HOST --> TRANS["Transients"]

    SING --> S1["IAuthApiService"]
    SING --> S2["IApiClient"]
    SING --> S3["IMetrics / IAudit / ISettings / IAiAutomation"]
    SING --> S4["IUserAdmin / IRole"]
    SING --> S5["IGamification / IContent / IContentManagement"]
    SING --> S6["IAssessment / IXp / IModeration"]
    SING --> S7["IDialogService"]

    TRANS --> T1["MainViewModel + MainWindow"]
    TRANS --> T2["14 ViewModels de módulo"]
    T2 -.->|"resolvidos por NavegarAsync"| T1
```

## 4. Inicialização e fluxo de janelas

```mermaid
flowchart TD
    A([Início do app]) --> B["OnStartup: registra handlers globais de exceção"]
    B --> C["Host.StartAsync"]
    C -->|falha| X["Mostra alerta e Shutdown"]
    C -->|ok| D["MostrarLogin"]
    D --> E["LoginView"]
    E -->|"login válido"| F["AbrirJanelaPrincipal"]
    F --> G["MainWindow aberta; LoginView fechada"]
    G -->|"Sair confirmado"| H["LogoutRequested"]
    G -->|"401 sem renovação"| I["SessionExpiredRequested + aviso"]
    H --> J["VoltarParaLogin"]
    I --> J
    J --> K["Abre novo login ANTES de fechar o painel"]
    K --> E
    G -->|"fecha a janela"| Z([OnExit: StopAsync 5s])
```

## 5. Navegação entre módulos

```mermaid
flowchart TD
    A["Clique no menu lateral"] --> B["Comando Navegar...Command"]
    B --> C["NavegarAsync&lt;TViewModel&gt;"]
    C --> D["GetRequiredService&lt;TViewModel&gt;"]
    D --> E["configurar(vm) opcional\nex.: FiltroTermo da busca global"]
    E --> F["Descarta ViewModel anterior (IDisposable)"]
    F --> G["Atualiza título, subtítulo, ViewModelAtual, ModuloAtivo"]
    G --> H["DataTemplate escolhe a View"]
    H --> I["vm.InitializeAsync()"]
    I --> J["RunAsync carrega dados da API"]
    C -->|"exceção"| K["DialogService: aviso de navegação"]
    K --> L["Painel continua estável"]
```

## 6. Login (sequência)

```mermaid
sequenceDiagram
    actor U as Administrador
    participant LV as LoginView / LoginViewModel
    participant AS as AuthApiService
    participant API as Ducks.Api

    U->>LV: e-mail e senha
    LV->>AS: LoginAsync(email, senha)
    AS->>API: POST api/auth/login {Email, Senha}
    alt 200 OK
        API-->>AS: token, refreshToken, nomeUsuario, usuarioID
        AS->>AS: guarda tudo apenas em memória
        AS-->>LV: AuthResponseDto
        LV->>U: abre MainWindow
    else 400/401
        API-->>AS: erro
        AS-->>LV: "E-mail ou senha inválidos."
    else 403 / 429 / 5xx / rede / timeout
        AS-->>LV: mensagem específica
    end
```

## 7. Requisição HTTP com renovação de token

```mermaid
sequenceDiagram
    participant VM as ViewModel
    participant AC as ApiClient
    participant AS as AuthApiService
    participant API as Ducks.Api

    VM->>AC: GetAsync / PostAsync / PutAsync / DeleteAsync
    AC->>API: request + Authorization: Bearer token
    alt 2xx
        API-->>AC: resposta
        AC-->>VM: DTO (ou default se 204)
    else 401 na 1a tentativa
        API-->>AC: 401
        AC->>AS: TryRefreshAsync (lock)
        AS->>API: POST api/auth/refresh
        alt renovou
            API-->>AS: novo token
            AC->>API: repete a requisição
            API-->>AC: resposta
            AC-->>VM: DTO
        else falhou
            AC->>AS: NotifySessionExpired
            AS-->>VM: evento SessionExpired, volta ao login
        end
    else outro erro HTTP
        API-->>AC: 4xx/5xx
        AC-->>VM: ApiException (via ApiErrorParser)
    end
```

## 8. Tratamento de erros

```mermaid
flowchart TD
    A["Chamada à API"] --> B{"Resultado"}
    B -->|"HttpRequestException"| C["ApiException Network"]
    B -->|"Timeout"| D["ApiException Timeout"]
    B -->|"HTTP de erro"| E["ApiErrorParser.FromResponse"]
    B -->|"JSON inválido"| F["ApiException Unknown: versões diferentes"]
    E --> G{"Status"}
    G -->|"400, 422, 409"| H["Validation"]
    G -->|"401"| I["Unauthorized"]
    G -->|"403"| J["Forbidden"]
    G -->|"404"| K["NotFound"]
    G -->|"429, 503, 5xx"| L["Server (+ traceId no 5xx)"]
    G -->|"demais"| M["Unknown"]
    C --> N["RunAsync captura ApiException"]
    D --> N
    F --> N
    H --> N
    I --> N
    J --> N
    K --> N
    L --> N
    M --> N
    N --> O["SetStatus(mensagem, erro)"]
    O --> P["StatusBanner exibe a mensagem"]
    B -->|"exceção não tratada"| Q["App: alerta global, painel continua aberto"]
```

## 9. Padrão MVVM de uma tela

```mermaid
sequenceDiagram
    actor U as Usuário
    participant V as View (XAML)
    participant VM as ViewModel
    participant S as Service
    participant AC as ApiClient

    U->>V: clica em um botão
    V->>VM: Command (RelayCommand)
    VM->>VM: valida entrada
    VM->>VM: RunAsync(ação)
    VM->>S: chamada de serviço
    S->>AC: requisição tipada
    AC-->>S: DTO ou ApiException
    S-->>VM: resultado
    VM->>VM: atualiza ObservableProperty / coleções
    VM-->>V: PropertyChanged
    V-->>U: tela atualizada + StatusBanner
```

## 10. Classes principais

```mermaid
classDiagram
    class ObservableObject
    class ViewModelBase {
        +bool IsLoading
        +string StatusMessage
        +bool HasError
        +InitializeAsync() Task
        #SetStatus(msg, isError)
        #RunAsync(action, loading, success) Task~bool~
    }
    class MainViewModel {
        +object ViewModelAtual
        +string ModuloAtivo
        +string TermoBusca
        +event LogoutRequested
        +event SessionExpiredRequested
        +NavegarAsync~T~() Task
    }
    class IApiClient {
        <<interface>>
        +GetAsync~T~()
        +PostAsync()
        +PutAsync()
        +DeleteAsync()
    }
    class ApiClient
    class IAuthApiService {
        <<interface>>
        +CurrentToken
        +LoginAsync()
        +TryRefreshAsync()
        +NotifySessionExpired()
        +Logout()
    }
    class AuthApiService
    class ApiException {
        +ApiErrorKind Kind
        +HttpStatusCode? StatusCode
    }
    class ApiErrorParser {
        +FromResponse()
        +ExtractMessage()
        +ExtractTraceId()
    }

    ObservableObject <|-- ViewModelBase
    ObservableObject <|-- MainViewModel
    ViewModelBase <|-- MetricsDashboardViewModel
    ViewModelBase <|-- UserManagementViewModel
    ViewModelBase <|-- RoleManagementViewModel
    ViewModelBase <|-- CoursesAndTrailsViewModel
    ViewModelBase <|-- ContentStructureViewModel
    ViewModelBase <|-- QuestionBankViewModel
    ViewModelBase <|-- SimuladosViewModel
    ViewModelBase <|-- XpAdjustmentViewModel
    ViewModelBase <|-- GamificationManagementViewModel
    ViewModelBase <|-- ModerationViewModel
    ViewModelBase <|-- AiAutomationViewModel
    ViewModelBase <|-- AuditLogsViewModel
    ViewModelBase <|-- PlatformSettingsViewModel
    IApiClient <|.. ApiClient
    IAuthApiService <|.. AuthApiService
    ApiClient --> IAuthApiService
    ApiClient ..> ApiErrorParser
    ApiErrorParser ..> ApiException
    MainViewModel --> IAuthApiService
    MainViewModel ..> ViewModelBase : navega
```

## 11. Mapa de módulos e rotas da API

```mermaid
flowchart LR
    MENU(["Menu lateral"])

    MENU --> M1["Visão Geral"] --> R1["GET api/admin/metrics/summary"]
    MENU --> M2["Usuários"] --> R2["api/admin/users"]
    MENU --> M3["Permissões"] --> R3["api/admin/roles + roles/assign"]
    MENU --> M4["Cursos e Trilhas"] --> R4["api/admin/content/trilhas"]
    MENU --> M5["Módulos e Aulas"] --> R5["content/trilhas/{id}/modulos, modulos/{id}/aulas"]
    MENU --> M6["Banco de Questões"] --> R6["api/admin/content/questoes"]
    MENU --> M7["Simulados"] --> R7["api/admin/content/simulados"]
    MENU --> M8["Ajuste de XP"] --> R8["POST api/educacional/xp/adicionar"]
    MENU --> M9["XP e Medalhas"] --> R9["api/admin/gamification/badges, challenges"]
    MENU --> M10["Moderação"] --> R10["api/moderacao/* + hubs/moderation"]
    MENU --> M11["Assistente de IA"] --> R11["POST api/admin/ai/automate"]
    MENU --> M12["Auditoria"] --> R12["GET api/admin/audit/logs"]
    MENU --> M13["Parâmetros"] --> R13["api/admin/settings"]
```

## 12. Fluxos de negócio

### 12.1 Ciclo de vida do conteúdo (status)

```mermaid
stateDiagram-v2
    [*] --> RASCUNHO: criado no Desktop
    RASCUNHO --> PENDENTE: enviar-revisao
    PENDENTE --> APROVADO: moderador aprova
    PENDENTE --> REJEITADO: rejeita (justificativa)
    APROVADO --> REMOVIDO: remover (justificativa)
    REMOVIDO --> [*]
```

> Os valores de status aceitos pelo banco para trilhas e aulas são `RASCUNHO`, `PENDENTE`, `APROVADO`, `REJEITADO` e `REMOVIDO`. As transições exatas são regra do servidor; o desktop só dispara `enviar-revisao` e as ações de moderação.

### 12.2 Moderação

```mermaid
flowchart TD
    A["Abre Fila de Moderação"] --> B["GET pendentes + histórico"]
    B --> C["TryStartRealtimeAsync (SignalR)"]
    C -->|"conectou"| D["Novos itens entram na fila ao vivo"]
    C -->|"falhou"| E["Segue sem tempo real"]
    D --> F["Seleciona item"]
    E --> F
    F --> G{"Ação"}
    G -->|"Aprovar"| H["Comentário opcional"] --> K["POST /{tipo}/{id}/aprovar"]
    G -->|"Rejeitar"| I["Prompt de justificativa obrigatória"] --> L["POST /{tipo}/{id}/rejeitar"]
    G -->|"Remover"| J["Prompt de justificativa obrigatória"] --> M["POST /{tipo}/{id}/remover"]
    K --> N["Atualiza fila e histórico"]
    L --> N
    M --> N
```

### 12.3 Bloqueio de usuário

```mermaid
flowchart TD
    A["Usuários: busca e paginação"] --> B["Seleciona usuário"]
    B --> C["Bloquear / Desbloquear"]
    C --> D{"Confirma?"}
    D -->|"não"| A
    D -->|"sim"| E["PUT api/admin/users/{id}/block?block="]
    E -->|"sucesso"| F["Atualiza lista e mostra sucesso"]
    E -->|"ApiException"| G["Banner de erro"]
```

### 12.4 Atribuição de papel

```mermaid
sequenceDiagram
    actor A as Administrador
    participant VM as RoleManagementViewModel
    participant API as Ducks.Api
    participant DB as Azure SQL

    A->>VM: seleciona usuário e papel, confirma
    VM->>API: POST api/admin/roles/assign
    API->>DB: BEGIN TRANSACTION
    API->>DB: DELETE + INSERT em UsuarioPapeis
    API->>DB: INSERT LogsAuditoria (PAPEL_ATRIBUIDO)
    alt tudo certo
        API->>DB: COMMIT
        API-->>VM: 200
        VM-->>A: sucesso
    else falha (ex.: auditoria)
        API->>DB: ROLLBACK
        API-->>VM: 500 + traceId
        VM-->>A: erro com identificador da ocorrência
    end
```

### 12.5 Estrutura de conteúdo: reordenação

```mermaid
flowchart TD
    A["Seleciona trilha"] --> B["Lista módulos"]
    B --> C["Seleciona módulo"]
    C --> D["Lista aulas"]
    B --> E["Subir / Descer módulo"]
    D --> F["Subir / Descer aula"]
    E --> G["ReordenarIds: troca posições na lista de IDs"]
    F --> G
    G --> H["PUT .../ordem com lista completa de IDs"]
    H --> I["Servidor define IndiceOrdem 1..N"]
    I --> J["Recarrega a lista"]
```

### 12.6 Banco de questões: salvar

```mermaid
flowchart TD
    A["Preenche enunciado, tipo, dificuldade, peso, alternativas"] --> B{"Enunciado preenchido?"}
    B -->|"não"| X["Erro de validação"]
    B -->|"sim"| C{"2 a 6 alternativas e ao menos uma correta?"}
    C -->|"não"| X
    C -->|"sim"| D{"Editando?"}
    D -->|"sim"| E["PUT questões/{id}"]
    D -->|"não"| F["POST questões"]
    E --> G["Recarrega a página atual"]
    F --> G
    X --> H["StatusBanner com a mensagem"]
```

### 12.7 Simulados: definir ou sortear questões

```mermaid
flowchart TD
    A["Seleciona simulado"] --> B{"Como definir as questões?"}
    B -->|"Manual"| C["Informa IDs separados por vírgula"]
    C --> D["ParseIds"]
    D -->|"inválido"| X["Erro de validação"]
    D -->|"ok"| E["PUT simulados/{id}/questoes com QuestaoIds"]
    B -->|"Sorteio"| F["Quantidade, dificuldade, tag, assunto, trilha, módulo, substituir atuais"]
    F --> G["ValidarSorteio"]
    G -->|"inválido"| X
    G -->|"ok"| H["POST simulados/{id}/questoes/sortear"]
    E --> I["Atualiza a lista de questões do simulado"]
    H --> I
```

### 12.8 Ajuste de XP

```mermaid
flowchart TD
    A["Informa usuário, quantidade, motivo"] --> B{"Validar"}
    B -->|"usuário < 1, quantidade fora de ±10000 ou motivo fora de 3 a 250 caracteres"| X["Erro de validação"]
    B -->|"ok"| C["Confirmação: 'Aplicar X XP ao usuário N?'"]
    C -->|"não"| A
    C -->|"sim"| D["POST api/educacional/xp/adicionar"]
    D -->|"sucesso"| E["Mensagem de sucesso, limpa o formulário"]
    D -->|"ApiException"| F["Banner de erro"]
```

## 13. Fluxo de diagnóstico de erro 500

```mermaid
flowchart TD
    A["Tela mostra: 'erro inesperado ... (ocorrência: ID)'"] --> B["Copie o ID (traceId)"]
    B --> C["Azure: App Service, Log stream ou Application Insights"]
    C --> D["Busque o traceId e leia a exceção"]
    D --> E{"Mensagem da exceção"}
    E -->|"Invalid column name"| F["Divergência entre entidade EF e coluna do banco\nAjuste o banco (coluna calculada) ou o mapeamento no DbContext"]
    E -->|"Invalid object name"| G["Tabela inexistente: criar a tabela no Azure SQL"]
    E -->|"Login failed / timeout SQL"| H["Conexão do App Service com o banco:\nstring de conexão, firewall, banco serverless pausado"]
    E -->|"Outra"| I["Enviar a exceção para análise"]
    F --> J["Repetir a ação no app"]
    G --> J
    H --> J
```