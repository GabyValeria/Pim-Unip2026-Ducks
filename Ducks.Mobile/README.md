# Ducks.Mobile

App do **aluno** da plataforma educacional **Ducks**: trilhas, aulas, simulados com correção automática, desafios, conquistas e XP, e o **Duck Bot** (assistente de estudos com IA). Funciona no Android e no iOS, e conversa com a mesma **Ducks.Api** (.NET 10 + Azure SQL) usada pelo site.

Feito com **Expo SDK 58**, **React Native 0.88**, **React 19** e **TypeScript** (modo `strict`), com navegação por arquivos (**expo-router**).

**Site (versão web da plataforma):** [https://ducksplataforma.vercel.app](https://ducksplataforma.vercel.app)

**Baixar o app (APK Android):** [Build no Expo](https://expo.dev/accounts/ducksplataforma/projects/ducks-mobile/builds/0c6e6284-86b6-450a-943b-0109a1acdded)

## Baixar e instalar o app (Android)

1. No celular, abra o link do [build no Expo](https://expo.dev/accounts/ducksplataforma/projects/ducks-mobile/builds/0c6e6284-86b6-450a-943b-0109a1acdded) e toque em **Install** (ou baixe o arquivo `.apk`).
2. Se o Android pedir, permita **instalar apps de fontes desconhecidas** para o navegador que você usou.
3. Abra o arquivo baixado e toque em **Instalar**.
4. Abra o **Ducks** e entre com a sua conta de **Estudante**. Se aparecer erro 500 no primeiro acesso, o banco estava pausado: espere alguns segundos e tente de novo.

O APK é uma versão de teste (perfil `preview`) e só funciona no Android. Quando o link do build expirar, gere outro (veja "Gerar o APK") ou baixe o arquivo na seção **Releases** do repositório, se ele estiver publicado lá.

> Documentação completa: [`DocMobile.md`](DocMobile.md) (arquitetura, telas, sessão, offline, segurança e configuração) e [`DiagramasMobile.md`](DiagramasMobile.md) (diagramas dos fluxos). Detalhes de testes e pendências: [`LEIA-ME.md`](LEIA-ME.md).

---

## O que o app faz

| Área | Funcionalidades |
|---|---|
| **Entrada** | Splash, login, recuperação de senha, cadastro em 2 passos (avatar, interesses e aceite dos termos) e tela de conta criada |
| **Início** | XP, nível, curso em andamento, últimas conquistas, recomendações e atividades recentes |
| **Cursos** | Explorar e "Meus cursos", busca, filtro por matéria, detalhe, matrícula, **mapa da trilha** e aula com conteúdo |
| **Provas** | Simulados, **Gerar prova** (geral ou por tema), atividade com cronômetro, retomada de prova em andamento e resultado com explicações |
| **Desafios** | Participar, acompanhar o progresso e concluir para ganhar XP |
| **Perfil** | Editar nome, trocar senha, conquistas, desempenho, notificações, tema claro/escuro, **baixar meus dados (LGPD)** e desativar conta |
| **Duck Bot** | Conversa com a IA, com contexto da aula aberta |
| **Sem internet** | Mostra a última cópia das telas e guarda "concluir aula" e respostas de prova para enviar quando a conexão voltar |

Só contas **Estudante** entram. Curador, Moderador e Administrador usam o site.

---

## Requisitos

- **Node.js 20 ou superior** (use a versão LTS)
- **npm** ou **pnpm**
- No celular: o app **Expo Go** (Play Store ou App Store), com o aparelho na **mesma rede Wi-Fi** do computador
- A **Ducks.Api** no ar (por padrão, a do Azure)

---

## Como rodar

```bash
cd Ducks.Mobile
cp .env.example .env        # no Windows: copy .env.example .env
npm install
npx expo start
```

Escaneie o QR code com o Expo Go (Android) ou com a câmera (iPhone). Atalhos no terminal: `a` abre o emulador Android, `w` abre a versão web.

Se o celular não conectar, use `npx expo start --tunnel`.

### Dica para Windows

- **Não deixe o projeto dentro do OneDrive.** A sincronização trava o `npm install`. Use uma pasta como `C:\dev\Ducks.Mobile`.
- Se o `npm install` ficar parado, use o **pnpm**:
  ```powershell
  npm install -g pnpm
  "shamefully-hoist=true" | Out-File -Encoding ascii .npmrc
  pnpm install
  pnpm approve-builds        # se pedir: aperte "a" e Enter
  pnpm exec expo start
  ```

### Ligando o app à API

O endereço vem de `EXPO_PUBLIC_API_URL` no arquivo `.env`:

```ini
# API publicada no Azure (padrão)
EXPO_PUBLIC_API_URL=
```

- Para usar a **API local**, apague a linha acima: em desenvolvimento o app chama `http://<IP do seu computador>:5058`.
- Fora do modo de desenvolvimento o app **recusa endereço que não seja `https://`**.
- Depois de mudar o `.env`, reinicie com `npx expo start -c`.
- O banco `ducks-db` é serverless: a primeira chamada depois de um tempo parado pode demorar. O app tenta de novo sozinho e mostra "Acordando o servidor…".

---

## Comandos

| Comando | O que faz |
|---|---|
| `npm start` | Servidor de desenvolvimento (Expo) |
| `npm run android` / `npm run ios` / `npm run web` | Abre direto na plataforma |
| `npm run typecheck` | Confere os tipos (`tsc --noEmit`) |
| `npm run lint` | Análise de código (ESLint; proíbe `any` e `console.log`) |
| `npm test` | Testes unitários e de tela (Jest + Testing Library) |
| `npm run verificar` | `typecheck` + `lint` + testes |
| `npm run test:e2e-web` | Teste ponta a ponta na versão web contra a API real (Playwright) |

O roteiro de teste no celular com **Maestro** está em `.maestro/fluxo-principal.yaml`.

---

## Gerar o APK (Android)

```bash
npx eas-cli login                                   # conta gratuita em expo.dev
npx eas-cli build -p android --profile preview      # gera o .apk na nuvem
```

Ao terminar, a Expo mostra um link e um QR code para baixar o `.apk`. Para instalar, o Android pede para permitir "fontes desconhecidas". Para compartilhar, anexe o arquivo em uma **Release** do GitHub.

| Perfil (`eas.json`) | Resultado |
|---|---|
| `development` | Distribuição interna |
| `preview` | **APK** para instalar direto no celular |
| `production` | **AAB** para a Google Play (precisa de conta de desenvolvedor) |

Os três perfis já definem a API do Azure. Publicar nas lojas oficiais exige conta paga (Google Play: taxa única; Apple: anual).

---

## Estrutura do projeto

```text
Ducks.Mobile/
├── assets/                 Ícone, splash, logo e mascotes (patofundo*.png)
├── .maestro/               Roteiro de teste no celular (Maestro)
├── testes/e2e-web/         Teste ponta a ponta na versão web
├── src/
│   ├── app/                Telas (expo-router): (auth), (abas) e demais rotas
│   ├── components/         Design system (ui.tsx), modais, faixas globais, seletores
│   ├── lib/                Cliente HTTP, sessão, offline, endpoints, tipos, tema, validação
│   └── testes/             Apoio aos testes (fetch simulado, JWT de teste, router falso)
├── app.json                Nome, ícones, permissões e plugins do Expo
├── eas.json                Perfis de build
└── .env.example            Modelo das variáveis de ambiente
```

---

## Segurança em resumo

- O **token de acesso (JWT, 15 min)** fica só na memória.
- O **refresh token** fica no **cofre do aparelho** (Keychain no iOS e Keystore no Android, via `expo-secure-store`) e é renovado automaticamente.
- `https://` obrigatório fora do desenvolvimento; nenhum token ou dado pessoal vai para log.
- O app só aceita o papel **Estudante**; outros papéis são desconectados na hora.
- No logout, a sessão é encerrada no servidor e o cache e a fila offline do aluno são apagados.
- Quem decide permissões de verdade é a **API**, que confere o token em cada chamada.

---

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| `npm install` não termina | Tire o projeto do OneDrive e use o pnpm (veja "Dica para Windows") |
| Celular não abre pelo QR code | Mesma rede Wi-Fi, ou `npx expo start --tunnel` |
| "Não foi possível conectar" | Confira `EXPO_PUBLIC_API_URL` (com `https://`) e reinicie com `npx expo start -c` |
| Erro 500 no primeiro login | O banco estava pausado; espere alguns segundos e tente de novo |
| "Esta área é só para alunos" | A conta não é de Estudante; use o site para a equipe |
| Tela desatualizada | Feche o app no Expo Go e abra de novo, ou `npx expo start -c` |

---

## Tecnologias

Expo 58 · React Native 0.88 · React 19 · TypeScript 6 · expo-router · expo-secure-store · AsyncStorage · NetInfo · expo-image-picker · expo-sharing · expo-web-browser · react-native-webview · fontes Poppins e Montserrat · Jest + Testing Library · Playwright · Maestro · EAS Build