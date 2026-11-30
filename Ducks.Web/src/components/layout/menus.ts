import type { Papel } from '@/types/api';
import { temPapel } from '@/lib/papeis';

export interface ItemMenu {
  href: string;
  texto: string;
  icone: string;
  /** Marca como ativo só quando o caminho é exatamente este. */
  exato?: boolean;
}
export interface SecaoMenu {
  titulo: string;
  itens: ItemMenu[];
}

/** Menu lateral montado a partir dos papéis do usuário (o back-end confere cada ação de novo). */
export function montarMenu(papeis: Papel[]): SecaoMenu[] {
  const secoes: SecaoMenu[] = [];
  if (temPapel(papeis, 'Estudante'))
    secoes.push({
      titulo: 'Estudos',
      itens: [
        { href: '/aluno', texto: 'Dashboard', icone: 'ri-home-5-fill', exato: true },
        { href: '/aluno/trilhas', texto: 'Cursos e Trilhas', icone: 'ri-book-open-fill' },
        { href: '/aluno/simulados', texto: 'Provas e Simulados', icone: 'ri-file-list-3-fill' },
        { href: '/aluno/desempenho', texto: 'Desempenho', icone: 'ri-line-chart-fill' },
        { href: '/aluno/desafios', texto: 'Metas e Desafios', icone: 'ri-focus-3-fill' },
        { href: '/aluno/conquistas', texto: 'Conquistas', icone: 'ri-trophy-fill' },
        { href: '/aluno/duckbot', texto: 'Duck Bot', icone: 'ri-robot-2-fill' }
      ]
    });
  if (temPapel(papeis, 'Administrador'))
    secoes.push({
      titulo: 'Administração',
      itens: [
        { href: '/admin', texto: 'Visão Geral', icone: 'ri-bar-chart-box-fill', exato: true },
        { href: '/admin/usuarios', texto: 'Usuários', icone: 'ri-group-fill' },
        { href: '/admin/perfis', texto: 'Perfis e Permissões', icone: 'ri-shield-check-fill' },
        { href: '/admin/gamificacao', texto: 'Gamificação', icone: 'ri-medal-fill' },
        { href: '/admin/configuracoes', texto: 'Configurações', icone: 'ri-settings-4-fill' },
        { href: '/admin/auditoria', texto: 'Auditoria', icone: 'ri-file-shield-2-fill' },
        { href: '/admin/assistente', texto: 'Assistente de IA', icone: 'ri-sparkling-2-fill' }
      ]
    });
  if (temPapel(papeis, 'Curador', 'Administrador'))
    secoes.push({
      titulo: 'Curadoria',
      itens: [
        { href: '/curador', texto: 'Painel do Curador', icone: 'ri-dashboard-line', exato: true },
        { href: '/curador/trilhas', texto: 'Trilhas e Aulas', icone: 'ri-book-open-line' },
        { href: '/curador/questoes', texto: 'Banco de Questões', icone: 'ri-question-answer-line' },
        { href: '/curador/simulados', texto: 'Simulados', icone: 'ri-file-list-3-line' },
        { href: '/curador/categorias', texto: 'Categorias', icone: 'ri-price-tag-3-line' }
      ]
    });
  if (temPapel(papeis, 'Moderador', 'Administrador'))
    secoes.push({
      titulo: 'Moderação',
      itens: [
        { href: '/moderador', texto: 'Painel do Moderador', icone: 'ri-shield-user-line', exato: true },
        { href: '/moderador/fila', texto: 'Validar Conteúdo', icone: 'ri-check-double-line' },
        { href: '/moderador/historico', texto: 'Histórico', icone: 'ri-history-line' }
      ]
    });
  secoes.push({
    titulo: 'Conta',
    itens: [
      { href: '/notificacoes', texto: 'Notificações', icone: 'ri-notification-3-fill' },
      { href: '/perfil', texto: 'Perfil e Configurações', icone: 'ri-settings-3-fill' }
    ]
  });
  return secoes;
}
