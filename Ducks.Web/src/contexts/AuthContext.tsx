'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { authApi } from '@/lib/api/endpoints';
import { definirAoExpirarSessao, renovarSessao } from '@/lib/api/client';
import { ApiError } from '@/lib/api/erros';
import { sessao, usuarioDoToken, type UsuarioSessao } from '@/lib/api/sessao';
import { ehEquipe, temPapel } from '@/lib/papeis';
import { registrarEvento } from '@/lib/analytics';

type Status = 'carregando' | 'autenticado' | 'anonimo';
export type TipoAcesso = 'aluno' | 'equipe';

interface AuthContexto {
  status: Status;
  usuario: UsuarioSessao | null;
  entrar: (email: string, senha: string, tipo: TipoAcesso) => Promise<UsuarioSessao>;
  cadastrar: (nome: string, email: string, senha: string) => Promise<UsuarioSessao>;
  sair: (opcoes?: { silencioso?: boolean }) => Promise<void>;
  /** Encerra só a sessão local (ex.: depois de trocar a senha, a API já invalidou o token). */
  encerrarLocal: () => void;
  /** true logo depois de sair de propósito: as rotas protegidas não redirecionam por conta própria (quem saiu escolhe o destino). */
  saindo: boolean;
}

const Contexto = createContext<AuthContexto | null>(null);

/** Marca (sem dados pessoais) de que existe uma sessão a restaurar ao recarregar a página. */
const MARCA_SESSAO = 'ducks.sessao';
const marcar = (ativa: boolean) => {
  try {
    if (ativa) window.localStorage.setItem(MARCA_SESSAO, '1');
    else window.localStorage.removeItem(MARCA_SESSAO);
  } catch {
    /* armazenamento indisponível */
  }
};
const temMarca = () => {
  try {
    return window.localStorage.getItem(MARCA_SESSAO) === '1';
  } catch {
    return false;
  }
};

let restauracao: Promise<boolean> | null = null;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [usuario, setUsuario] = useState<UsuarioSessao | null>(sessao.usuario);
  const [status, setStatus] = useState<Status>(sessao.usuario ? 'autenticado' : 'carregando');
  const [saindo, setSaindo] = useState(false);
  const caminho = usePathname();
  useEffect(() => setSaindo(false), [caminho]);

  useEffect(() => {
    const parar = sessao.ouvir((u) => setUsuario(u));
    return () => {
      parar();
    };
  }, []);

  // Ao abrir ou recarregar o site, tenta restaurar a sessão pelo cookie HttpOnly da API.
  useEffect(() => {
    if (sessao.usuario) {
      setStatus('autenticado');
      return;
    }
    if (!temMarca()) {
      setStatus('anonimo');
      return;
    }
    restauracao ??= renovarSessao();
    let ativo = true;
    restauracao.then((ok) => {
      if (!ativo) return;
      if (!ok) marcar(false);
      setStatus(ok ? 'autenticado' : 'anonimo');
    });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (usuario) setStatus('autenticado');
    else if (status === 'autenticado') setStatus('anonimo');
  }, [usuario, status]);

  const encerrarLocal = useCallback(() => {
    setSaindo(true);
    sessao.limpar();
    marcar(false);
    restauracao = null;
    queryClient.clear();
  }, [queryClient]);

  // Sessão que não pôde ser renovada: volta ao login certo, guardando a página para retornar depois.
  useEffect(() => {
    definirAoExpirarSessao(() => {
      const caminho = window.location.pathname;
      const equipe = /^\/(admin|curador|moderador)/.test(caminho);
      encerrarLocal();
      window.location.assign(`${equipe ? '/login/equipe' : '/login'}?expirada=1&proximo=${encodeURIComponent(caminho)}`);
    });
    return () => definirAoExpirarSessao(null);
  }, [encerrarLocal]);

  const sair = useCallback(
    async ({ silencioso = false } = {}) => {
      const csrf = sessao.csrf;
      try {
        if (csrf) await authApi.logout(csrf);
      } catch {
        // Mesmo se a API estiver fora do ar, a sessão local é encerrada.
      }
      encerrarLocal();
      if (!silencioso) registrarEvento('logout');
    },
    [encerrarLocal]
  );

  const entrar = useCallback(
    async (email: string, senha: string, tipo: TipoAcesso) => {
      const resposta = await authApi.login(email.trim(), senha);
      // Entradas separadas: aluno pelo /login, equipe pelo /login/equipe.
      // O perfil é conferido ANTES de abrir a sessão; se for a entrada errada, a sessão criada pela API é revogada.
      const previa = usuarioDoToken(resposta.token, resposta);
      const permitido = !!previa && (tipo === 'aluno' ? temPapel(previa.papeis, 'Estudante') : ehEquipe(previa.papeis));
      if (!permitido) {
        if (resposta.csrfToken) await authApi.logout(resposta.csrfToken).catch(() => undefined);
        throw new ApiError(
          tipo === 'aluno'
            ? 'Esta conta é da equipe (administrador, curador ou moderador). Use o Acesso administrativo.'
            : 'Esta conta é de aluno. Use o login do aluno.',
          403
        );
      }
      const u = sessao.aplicar(resposta);
      marcar(true);
      queryClient.clear();
      registrarEvento('login', { method: tipo });
      return u;
    },
    [queryClient]
  );

  const cadastrar = useCallback(
    async (nome: string, email: string, senha: string) => {
      const resposta = await authApi.registrar(nome.trim(), email.trim(), senha);
      const u = sessao.aplicar(resposta);
      marcar(true);
      queryClient.clear();
      registrarEvento('sign_up', { method: 'email' });
      return u;
    },
    [queryClient]
  );

  const valor = useMemo(() => ({ status, usuario, entrar, cadastrar, sair, encerrarLocal, saindo }), [status, usuario, entrar, cadastrar, sair, encerrarLocal, saindo]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAuth() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return ctx;
}
