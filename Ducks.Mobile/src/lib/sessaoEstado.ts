import { cofre } from './armazenamento';
import { ehSomenteEstudante, expiracaoDoToken, validadeDoToken } from './jwt';
import type { AuthResposta } from './tipos';

/**
 * Estado da sessão fora do React (o cliente HTTP precisa ler o token sem depender de telas).
 * - token (JWT de 15 min): só na memória;
 * - refresh token e dados básicos da conta: no cofre do aparelho.
 */

export const CHAVE_REFRESH = 'ducks.refresh';
export const CHAVE_USUARIO = 'ducks.usuario';

export const MENSAGEM_SO_ALUNOS = 'Esta área é só para alunos. Use o site para a equipe.';

export interface UsuarioSessao {
  id: number;
  nome: string;
  email: string;
}

export class PapelNaoPermitidoError extends Error {
  constructor() {
    super(MENSAGEM_SO_ALUNOS);
    this.name = 'PapelNaoPermitidoError';
  }
}

type Ouvinte = () => void;

class EstadoSessao {
  token: string | null = null;
  expiraEm = 0;
  usuario: UsuarioSessao | null = null;
  private ouvintes = new Set<Ouvinte>();

  /** Faltando menos de 60 s para vencer: renova antes de chamar a API. */
  get expirando(): boolean {
    return !!this.token && this.expiraEm > 0 && this.expiraEm - Date.now() < 60_000;
  }

  /**
   * Aplica a resposta de login/cadastro/refresh. Recusa (sem gravar nada) se o token
   * não for de Estudante; quem chamou faz o logout no servidor.
   */
  async aplicar(resposta: AuthResposta): Promise<void> {
    if (!ehSomenteEstudante(resposta.token)) throw new PapelNaoPermitidoError();
    this.token = resposta.token;
    // Prazo contado pelo relógio do aparelho a partir de agora (tolera celular com hora errada).
    const validade = validadeDoToken(resposta.token);
    this.expiraEm = validade ? Date.now() + validade : expiracaoDoToken(resposta.token) || Date.parse(resposta.expiracao) || 0;
    this.usuario = { id: resposta.usuarioID, nome: resposta.nomeUsuario, email: resposta.email };
    if (resposta.refreshToken) await cofre.gravar(CHAVE_REFRESH, resposta.refreshToken);
    await cofre.gravar(CHAVE_USUARIO, JSON.stringify(this.usuario));
    this.avisar();
  }

  atualizarNome(nome: string) {
    if (!this.usuario) return;
    this.usuario = { ...this.usuario, nome };
    void cofre.gravar(CHAVE_USUARIO, JSON.stringify(this.usuario));
    this.avisar();
  }

  async lerRefresh(): Promise<string | null> {
    return cofre.ler(CHAVE_REFRESH);
  }

  async lerUsuarioGuardado(): Promise<UsuarioSessao | null> {
    const texto = await cofre.ler(CHAVE_USUARIO);
    if (!texto) return null;
    try {
      return JSON.parse(texto) as UsuarioSessao;
    } catch {
      return null;
    }
  }

  async limpar(): Promise<void> {
    this.token = null;
    this.expiraEm = 0;
    this.usuario = null;
    await cofre.apagar(CHAVE_REFRESH);
    await cofre.apagar(CHAVE_USUARIO);
    this.avisar();
  }

  aoMudar(f: Ouvinte): () => void {
    this.ouvintes.add(f);
    return () => {
      this.ouvintes.delete(f);
    };
  }

  private avisar() {
    this.ouvintes.forEach((f) => f());
  }
}

export const sessaoEstado = new EstadoSessao();
