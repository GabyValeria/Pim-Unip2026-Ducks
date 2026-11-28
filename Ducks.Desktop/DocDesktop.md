# Ducks Desktop Admin: Documentação Técnica

## 1. Visão geral

Cliente desktop WPF (.NET 10) para o painel administrativo da Plataforma Educacional Ducks. Toda regra de negócio fica na **Ducks.Api**; o desktop valida entradas, chama a API e apresenta o resultado. O acesso exige papel **Administrador** (política `AdminOnly` na API).

## 2. Arquitetura

Três projetos de produção e um de testes. A dependência aponta sempre para dentro: `UI → Application → Core`.

| Projeto | Responsabilidade | Destino |
|---|---|---|
| `Ducks.Desktop.Core` | DTOs e modelos que espelham os contratos da API | `net10.0` |
| `Ducks.Desktop.Application` | ViewModels, interfaces e serviços de API, cliente HTTP, rotas, parser de erros | `net10.0` |
| `Ducks.Desktop.UI` | Views XAML, estilos, conversores, `DialogService`, bootstrap e DI | `net10.0-windows` |
| `Ducks.Desktop.Tests` | xUnit + Moq | `net10.0` |

Pacotes principais: `CommunityToolkit.Mvvm 8.4.2`, `Microsoft.Extensions.Http`, `Microsoft.Extensions.Hosting`, `Microsoft.AspNetCore.SignalR.Client`.

### 2.1 Inicialização (`App.xaml.cs`)

1. Monta o host com DI: `HttpClient` nomeado `DucksApi` (base address, timeout de 30 s, TLS 1.2), serviços como singletons, ViewModels e `MainWindow` como transients.
2. Registra tratamento global de exceções (`DispatcherUnhandledException`, `AppDomain`, `TaskScheduler`). Erros viram mensagem ao usuário e o painel continua aberto.
3. Abre `LoginView`. No sucesso, abre `MainWindow` e fecha o login.
4. `LogoutRequested` e `SessionExpiredRequested` reabrem o login antes de fechar o painel (para não encerrar o app).

### 2.2 Navegação

`MainViewModel.NavegarAsync<TViewModel>` resolve o ViewModel no container, descarta o anterior (`IDisposable`), atualiza título e subtítulo, define `ViewModelAtual` e chama `InitializeAsync()`. A view correspondente é escolhida por `DataTemplate` em `MainWindow.xaml`. Falhas de resolução ou inicialização aparecem em diálogo e o painel segue estável.

### 2.3 ViewModelBase

Classe base de todos os módulos:

- `IsLoading`, `StatusMessage`, `HasError`
- `InitializeAsync()`: carga inicial chamada pela navegação (nada de chamada de API no construtor)
- `RunAsync(action, loading?, success?)`: executa a ação com indicador de carregamento e converte `ApiException`, cancelamento e exceções inesperadas em mensagem de status

Comandos usam `[RelayCommand]`. O sufixo `Async` é removido do nome gerado (`SalvarModuloAsync` vira `SalvarModuloCommand`).

## 3. Camada HTTP

### 3.1 `IApiClient` / `ApiClient`

Métodos: `GetAsync<T>`, `PostAsync` (com e sem retorno), `PutAsync` (com e sem retorno), `DeleteAsync`.

Comportamento de cada requisição:

1. Cria o `HttpClient` nomeado pela factory.
2. Serializa o corpo em JSON (`JsonSerializerDefaults.Web`) e adiciona `Authorization: Bearer <token>`.
3. Em **401**, tenta **uma** renovação (`TryRefreshAsync`) e repete a chamada. Se falhar, notifica sessão expirada.
4. Em erro HTTP, delega a `ApiErrorParser` e lança `ApiException`.
5. Falha de rede e timeout viram `ApiException` (`Network` e `Timeout`).
6. Corpo vazio ou 204 retorna `default`. JSON inválido vira `ApiException` pedindo para conferir a versão do Desktop e da API.

### 3.2 `ApiErrorParser` e `ApiException`

Traduz o corpo de erro (string simples, `ProblemDetails` ou `{ message }`) em mensagem amigável em português.

| HTTP | `ApiErrorKind` | Observação |
|---|---|---|
| 400, 422, 409 | `Validation` | Usa a mensagem da API, se houver |
| 401 | `Unauthorized` | "Sua sessão expirou" |
| 403 | `Forbidden` | Sem permissão |
| 404 | `NotFound` | |
| 429, 503, ≥500 | `Server` | Em 5xx anexa `(ocorrência: <traceId>)` quando o corpo traz `traceId`, `correlationId`, `identificador` ou `requestId` |
| demais | `Unknown` | |

O identificador de ocorrência permite localizar a exceção real no Log stream do App Service da API.

### 3.3 Autenticação (`AuthApiService`)

- Login em `POST api/auth/login` com `{ Email, Senha }`. Guarda token JWT, refresh token, nome e id do usuário **somente em memória**.
- `TryRefreshAsync` usa `POST api/auth/refresh` protegido por `SemaphoreSlim`. Se outra requisição já renovou enquanto esperava o lock, reaproveita o token novo.
- `NotifySessionExpired` faz logout e dispara o evento `SessionExpired` (ignorado se não houver sessão, para evitar avisos repetidos).
- Mensagens de login tratam 401/400, 403, 429, 5xx, rede e timeout.

### 3.4 Rotas (`ApiRoutes`)

Todas as rotas ficam centralizadas em `ApiRoutes.cs` e são cobertas por `ApiRoutesTests`.

| Área | Rotas |
|---|---|
| Auth | `api/auth/login`, `api/auth/refresh` |
| Usuários | `GET api/admin/users?page&pageSize&search`, `PUT api/admin/users/{id}/block?block=` |
| Papéis | `GET api/admin/roles`, `POST api/admin/roles/assign` |
| Métricas | `GET api/admin/metrics/summary` |
| Auditoria | `GET api/admin/audit/logs` |
| Configurações | `GET/PUT api/admin/settings` |
| IA | `POST api/admin/ai/automate` |
| Gamificação | `api/admin/gamification/badges`, `.../challenges`, `.../users/{id}/badges` |
| Trilhas | `api/admin/content/trilhas` (+ `/{id}`, `/{id}/enviar-revisao`) |
| Módulos | `api/admin/content/trilhas/{id}/modulos` (+ `/ordem`), `api/admin/content/modulos/{id}` (+ `/enviar-revisao`) |
| Aulas | `api/admin/content/modulos/{id}/aulas` (+ `/ordem`), `api/admin/content/aulas/{id}` (+ `/enviar-revisao`) |
| Questões | `api/admin/content/questoes` (+ filtros `busca`, `status`, `dificuldade`) |
| Simulados | `api/admin/content/simulados` (+ `/questoes`, `/questoes/sortear`, `/enviar-revisao`) |
| XP | `POST api/educacional/xp/adicionar` |
| Moderação | `api/moderacao/pendentes`, `/historico`, `/{tipo}/{id}/aprovar|rejeitar|remover` |
| Tempo real | Hub SignalR `hubs/moderation` (opcional) |

Listas paginadas da API chegam como `{ page, pageSize, total, items }` e são lidas em `PagedResult<T>`.

> Verbos usados pelo desktop: `PUT` para bloqueio, edição, reordenação, configurações e definição manual de questões do simulado; `POST` para criação, atribuição de papel, sorteio, envio para revisão e ações de moderação. Em caso de dúvida, `ApiRoutes.cs` e `Services/*.cs` são a fonte de verdade.

## 4. Camada de serviços

Cada área tem uma interface em `Application/Interfaces` e uma implementação em `Application/Services`, injetadas nos ViewModels. Isso permite mock com Moq nos testes.

| Interface | Implementação | Escopo |
|---|---|---|
| `IAuthApiService` | `AuthApiService` | Login, refresh, sessão |
| `IMetricsApiService` | `MetricsApiService` | Resumo de métricas |
| `IUserAdminApiService`, `IRoleApiService` | `UserAdminApiService`, `RoleApiService` | Usuários e papéis |
| `IAuditApiService`, `ISettingsApiService`, `IAiAutomationApiService` | `AdminSystemApiServices` | Auditoria, parâmetros, IA |
| `IGamificationApiService` | `GamificationApiService` | Medalhas e desafios |
| `IContentApiService` | `ContentApiService` | Trilhas |
| `IContentManagementApiService` | `ContentManagementApiService` | Módulos e aulas |
| `IAssessmentApiService` | `AssessmentApiService` | Questões e simulados |
| `IXpApiService` | `XpApiService` | Ajuste de XP |
| `IModerationApiService` | `ModerationApiService` (+ `ModerationItemParser`) | Fila, histórico, ações, SignalR |
| `IDialogService` | `DialogService` (UI) | Mensagem, confirmação e prompt de texto |

## 5. Módulos de tela

### 5.1 Usuários
Busca por termo (a busca do cabeçalho abre esta tela já filtrada), paginação, bloqueio e desbloqueio com confirmação.

### 5.2 Permissões
Lista de usuários e papéis; atribui um papel ao usuário selecionado. No servidor a troca de papel é uma transação (remove e insere), seguida do registro de auditoria.

### 5.3 Cursos e Trilhas
Cria, edita (`TrilhaEmEdicaoId`, botão alterna entre Salvar e Atualizar, com Cancelar), exclui e envia para revisão.

### 5.4 Módulos e Aulas (`ContentStructureViewModel`)
Fluxo trilha → módulos → aulas. CRUD em cada nível, reordenação para cima ou para baixo (envia a lista completa de IDs na nova ordem; o primeiro recebe `IndiceOrdem = 1`) e envio para revisão.

### 5.5 Banco de Questões (`QuestionBankViewModel`)
Filtros por busca, status e dificuldade, paginação, formulário com até 6 alternativas (`AlternativaForm`). Validação local: enunciado preenchido, de 2 a 6 alternativas, ao menos 1 marcada como correta, até 10 tags e, para verdadeiro ou falso, exatamente 2 alternativas. Questão nova nasce como RASCUNHO, e editar uma questão a devolve a RASCUNHO até nova revisão.

### 5.6 Simulados (`SimuladosViewModel`)
CRUD, definição manual de questões (lista de IDs separados por vírgula, interpretada por `ParseIds`) e **sorteio** com filtros (quantidade, dificuldade, tag, assunto, trilha, módulo, substituir atuais), validado em `ValidarSorteio`.

### 5.7 Ajuste de XP (`XpAdjustmentViewModel`)
Usuário ≥ 1, quantidade entre **−10000 e 10000** (diferente de zero) e motivo de 3 a 250 caracteres. Pede confirmação antes de aplicar.

### 5.8 XP e Medalhas
CRUD de medalhas (`BadgeForm`) e desafios (`ChallengeForm`) e consulta das medalhas de um usuário.

### 5.9 Moderação
Fila de pendentes e histórico. Aprovar aceita comentário opcional; **rejeitar e remover exigem justificativa** (prompt). Tenta conectar ao hub SignalR; se não conseguir, a tela funciona normalmente sem tempo real (`TempoRealAtivo = false`).

### 5.10 Visão Geral, Auditoria, Parâmetros, Assistente de IA
Métricas e gráfico, lista dos últimos logs, edição de chave/valor das configurações e envio de prompt administrativo à IA.

## 6. Interface

- Tema centralizado em `Styles/Theme.xaml` (barra lateral, cartões de métricas, gráfico de barras, botões e campos).
- Controle `StatusBanner` mostra mensagem de sucesso ou erro (`StatusMessage`/`HasError`) em todas as telas.
- Conversores em `Converters/Converters.cs`.
- `PromptMotivoWindow` coleta justificativas.

## 7. Tratamento de erros

| Camada | O que acontece |
|---|---|
| `ApiClient` | Rede, timeout, HTTP de erro e JSON inválido viram `ApiException` com mensagem amigável |
| `ViewModelBase.RunAsync` | `ApiException` vira banner de erro; erro inesperado vira "Ocorreu um erro inesperado: …" |
| `MainViewModel.NavegarAsync` | Falha ao abrir módulo mostra diálogo |
| `App` | Exceção global mostra alerta e mantém o painel aberto |
| Sessão | 401 sem renovação possível: aviso e retorno ao login |

## 8. Testes

### 8.1 Automáticos

```powershell
dotnet test Ducks.Desktop.Slnx
```

| Pasta | Foco |
|---|---|
| `Http/` | `ApiClient` (renovação em 401, erros), `ApiErrorParser` (inclui traceId), `ApiRoutes` |
| `Services/` | Roteamento dos serviços, autenticação, gestão de conteúdo, parser de moderação |
| `ViewModels/` | Login, métricas, navegação, usuários, papéis, gamificação, moderação, conteúdo, estrutura, questões, simulados, XP, configurações, IA, auditoria |
| `Models/` | Modelos e formulários |
| `TestSupport/` | `StubHttpHandler`, utilitários |

### 8.2 Roteiro manual

Pré-requisito: API no ar e conta Administrador.

| # | Passo | Resultado esperado |
|---|---|---|
| 1 | Login com credenciais válidas | Abre o painel com seu nome no cabeçalho |
| 2 | Login com senha errada | Mensagem "E-mail ou senha inválidos." |
| 3 | Visão Geral | Cartões de métricas e gráfico carregam |
| 4 | Usuários: buscar, bloquear, desbloquear | Lista filtra, ação pede confirmação e confirma |
| 5 | Permissões: atribuir papel | Mensagem de sucesso e papel atualizado |
| 6 | Trilhas: criar, editar, excluir | Lista atualiza a cada ação |
| 7 | Módulos e Aulas: criar, reordenar, enviar para revisão | Ordem persiste ao recarregar |
| 8 | Questões: salvar sem nenhuma alternativa correta | Bloqueado com "Marque pelo menos uma alternativa correta." |
| 9 | Simulados: sortear questões | Questões do simulado são atualizadas |
| 10 | Ajuste de XP: aplicar +50 com motivo | Pede confirmação e mostra sucesso |
| 11 | Moderação: rejeitar sem justificativa | Não permite; com justificativa, remove da fila |
| 12 | Auditoria | Mostra ações recentes (inclusive as acima) |
| 13 | Sair | Pede confirmação e volta ao login |
| 14 | Derrubar a API e tentar uma ação | Banner "Não foi possível conectar à API da Ducks…" |

## 9. Solução de problemas

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| "Não foi possível conectar" no login com Azure, mas a API responde no navegador | Negociação TLS padrão falha no Windows (`ProtocolVersion`) | Confirmar que o `HttpClient` em `App.xaml.cs` usa `SocketsHttpHandler` com `EnabledSslProtocols = Tls12` |
| Login funciona, mas toda ação mostra "Ocorreu um erro inesperado… (ocorrência: …)" | 500 na API. Toda escrita administrativa grava em `LogsAuditoria`, e a leitura de `audit/logs` também usa essa tabela | Procurar o `traceId` no Log stream do App Service. Se for `Invalid column name 'LogAuditoriaID'`, o banco tem `LogID` e o EF espera `LogAuditoriaID`: aplicar `ALTER TABLE dbo.LogsAuditoria ADD LogAuditoriaID AS LogID;` ou mapear `HasColumnName("LogID")` no `DbContext` da API |
| App abre e aponta para localhost mesmo com `DUCKS_API_URL` | Variável inválida (cai no padrão) ou definida depois de abrir o app | Usar URL absoluta com `https://` e abrir o app depois de definir a variável |
| Sessão expira logo após o login | Token expirado sem refresh token válido | Fazer login novamente. Conferir `api/auth/refresh` na API |
| Tela de moderação sem tempo real | Hub SignalR indisponível | Funciona sem tempo real. Use o comando Atualizar da tela |
| `dotnet test` não compila | Pacotes não restaurados ou SDK antigo | `dotnet restore` e conferir `dotnet --version` (10.x) |

## 10. Convenções para evoluir o projeto

1. **Nova rota:** adicionar em `ApiRoutes`, com teste em `ApiRoutesTests`.
2. **Novo DTO:** em `Core/Models`, com nomes e casing iguais ao contrato da API.
3. **Novo serviço:** interface em `Interfaces`, implementação em `Services`, registro como singleton em `App.xaml.cs`.
4. **Nova tela:** ViewModel herdando `ViewModelBase` (registrar como transient), view em `Views`, `DataTemplate` e item de menu em `MainWindow.xaml`, comando `Navegar…` em `MainViewModel`.
5. **Chamadas à API** sempre dentro de `RunAsync`. Nunca no construtor: use `InitializeAsync`.
6. **Escopo sensível:** o desktop não persiste token em disco.