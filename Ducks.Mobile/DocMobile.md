# DocMobile — documentação técnica do Ducks.Mobile

Documento de referência do app do **aluno** da plataforma Ducks. Para instalar e rodar, veja o [`README.md`](README.md). Para os diagramas, veja [`DiagramasMobile.md`](DiagramasMobile.md).

---

## 1. Visão geral

| Item | Valor |
|---|---|
| Plataformas | Android e iOS (a versão web existe só para os testes automáticos) |
| Framework | Expo SDK 58, React Native 0.88, React 19 |
| Linguagem | TypeScript em modo `strict` (o lint proíbe `any` e `console.log`) |
| Navegação | `expo-router` (rotas por arquivos em `src/app`) |
| Dados | `fetch` com um único cliente HTTP (`src/lib/http.ts`), sem bibliotecas de cache de terceiros |
| Perfil atendido | **Estudante** (os demais perfis usam o site) |
| Identificador | `br.unip.ducks` (Android e iOS), esquema de link `ducks://` |
| Backend | Ducks.Api (.NET 10, Azure App Service) |

O app **não altera** a API nem o site: usa as mesmas rotas do site para o aluno (`authApi`, `contaApi`, `alunoApi` e `chatApi`, em `src/lib/endpoints.ts`).

---

## 2. Arquitetura

```text
Telas (src/app)  →  Componentes (src/components)  →  Hooks e provedores (src/lib)
                                                          │
                              endpoints.ts → http.ts → sessaoEstado.ts → armazenamento.ts
                                                          │
                                                   Ducks.Api (Azure)
```

### 2.1 Provedores (raiz do app)

Montados em `src/app/_layout.tsx`, de fora para dentro:

1. `SafeAreaProvider`: áreas seguras do aparelho.
2. `ProvedorTema`: tema claro/escuro (sistema ou escolhido no Perfil), cores e "reduzir movimento".
3. `ProvedorSessao`: estado da sessão (`carregando`, `anonimo`, `logado`), `entrar`, `cadastrar` e `sair`.
4. `ProvedorResumo`: XP do cabeçalho e notificações (só ativo com o aluno logado).
5. `ProvedorConquistas`: modal "Conquista desbloqueada".
6. `Navegacao`: pilha de telas, guarda de rotas e as faixas globais (`FaixasGlobais`: "Sem conexão", "Acordando o servidor…" e itens pendentes).

A splash nativa fica na tela até as fontes e a sessão estarem prontas.

### 2.2 Guarda de rotas

`Navegacao` observa o estado da sessão e o primeiro segmento da rota:

- **Anônimo** em rota que não seja `(auth)` ou `redefinir-senha` → vai para `/login`.
- **Logado** dentro de `(auth)` (exceto durante o fim do cadastro) → vai para `/inicio`.

### 2.3 Camadas de `src/lib`

| Arquivo | Responsabilidade |
|---|---|
| `config.ts` | Endereço da API, tempos limite, retentativas e links legais |
| `http.ts` | Cliente HTTP único: token, renovação, timeout, retentativa, erros |
| `sessaoEstado.ts` | Token em memória, dados da conta, refresh no cofre, regra "só Estudante" |
| `sessao.tsx` | Provedor React da sessão (restaura ao abrir, login, cadastro, logout) |
| `jwt.ts` | Lê papel e validade do JWT (sem validar assinatura: quem valida é a API) |
| `endpoints.ts` | Uma função tipada por rota da API |
| `tipos.ts` | Tipos das respostas (mesmos nomes de `Ducks.Web/src/types/api.ts`) |
| `offline.ts` | Cache por usuário, fila de ações, monitor de conexão e sincronização |
| `armazenamento.ts` | `cofre` (SecureStore) e `local` (AsyncStorage) |
| `erros.ts` | `ApiError` e mensagens em português |
| `validacao.ts` | Regras de formulário iguais às da API e indicador de força da senha |
| `resumo.tsx` | XP do cabeçalho e notificações |
| `useConsulta.ts` | Hook de consulta (carregando, erro, dados, "cópia local") |
| `duckbot.ts` | `conversationId` da sessão e mensagens de erro do Duck Bot |
| `exportarDados.ts` | Salva e compartilha o JSON da LGPD |
| `tema.tsx` | Paletas clara e escura, fontes, raios e espaçamentos |
| `perfilLocal.ts`, `rascunhoCadastro.ts` | Avatar e interesses (só no aparelho) e dados do cadastro em 2 passos |

---

## 3. Telas e rotas

### 3.1 Telas do Figma (16)

| # | Tela | Arquivo | API usada |
|---|---|---|---|
| 1 | Splash | `index.tsx` | refresh silencioso |
| 2 | Login | `(auth)/login.tsx` | `POST /api/auth/login` |
| 3 | Esqueci a senha | `(auth)/esqueci-senha.tsx`, `redefinir-senha.tsx` | `POST /api/auth/esqueci-senha`, `/redefinir-senha` |
| 4 | Cadastro, passo 1 | `(auth)/cadastro.tsx` | nada é enviado ainda |
| 5 | Cadastro, passo 2 | `(auth)/cadastro-interesses.tsx` | `POST /api/auth/registrar` |
| 6 | Conta criada | `conta-criada.tsx` | `GET materias` |
| 7 | Início | `(abas)/inicio.tsx` | `GET dashboard`, `GET /api/conta/conquistas` |
| 8 | Cursos | `(abas)/cursos.tsx` | `GET trilhas`, `matriculas`, `materias` |
| 9 | Detalhe do curso | `curso/[id].tsx` | `GET trilhas/{id}`, matrícula, `progresso` |
| 10 | Mapa da trilha | `mapa/[id].tsx` | as mesmas do detalhe |
| 11 | Conteúdo da aula | `aula/[id].tsx` | `GET aulas/{id}`, `modulos/{id}`, `POST aulas/{id}/concluir` |
| 12 | Atividade (quiz) | `prova/[id].tsx` | `GET/PUT/POST tentativas/{id}...` |
| 13 | Modal "Sair da atividade?" | `components/ConfirmarSaida.tsx` | — |
| 14 | Desafios | `(abas)/desafios.tsx` | `GET desafios`, participar, progresso, concluir |
| 15 | Perfil | `(abas)/perfil.tsx` | `GET /api/conta`, conquistas, dashboard |
| 16 | Modal "Conquista desbloqueada" | `components/Conquistas.tsx` | compara `GET /api/conta/conquistas` |

As rotas sem `/api/conta` ou `/api/auth` ficam em `/api/educacional/`.

### 3.2 Telas adicionais (paridade com o site)

| Tela | Arquivo | API |
|---|---|---|
| Provas e simulados | `simulados.tsx` | `GET simulados` |
| Gerar prova | `gerar-prova.tsx` | `GET materias`, `GET simulados` |
| Simulado (detalhe e início) | `simulado/[id].tsx` | `POST simulados/{id}/tentativas` |
| Resultado com explicações | `resultado/[id].tsx` | `GET tentativas/{id}` |
| Duck Bot | `duckbot.tsx` | `POST /api/chat/messages`, `GET /api/chat/conversations/{id}/messages` |
| Notificações | `notificacoes.tsx` | montadas no app (seção 8) |
| Conquistas | `conquistas.tsx` | `GET /api/conta/conquistas` |
| Meu desempenho | `desempenho.tsx` | `GET historico`, `GET tentativas` |
| Editar perfil | `editar-perfil.tsx` | `PUT /api/conta/perfil` |
| Trocar senha | `trocar-senha.tsx` | `PUT /api/conta/senha` |
| Privacidade e dados | `privacidade.tsx` | `GET /api/conta/meus-dados` |
| Desativar conta | `desativar-conta.tsx` | `POST /api/conta/desativar` |

### 3.3 Navegação

- **Barra inferior (4 abas):** Início, Cursos, Desafios e Perfil, com cabeçalho branco contendo logo, chip de XP e sino de notificações.
- **Pilha:** curso → mapa → aula → atividade → resultado; simulados; Duck Bot (abre como modal); telas de conta e privacidade.
- **Link direto:** `ducks://redefinir-senha?token=...` abre a tela de nova senha (o link do e-mail é montado pelo servidor).

---

## 4. Sessão e autenticação

### 4.1 Regras

- Login e cadastro devolvem `token` (JWT, 15 min), `refreshToken`, `expiracao` e os dados do usuário. O app envia o header `X-Client-Platform: mobile`, e por isso a API devolve o refresh token **no JSON**, sem cookie nem CSRF (esses são do site).
- O papel é lido do **JWT**. Só `Estudante` é aceito: com qualquer outro papel a sessão é recusada, o servidor encerra o refresh recém-criado (`POST /api/auth/logout`) e a tela mostra "Esta área é só para alunos. Use o site para a equipe."
- O **token de acesso** fica só na memória. O **refresh token** e os dados básicos da conta ficam no cofre do aparelho (`expo-secure-store`, com `WHEN_UNLOCKED_THIS_DEVICE_ONLY`).
- O prazo do token é contado pelo relógio do aparelho a partir do momento em que ele chega, o que evita problemas com celular com hora errada.

### 4.2 Ao abrir o app

1. Lê os dados e o refresh token guardados no cofre. Se faltar algum, o estado vira `anonimo`.
2. Tenta renovar em silêncio (`POST /api/auth/refresh`).
3. Se der certo, o estado vira `logado`. Se o refresh estiver vencido ou revogado, a sessão é limpa e o app vai ao login. **Sem internet**, o app entra no modo offline com os dados guardados.

### 4.3 Renovação do token

`requisitar()` renova o token em dois momentos:
- **Antes** de chamar a API, se faltar menos de 60 s para vencer ou se não houver token.
- **Depois** de um `401`: renova uma vez e repete a chamada original (seguro, porque o 401 acontece antes de a API executar a ação). Se ainda assim vier `401`, a sessão é encerrada e o app volta ao login.

A API **troca o refresh token a cada uso** e encerra a sessão se o mesmo token for usado duas vezes. Por isso chamadas simultâneas **compartilham uma única renovação** (`renovarSessao()`).

| Resposta do refresh | O que o app faz |
|---|---|
| 200 | Aplica o novo par de tokens |
| 429 (limite de 10 por minuto) | **Não** encerra a sessão; segue com o token atual se ainda valer |
| 400/401 | Sessão encerrada (refresh vencido, revogado ou reutilizado) |
| 5xx ou sem rede | Mantém a sessão; tenta de novo depois |

### 4.4 Logout

`POST /api/auth/logout` com o refresh token (falhas são ignoradas), depois limpa o token, o cofre, o cache e a fila do aluno e o `conversationId` do Duck Bot.

Trocar a senha invalida todas as sessões na API: o app limpa a sessão local e volta ao login com um aviso.

---

## 5. Cliente HTTP (`http.ts`)

Toda chamada passa por `requisitar<T>(caminho, opcoes)`.

| Recurso | Comportamento |
|---|---|
| Headers | `Accept: application/json`, `X-Client-Platform: mobile`, `Authorization: Bearer` (rotas autenticadas) |
| Tempo limite | 15 s (45 s no Duck Bot) |
| Retentativa | Até 2 novas tentativas, com 2 s de espera, em `500/502/503/504` e tempo esgotado (o banco serverless do Azure pode demorar a "acordar"); o Duck Bot não repete |
| Faixa "Acordando o servidor…" | Aparece enquanto houver tentativa em espera |
| Erros | `ProblemDetails`, `403`, `429`, falta de rede e demora viram `ApiError` com texto em português |
| Erro 5xx | A tela mostra o `traceId` da ocorrência para o suporte |
| URL | Em produção só aceita `https://` (senão cai no endereço do Azure) |

`api.get/post/put/delete` são atalhos sobre `requisitar`. O app não grava respostas em lugar nenhum, exceto no cache offline (seção 6).

---

## 6. Modo offline (`offline.ts`)

### 6.1 Cópia local das consultas

Toda consulta (GET) bem-sucedida feita por `comCache(chave, consulta)` é guardada no AsyncStorage em `ducks:u{usuarioId}:cache:{caminho}`. Sem conexão, a tela mostra a última cópia, com o aviso "cópia salva" (`AvisoCopiaLocal`). Cada aluno tem suas próprias cópias.

### 6.2 Fila de ações

Duas ações podem ser feitas sem internet e entram numa fila (`ducks:u{id}:fila`):

| Item | Conteúdo |
|---|---|
| `concluirAula` | `aulaId` (sem duplicar) |
| `respostas` | `tentativaId` e o mapa `questaoID → alternativaID` (as respostas da mesma tentativa são mescladas; a última escolha vale) |

A sincronização acontece sozinha quando a conexão volta, depois de uma consulta bem-sucedida, ou manualmente em **Perfil → Sincronizar agora**.

| Resultado ao enviar um item | O que acontece |
|---|---|
| Sucesso | Item removido |
| Sem conexão, `401`, `429` ou `5xx` | Item e os seguintes ficam guardados para depois |
| `409` ("já concluída", tentativa já finalizada) | Conta como feito |
| Outro `4xx` (ex.: aula removida) | Descartado, para não travar a fila |

Quando algo é enviado, as telas abertas recarregam XP e progresso (`aoSincronizar`).

### 6.3 Conexão

`iniciarMonitorConexao()` (uma vez, no layout raiz) usa o NetInfo; quando a internet volta e há aluno logado, a fila é enviada. A faixa "Sem conexão" e o contador de pendentes ficam nas `FaixasGlobais`.

---

## 7. Fluxos principais

### 7.1 Matrícula e aula
1. `GET trilhas` lista os cursos; `GET matriculas` traz os do aluno.
2. `POST trilhas/{id}/matricula` matricula; `DELETE` cancela.
3. O **mapa da trilha** mostra os nós de cada módulo e aula (concluída, atual e futura), usando `trilhas/{id}` e `progresso`.
4. Na aula, o conteúdo vem de `aulas/{id}` (texto em Markdown e/ou mídia por `urlConteudo`: vídeo ou link). **Concluir aula** chama `POST aulas/{id}/concluir`; sem internet entra na fila e a tela já mostra a aula como concluída.
5. O botão do Duck Bot abre a conversa com `lessonId` e `moduleId`.

### 7.2 Simulado
1. `GET simulados` lista com nº de questões, tempo, tentativas restantes, melhor nota, nota mínima e XP.
2. Iniciar: `POST simulados/{id}/tentativas`. Se já houver tentativa em andamento (`tentativaEmAndamentoID`), a API devolve a mesma e o app **retoma**.
3. Cada alternativa escolhida é salva com `PUT tentativas/{id}/respostas` (com debounce); offline, vai para a fila.
4. O cronômetro usa `tempoRestanteSegundos` e `prazoEm` do **servidor**, não o relógio do aparelho. Ao zerar, o app finaliza automaticamente.
5. `POST tentativas/{id}/finalizar` devolve `resultado`: acertos, erros, em branco, nota, aprovado, XP ganho e o feedback com explicação por questão.
6. Ao tentar voltar durante a atividade, o modal **"Sair da atividade?"** confirma (o progresso já fica salvo).

**Gerar prova:** o app escolhe entre os simulados publicados, geral ou filtrando pelo tema (matéria). A API não monta provas sob medida.

### 7.3 Conquistas
A API não devolve a conquista ganha em "concluir aula" nem em "finalizar simulado". Depois dessas ações, o app compara `GET /api/conta/conquistas` com as conquistas que já tinha visto (guardadas por usuário) e mostra o modal para cada nova. Em "concluir desafio" a API já devolve o nome da medalha. As conquistas **só aparecem desbloqueadas se a API disser que o aluno as tem**; nada é calculado no app. Na primeira vez em um aparelho o app só registra o que já existe, sem mostrar o modal.

### 7.4 Desafios
Lista por situação (disponíveis, participando, concluídos), com meta e recompensa. `participar`, `progresso` e `concluir` usam as rotas `/api/educacional/desafios/{id}/...`.

### 7.5 Duck Bot
`POST /api/chat/messages` com `message`, `conversationId` (opcional) e, se vier da aula, `lessonId` e `moduleId`. O `conversationId` fica só na memória: ao sair da conta ou fechar o app, a próxima pergunta abre uma conversa nova. Erros tratados com mensagem amigável: `429` (muitas perguntas), `5xx` ou `503` (IA indisponível) e falta de conexão.

### 7.6 Conta e privacidade
- **Editar perfil:** só o nome (3 a 100 caracteres).
- **Trocar senha:** senha atual e nova (8 a 128 caracteres); após o sucesso, volta ao login.
- **Baixar meus dados:** `GET /api/conta/meus-dados`, salva o JSON com `expo-file-system` e abre o compartilhamento (`expo-sharing`).
- **Desativar conta:** pede a senha, chama `POST /api/conta/desativar` e faz o logout com limpeza total.
- Termos, Política de Privacidade e Cookies abrem as páginas do site no navegador interno.

---

## 8. Notificações

A API **não tem** tabela de notificações nem envio de push. Igual ao site, as notificações são **montadas no app** a partir da situação real do aluno: prova em andamento, desafios disponíveis e desafios prontos para concluir. Atualizam a cada 60 s com o app aberto, ao voltar para o app e depois de sincronizar a fila. Push de verdade exigiria backend novo (Expo Push e tabela de tokens).

---

## 9. Design system

| Item | Definição (`src/lib/tema.tsx` e `src/components/ui.tsx`) |
|---|---|
| Cores da marca | Primária `#2563eb`, secundária `#7c3aed`, roxo do pato `#503783`, ouro `#ffd60a`, fundo `#f8f8fc` |
| Temas | Claro e escuro (sistema ou escolhido no Perfil) |
| Fontes | Poppins (texto e títulos) e Montserrat (destaques), por `@expo-google-fonts` |
| Raios | `p: 12`, `m: 18`, `g: 26` |
| Botões | Pílula; primário amarelo com texto branco; secundário roxo |
| Mascote | `patofundoazul`, `patofundoroxo` e `patofundoverde` (os mesmos do site) |
| Componentes | `Texto`, `Tela`, `Cartao`, `Botao`, `BotaoIcone`, `Campo`, `CaixaSelecao`, `Aviso`, `Esqueleto`, `EstadoVazio`, `EstadoErro`, `Consulta`, `BarraProgresso`, `Selo`, `Chip`, `Segmentos`, `Mascote`, `Logo`, `ModalConfirmar` |

**Quatro estados em toda tela de dados:** carregando (esqueleto), vazio (mascote e ação), erro (com "Tentar de novo" e o `traceId` em erro 5xx) e sem conexão (cópia salva).

**Acessibilidade:** `accessibilityRole` e rótulos nos botões e ícones, respeito ao "reduzir movimento" do sistema e contraste nos dois temas.

---

## 10. Configuração

### 10.1 Variáveis de ambiente

| Variável | Para que serve |
|---|---|
| `EXPO_PUBLIC_API_URL` | Endereço da Ducks.Api. Padrão: Azure. Deve ser `https://` fora de desenvolvimento |
| `EXPO_PUBLIC_TESTE_E2E` | `1` só no teste automático da versão web (permite `http://localhost`) |

`EXPO_PUBLIC_*` é **embutido no app** na hora do build: nunca coloque segredo aqui. Os perfis de `eas.json` já definem a API do Azure.

### 10.2 Ordem de escolha do endereço da API (`config.ts`)
1. `EXPO_PUBLIC_API_URL`, se existir.
2. Em desenvolvimento e sem a variável: `http://<IP do computador do expo start>:5058`.
3. Fora de desenvolvimento e sem a variável (ou com endereço não `https://`): API do Azure.

### 10.3 Permissões e plugins (`app.json`)
- Android: `INTERNET` e `ACCESS_NETWORK_STATE`; `RECORD_AUDIO` bloqueada.
- iOS e Android: galeria só para escolher o avatar (câmera e microfone desligados).
- Plugins: `expo-router`, `expo-web-browser`, `expo-secure-store`, `expo-splash-screen` (fundo `#503783`), `expo-sharing`, `expo-font`, `expo-image-picker`, `expo-asset`.

### 10.4 Configuração necessária na API
- O app no celular **não depende de CORS**. O CORS (`Cors__AllowedOrigins__N`) só importa para a versão web.
- O link do e-mail de "Esqueci a senha" é montado pelo servidor (`RecuperacaoSenha__UrlRedefinicao`). Para abrir direto no app, precisaria apontar para `ducks://redefinir-senha?token=...`.

---

## 11. Build e publicação

| Perfil | Saída | Uso |
|---|---|---|
| `development` | Build interno | Testes |
| `preview` | **APK** | Instalar direto no Android e distribuir por link ou Release do GitHub |

```bash
npx eas-cli login
npx eas-cli build -p android --profile preview
```

Publicar nas lojas oficiais exige conta de desenvolvedor (Google Play e Apple) e a Política de Privacidade publicada. O site já tem essa página.

---

## 12. Testes

| Tipo | Onde | Cobertura |
|---|---|---|
| Unitários | `src/lib/*.test.ts` | JWT e papel, erros, validação, endereço da API, fila offline, cliente HTTP (refresh, 401, 429, 5xx e tempo esgotado) |
| Telas (Testing Library) | `src/telas.*.test.tsx` | Login, cadastro (passos 1 e 2 e aceite) e prova (debounce, offline e finalizar) |
| Ponta a ponta (web) | `testes/e2e-web/rodar.js` | Splash, login, esqueci a senha, cadastro, renovação do token, matrícula, mapa, aula, simulado, modal de sair, Duck Bot, telas em 360 px nos dois temas e modo offline, contra a API real |
| Ponta a ponta (celular) | `.maestro/fluxo-principal.yaml` | Login → matricular → concluir aula → simulado (Maestro) |

`npm run verificar` roda tipos, lint e os testes Jest. O teste da versão web exige uma conta **Estudante** de teste (`E2E_EMAIL` e `E2E_SENHA`) e respeita o limite de 10 logins por minuto por IP da API.

---

## 13. Limitações conhecidas e pendências

- **Login social (Google/Microsoft):** a API não tem endpoint; os botões não existem no app.
- **Push:** não há suporte na API (seção 8).
- **Avatar e interesses:** a API não tem esses campos; ficam só no aparelho.
- **Interesses no cadastro:** `GET materias` exige login, então a escolha de interesses só é salva depois que a conta é criada.
- **Gerar prova:** escolhe entre simulados publicados; não monta prova sob medida.
- **Barra de nível:** a API não expõe os limites de nível; a barra do Início mostra o XP até a próxima conquista.
- **`GET xp/meu`** devolve 404 enquanto o aluno não ganhou XP; o app trata como 0.
- **Não validado em aparelho:** cofre seguro do sistema, compartilhamento do JSON, escolha de foto, botão voltar do Android e teclado dependem de teste no celular.
- **Publicação nas lojas:** depende de conta paga, ícone final e Política de Privacidade publicada.