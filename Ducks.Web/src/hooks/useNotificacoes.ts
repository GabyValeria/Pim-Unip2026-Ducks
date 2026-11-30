'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { alunoApi, curadoriaApi, moderacaoApi } from '@/lib/api/endpoints';
import { temPapel } from '@/lib/papeis';

export interface Notificacao {
  id: string;
  icone: string;
  titulo: string;
  texto: string;
  href: string;
}

/**
 * Notificações montadas a partir da situação real de cada perfil na API
 * (a API não tem uma tabela de notificações): provas em andamento, desafios novos,
 * conteúdos com correção pedida e fila de moderação.
 */
export function useNotificacoes() {
  const { usuario } = useAuth();
  const papeis = usuario?.papeis ?? [];
  const aluno = temPapel(papeis, 'Estudante');
  const curadoria = temPapel(papeis, 'Curador', 'Administrador');
  const moderacao = temPapel(papeis, 'Moderador', 'Administrador');

  const consulta = useQuery({
    queryKey: ['notificacoes', usuario?.id, papeis.join(',')],
    enabled: !!usuario,
    refetchInterval: 60_000,
    staleTime: 30_000,
    queryFn: async (): Promise<Notificacao[]> => {
      const lista: Notificacao[] = [];
      const tarefas: Promise<void>[] = [];

      if (aluno) {
        tarefas.push(
          alunoApi.tentativas({ status: 'EM_ANDAMENTO', pageSize: 10 }).then((r) => {
            for (const t of r.items)
              lista.push({ id: `prova-${t.provaUsuarioID}`, icone: 'ri-timer-line', titulo: 'Prova em andamento', texto: `Você começou "${t.titulo}" e ainda não finalizou.`, href: `/aluno/tentativas/${t.provaUsuarioID}` });
          }),
          alunoApi.desafios({ situacao: 'disponiveis', pageSize: 50 }).then((r) => {
            const novos = r.items.filter((d) => !d.statusParticipacao);
            if (novos.length)
              lista.push({ id: 'desafios', icone: 'ri-sword-line', titulo: 'Desafios disponíveis', texto: `${novos.length} desafio(s) aberto(s) para você participar.`, href: '/aluno/desafios' });
          })
        );
      }
      if (curadoria) {
        tarefas.push(
          Promise.all([
            curadoriaApi.trilhas(),
            curadoriaApi.questoes({ status: 'REJEITADO', pageSize: 1 }),
            curadoriaApi.simulados({ status: 'REJEITADO', pageSize: 1 })
          ]).then(([trilhas, questoes, simulados]) => {
            const total = trilhas.filter((t) => t.status === 'REJEITADO').length + questoes.total + simulados.total;
            if (total)
              lista.push({ id: 'rejeitados', icone: 'ri-edit-2-line', titulo: 'Correções pedidas pela moderação', texto: `${total} conteúdo(s) precisam de ajuste antes de voltar para revisão.`, href: '/curador' });
          })
        );
      }
      if (moderacao) {
        tarefas.push(
          moderacaoApi.pendentes({ pageSize: 1 }).then((r) => {
            if (r.total)
              lista.push({ id: 'fila', icone: 'ri-check-double-line', titulo: 'Conteúdos aguardando revisão', texto: `${r.total} item(ns) na fila de moderação.`, href: '/moderador/fila' });
          })
        );
      }
      const resultados = await Promise.allSettled(tarefas);
      if (resultados.every((r) => r.status === 'rejected') && resultados.length) throw (resultados[0] as PromiseRejectedResult).reason;
      return lista;
    }
  });

  return { ...consulta, itens: consulta.data ?? [], total: consulta.data?.length ?? 0 };
}
