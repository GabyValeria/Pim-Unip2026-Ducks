import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { conversaDuckBot } from './duckbot';
import { authApi } from './endpoints';
import { ApiError } from './erros';
import { definirAoExpirarSessao, renovarSessao } from './http';
import { carregarFila, limparDadosDoUsuario } from './offline';
import { MENSAGEM_SO_ALUNOS, PapelNaoPermitidoError, sessaoEstado, type UsuarioSessao } from './sessaoEstado';
import type { AuthResposta } from './tipos';

/**
 * Sessão do aluno para as telas.
 * - Ao abrir o app: tenta renovar em silêncio com o refresh token do cofre.
 *   Sem internet, entra com os dados guardados e mostra as cópias locais.
 * - Login/cadastro: só aceita token com papel Estudante.
 * - Sair: POST /api/auth/logout e limpeza do cofre, cache e fila offline do usuário.
 */

type Estado = 'carregando' | 'anonimo' | 'logado';

interface ValorSessao {
  estado: Estado;
  usuario: UsuarioSessao | null;
  /** Aviso para a tela de login (sessão expirada, senha trocada, papel não permitido...). */
  aviso: string | null;
  limparAviso: () => void;
  entrar: (email: string, senha: string) => Promise<void>;
  cadastrar: (nome: string, email: string, senha: string) => Promise<void>;
  sair: (aviso?: string) => Promise<void>;
  /** Encerra só localmente (sessões já revogadas pela API: troca de senha, desativação). */
  encerrarLocal: (aviso?: string) => Promise<void>;
}

const Contexto = createContext<ValorSessao | null>(null);

async function limparTudo(usuario: UsuarioSessao | null) {
  conversaDuckBot.limpar();
  if (usuario) await limparDadosDoUsuario(usuario.id);
  await sessaoEstado.limpar();
}

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>('carregando');
  const [usuario, setUsuario] = useState<UsuarioSessao | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => sessaoEstado.aoMudar(() => setUsuario(sessaoEstado.usuario)), []);

  // Sessão que não pôde ser renovada no meio do uso (refresh vencido ou revogado).
  useEffect(() => {
    definirAoExpirarSessao(() => {
      setAviso('Sua sessão expirou. Entre novamente.');
      setEstado('anonimo');
    });
    return () => definirAoExpirarSessao(null);
  }, []);

  // Refresh silencioso ao abrir.
  useEffect(() => {
    let ativo = true;
    (async () => {
      const guardado = await sessaoEstado.lerUsuarioGuardado();
      const refresh = await sessaoEstado.lerRefresh();
      if (!guardado || !refresh) {
        if (ativo) setEstado('anonimo');
        return;
      }
      sessaoEstado.usuario = guardado;
      let renovou = false;
      try {
        renovou = await renovarSessao();
      } catch (erro) {
        if (erro instanceof PapelNaoPermitidoError) {
          await limparTudo(guardado);
          if (ativo) {
            setAviso(MENSAGEM_SO_ALUNOS);
            setEstado('anonimo');
          }
          return;
        }
      }
      // Sem internet o refresh continua no cofre: entra no modo offline com os dados guardados.
      const aindaTemRefresh = !!(await sessaoEstado.lerRefresh());
      if (!ativo) return;
      if (renovou || aindaTemRefresh) {
        sessaoEstado.usuario = sessaoEstado.usuario ?? guardado;
        setUsuario(sessaoEstado.usuario);
        await carregarFila();
        setEstado('logado');
      } else {
        await limparTudo(guardado);
        setAviso('Sua sessão expirou. Entre novamente.');
        setEstado('anonimo');
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  const aplicarResposta = useCallback(async (resposta: AuthResposta) => {
    try {
      await sessaoEstado.aplicar(resposta);
    } catch (erro) {
      if (erro instanceof PapelNaoPermitidoError) {
        // Conta da equipe: encerra a sessão recém-criada no servidor e não guarda nada.
        if (resposta.refreshToken) await authApi.logout(resposta.refreshToken).catch(() => undefined);
        throw new ApiError(MENSAGEM_SO_ALUNOS, 403);
      }
      throw erro;
    }
    setAviso(null);
    setUsuario(sessaoEstado.usuario);
    await carregarFila();
    setEstado('logado');
  }, []);

  const entrar = useCallback(
    async (email: string, senha: string) => aplicarResposta(await authApi.login(email.trim(), senha)),
    [aplicarResposta]
  );

  const cadastrar = useCallback(
    async (nome: string, email: string, senha: string) => aplicarResposta(await authApi.registrar(nome.trim(), email.trim(), senha)),
    [aplicarResposta]
  );

  const encerrarLocal = useCallback(async (novoAviso?: string) => {
    await limparTudo(sessaoEstado.usuario);
    setAviso(novoAviso ?? null);
    setEstado('anonimo');
  }, []);

  const sair = useCallback(
    async (novoAviso?: string) => {
      const refresh = await sessaoEstado.lerRefresh();
      if (refresh) await authApi.logout(refresh).catch(() => undefined);
      await encerrarLocal(novoAviso);
    },
    [encerrarLocal]
  );

  const valor = useMemo<ValorSessao>(
    () => ({ estado, usuario, aviso, limparAviso: () => setAviso(null), entrar, cadastrar, sair, encerrarLocal }),
    [estado, usuario, aviso, entrar, cadastrar, sair, encerrarLocal]
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao(): ValorSessao {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSessao precisa estar dentro de ProvedorSessao');
  return valor;
}
