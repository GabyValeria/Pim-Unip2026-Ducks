import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { local } from './armazenamento';
import { alunoApi } from './endpoints';
import { aoSincronizar, chaveDoUsuario, comCache } from './offline';

/**
 * XP do cabeçalho e notificações.
 * A API não tem tabela de notificações: igual ao site (useNotificacoes), elas são montadas a partir
 * da situação real do aluno: provas em andamento, desafios novos e desafios prontos para concluir.
 * Atualiza a cada 60 s com o app aberto, ao voltar para o app e depois de sincronizar a fila.
 */

export interface Notificacao {
  id: string;
  icone: 'timer-outline' | 'flag-outline' | 'trophy-outline';
  titulo: string;
  texto: string;
  destino: { pathname: string; params?: Record<string, string> };
}

interface ValorResumo {
  xp: number | null;
  notificacoes: Notificacao[];
  naoLidas: number;
  carregandoNotificacoes: boolean;
  erroNotificacoes: boolean;
  recarregar: () => Promise<void>;
  marcarLidas: () => void;
  definirXp: (xp: number) => void;
}

const Contexto = createContext<ValorResumo | null>(null);

async function montarNotificacoes(): Promise<Notificacao[]> {
  const lista: Notificacao[] = [];
  const [andamento, disponiveis, participando] = await Promise.allSettled([
    alunoApi.tentativas({ status: 'EM_ANDAMENTO', pageSize: 10 }),
    alunoApi.desafios({ situacao: 'disponiveis', pageSize: 50 }),
    alunoApi.desafios({ situacao: 'participando', pageSize: 50 }),
  ]);
  if (andamento.status === 'fulfilled')
    for (const t of andamento.value.items)
      lista.push({
        id: `prova-${t.provaUsuarioID}`,
        icone: 'timer-outline',
        titulo: 'Prova em andamento',
        texto: `Você começou "${t.titulo}" e ainda não finalizou.`,
        destino: { pathname: '/prova/[id]', params: { id: String(t.provaUsuarioID) } },
      });
  if (disponiveis.status === 'fulfilled') {
    const novos = disponiveis.value.items.filter((d) => !d.statusParticipacao);
    if (novos.length)
      lista.push({
        id: `desafios-${novos.map((d) => d.desafioID).join('-')}`,
        icone: 'flag-outline',
        titulo: 'Desafios disponíveis',
        texto: `${novos.length} desafio(s) aberto(s) para você participar.`,
        destino: { pathname: '/desafios' },
      });
  }
  if (participando.status === 'fulfilled') {
    const progresso = await Promise.allSettled(participando.value.items.map((d) => alunoApi.progressoDesafio(d.desafioID)));
    progresso.forEach((p, i) => {
      if (p.status === 'fulfilled' && p.value.podeConcluir) {
        const d = participando.value.items[i];
        lista.push({
          id: `concluir-${d.desafioID}`,
          icone: 'trophy-outline',
          titulo: 'Desafio cumprido!',
          texto: `"${d.nome}" está pronto para concluir e render ${d.recompensaXP} XP.`,
          destino: { pathname: '/desafios' },
        });
      }
    });
  }
  if ([andamento, disponiveis, participando].every((r) => r.status === 'rejected')) throw (andamento as PromiseRejectedResult).reason;
  return lista;
}

export function ProvedorResumo({ ativo, children }: { ativo: boolean; children: ReactNode }) {
  const [xp, setXp] = useState<number | null>(null);
  const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);
  const [lidas, setLidas] = useState<string[]>([]);
  const [carregandoNotificacoes, setCarregando] = useState(false);
  const [erroNotificacoes, setErro] = useState(false);

  const recarregar = useCallback(async () => {
    if (!ativo) return;
    setCarregando(true);
    const [x, n] = await Promise.allSettled([comCache('xp', alunoApi.meuXp), comCache('notificacoes', montarNotificacoes)]);
    if (x.status === 'fulfilled') setXp(x.value.dados.totalXP);
    if (n.status === 'fulfilled') {
      setNotificacoes(n.value.dados);
      setErro(false);
    } else setErro(true);
    setCarregando(false);
  }, [ativo]);

  useEffect(() => {
    if (!ativo) return;
    local.lerJson<string[]>(chaveDoUsuario('notificacoesLidas')).then((l) => setLidas(l ?? []));
    const primeira = setTimeout(() => void recarregar(), 0);
    const intervalo = setInterval(() => void recarregar(), 60_000);
    const app = AppState.addEventListener('change', (s) => s === 'active' && void recarregar());
    const sinc = aoSincronizar(() => void recarregar());
    return () => {
      clearTimeout(primeira);
      clearInterval(intervalo);
      app.remove();
      sinc();
    };
  }, [ativo, recarregar]);

  const marcarLidas = useCallback(() => {
    const ids = notificacoes.map((n) => n.id);
    setLidas(ids);
    void local.gravarJson(chaveDoUsuario('notificacoesLidas'), ids);
  }, [notificacoes]);

  const valor = useMemo<ValorResumo>(
    () => ({
      // Depois de sair da conta, nada do usuário anterior aparece.
      xp: ativo ? xp : null,
      notificacoes: ativo ? notificacoes : [],
      naoLidas: ativo ? notificacoes.filter((n) => !lidas.includes(n.id)).length : 0,
      carregandoNotificacoes,
      erroNotificacoes,
      recarregar,
      marcarLidas,
      definirXp: setXp,
    }),
    [ativo, xp, notificacoes, lidas, carregandoNotificacoes, erroNotificacoes, recarregar, marcarLidas]
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useResumo(): ValorResumo {
  const v = useContext(Contexto);
  if (!v) throw new Error('useResumo precisa estar dentro de ProvedorResumo');
  return v;
}
