<p align="center">
  <img src="banner.png" alt="Banner Projeto Ducks" width="100%" style="border-radius: 12px;"/>
</p>

<h1 align="center">
  Ducks — Sistema Educacional Gamificado
</h1>

<p align="center">
  <img src="https://img.shields.io/badge/Projeto%20PIM%20IV-UNIP-blue?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Status-Conclu%C3%ADdo-brightgreen?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Metodologia-Scrum-orange?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Arquitetura-Multiplataforma-purple?style=for-the-badge"/>
</p>

---

<div align="center" style="background-color:#f5f7fa; padding:20px; border-radius:15px;">
  <h3>📘 Projeto Integrado Multidisciplinar – PIM IV</h3>
  <p>
    <strong>Curso:</strong> Análise e Desenvolvimento de Sistemas – UNIP <br/>
    <strong>Instituto:</strong> ICET – Instituto de Ciências Exatas e Tecnologia <br/>
    <strong>Ano:</strong> 2026 | <strong>Local:</strong> São José dos Campos – SP
  </p>
</div>

---

## Sobre o Projeto

O **Ducks** é uma plataforma educacional gamificada para aprendizagem autodidata em tecnologia. O estudante segue trilhas de estudo, faz simulados, ganha **XP**, sobe de nível, desbloqueia conquistas e conta com o **Duck Bot**, um assistente de IA. O conteúdo passa por curadoria e moderação antes de ser publicado.

## Arquitetura

Uma API central atende três clientes, todos com a mesma identidade visual:

| Parte | Tecnologias | Para quem | Onde fica |
| :--- | :--- | :--- | :--- |
| **API** | ASP.NET Core (.NET 10), Clean Architecture, Entity Framework Core, JWT com refresh token | Todos os clientes | Azure App Service |
| **Banco de dados** | Azure SQL Database | API | Azure |
| **Web** | Next.js 15, React 19, TypeScript | Estudante, Curador, Moderador e Administrador | [Vercel](https://ducksplataforma.vercel.app) |
| **Mobile** | React Native, Expo | Estudante, com modo offline | [APK para Android](https://expo.dev/accounts/ducksplataforma/projects/ducks-mobile/builds/0c6e6284-86b6-450a-943b-0109a1acdded) |
| **Desktop** | C# WPF (.NET 10), MVVM | Administrador | Executável (`.exe`) para Windows |

## Principais funcionalidades

- Cadastro, login, recuperação de senha e controle de acesso por papel (Estudante, Curador, Moderador e Administrador)
- Trilhas, módulos e aulas, com acompanhamento de progresso
- Simulados com correção automática, geração de prova por tema e explicação das questões
- XP, níveis, conquistas e desafios
- Duck Bot, assistente de IA integrado à OpenAI
- Fluxo de conteúdo: rascunho, revisão, aprovação ou rejeição
- Painel administrativo: usuários, papéis, XP, auditoria e parâmetros
- LGPD: exportação dos dados pessoais e desativação da conta

## Como acessar

- **Site:** https://ducksplataforma.vercel.app
- **Aplicativo:** baixe o APK pelo link da tabela acima e instale no Android
- **Desktop:** execute o instalador `.exe` em um Windows 10 ou 11 (a conta de Administrador é obrigatória)

---

## Equipe de Desenvolvimento

| Foto | Nome | RA | Papel |
| :---: | :--- | :--- | :--- |
| <img src="https://avatars.githubusercontent.com/u/185501032?v=4" width="50" style="border-radius: 50%;"> | **Gabrielle Valéria** | R869DD5 |  **Product Owner (PO)** |
| <img src="https://avatars.githubusercontent.com/u/229822852?s=130&v=4" width="50" style="border-radius: 50%;"> | **Gabriel Sousa** | R869067 |  **Scrum Master (SM)** |
| <img src="https://avatars.githubusercontent.com/u/194840708?v=4" width="50" style="border-radius: 50%;"> | **Rafael Costa** | R206AD4 | **Desenvolvedor** |
| <img src="https://avatars.githubusercontent.com/u/208956405?s=130&v=4" width="50" style="border-radius: 50%;"> | **Santiago Pacheco** | R8681C9 | **Desenvolvedor** |
| <img src="https://avatars.githubusercontent.com/u/230280606?s=130&v=4" width="50" style="border-radius: 50%;"> | **Vinícius Machado** | R870HA8 | **Desenvolvedor** |

---

<p align="center">
  <i>Desenvolvido com dedicação por alunos da UNIP – ADS 2026 💙</i>
</p>