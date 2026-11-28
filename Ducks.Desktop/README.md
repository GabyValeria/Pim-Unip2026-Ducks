# Ducks Desktop Admin

Aplicativo desktop (WPF, .NET 10) para administrar a **Plataforma Educacional Ducks**: usuários, papéis, conteúdo, avaliações, gamificação, moderação, auditoria e parâmetros globais. Ele consome a **Ducks.Api** e exige uma conta com papel **Administrador**.

## Módulos

| Menu | O que faz |
|---|---|
| Visão Geral | Métricas e gráfico da plataforma |
| Usuários | Busca paginada, bloqueio e desbloqueio |
| Permissões | Atribuição de papéis (Controle de Permissões) |
| Cursos e Trilhas | CRUD de trilhas e envio para revisão |
| Módulos e Aulas | Estrutura da trilha, CRUD e reordenação |
| Banco de Questões | Filtros, paginação, até 6 alternativas |
| Simulados | CRUD, definição manual ou sorteio de questões |
| Ajuste de XP | Concede ou remove XP com motivo registrado |
| XP e Medalhas | Medalhas e desafios |
| Moderação | Fila, histórico, aprovar, rejeitar e remover (com tempo real opcional) |
| Assistente de IA | Automação de tarefas administrativas |
| Auditoria | Últimos logs de ações administrativas |
| Parâmetros | Configurações globais |

## Requisitos

- Windows 10/11
- [.NET SDK 10](https://dotnet.microsoft.com/download)
- Ducks.Api acessível (local ou Azure)

## Como executar

```powershell
cd Ducks.Desktop
dotnet build Ducks.Desktop.slnx
dotnet run --project src/Ducks.Desktop.UI
```

## Testes

```powershell
dotnet test Ducks.Desktop.slnx
```

Stack de testes: xUnit + Moq. Cobrem HTTP (cliente, parser de erros, rotas), serviços e ViewModels. Não dependem de rede.

## Estrutura

```
Ducks.Desktop/
├── Ducks.Desktop.slnx
├── src/
│   ├── Ducks.Desktop.Core/          # DTOs e modelos (sem dependências)
│   ├── Ducks.Desktop.Application/   # ViewModels, serviços, cliente HTTP, rotas
│   └── Ducks.Desktop.UI/            # WPF: views, estilos, DI, diálogos
└── tests/Ducks.Desktop.Tests/       # xUnit + Moq
```

Padrões: MVVM com CommunityToolkit.Mvvm, injeção de dependência (`Microsoft.Extensions.Hosting`), `HttpClientFactory` com JWT e renovação automática de token.

## Documentação

- [DocDesktop.md](DocDesktop.md): arquitetura, módulos, tratamento de erros, roteiro de testes manuais e solução de problemas
- [DiagramasDesktop.md](DiagramasDesktop.md): diagramas e fluxogramas (Mermaid)