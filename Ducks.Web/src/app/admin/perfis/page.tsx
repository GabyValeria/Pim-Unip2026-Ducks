'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import type { UsuarioAdmin } from '@/types/api';

/**
 * Matriz de permissões: reflete as políticas da Ducks.Api (Program.cs):
 * AdminOnly = Administrador; ContentManagement = Administrador + Curador; Moderation = Administrador + Moderador;
 * rotas do aluno exigem login (Estudante). A API é quem aplica; esta tabela só explica.
 */
const PAPEIS = ['Administrador', 'Curador', 'Moderador', 'Estudante'] as const;
const MATRIZ: { area: string; politica: string; permitidos: (typeof PAPEIS)[number][] }[] = [
  { area: 'Estudar trilhas, fazer simulados, desafios e usar o Duck Bot', politica: 'Authorize (qualquer login; o site abre esta área só para Estudante)', permitidos: ['Estudante'] },
  { area: 'Criar e editar trilhas, módulos, aulas, questões, simulados e categorias', politica: 'ContentManagement', permitidos: ['Administrador', 'Curador'] },
  { area: 'Aprovar, pedir correção ou remover conteúdo', politica: 'Moderation', permitidos: ['Administrador', 'Moderador'] },
  { area: 'Usuários, perfis, bloqueio e criação da equipe', politica: 'AdminOnly', permitidos: ['Administrador'] },
  { area: 'Gamificação (conquistas e desafios), XP manual', politica: 'AdminOnly', permitidos: ['Administrador'] },
  { area: 'Configurações, auditoria, métricas e assistente de IA', politica: 'AdminOnly', permitidos: ['Administrador'] },
  { area: 'Perfil próprio, troca de senha, exportar dados (LGPD)', politica: 'Authorize (qualquer login)', permitidos: ['Administrador', 'Curador', 'Moderador', 'Estudante'] }
];

async function todosUsuarios() {
  const lista: UsuarioAdmin[] = [];
  for (let page = 1; page <= 20; page++) {
    const r = await adminApi.usuarios({ page, pageSize: 100 });
    lista.push(...r.items);
    if (lista.length >= r.total || !r.items.length) return { lista, total: r.total };
  }
  return { lista, total: lista.length };
}

export default function PaginaPerfis() {
  const papeis = useQuery({ queryKey: chaves.admin.papeis, queryFn: adminApi.papeis });
  const usuarios = useQuery({ queryKey: [...chaves.admin.usuarios, 'todos'], queryFn: todosUsuarios });
  const contar = (nome: string) => usuarios.data?.lista.filter((u) => u.roles.includes(nome)).length;

  return (
    <>
      <title>Perfis e Permissões | Ducks</title>
      <CabecalhoPagina titulo="Perfis e Permissões" descricao="Os quatro perfis do Ducks e o que cada um pode fazer. Para mudar o perfil de alguém, use Usuários." acoes={<Link href="/admin/usuarios" className="btn btn-pequeno">Ir para Usuários</Link>} />
      <section className="table-card">
        <h2 style={{ fontSize: '1.2rem' }}>Perfis cadastrados</h2>
        <Consulta consulta={papeis}>
          {(lista) =>
            lista.length ? (
              <table className="modern-table tabela-rotulada">
                <thead>
                  <tr>
                    <th scope="col">Perfil</th>
                    <th scope="col">Descrição</th>
                    <th scope="col">Usuários</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((p) => (
                    <tr key={p.papelID}>
                      <td data-label="Perfil" style={{ fontWeight: 600 }}>
                        {p.nomePapel}
                      </td>
                      <td data-label="Descrição">{p.descricao || '—'}</td>
                      <td data-label="Usuários">{usuarios.isPending ? '...' : (contar(p.nomePapel) ?? '—')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Vazio texto="Nenhum perfil na tabela Papeis. Rode o script do banco." icone="ri-shield-line" />
            )
          }
        </Consulta>
      </section>
      <section className="table-card secao">
        <h2 style={{ fontSize: '1.2rem' }}>Matriz de permissões</h2>
        <p className="muted">Quem confere cada permissão é a API, em todas as requisições. Esconder um botão no site não basta para dar ou tirar acesso.</p>
        <div>
          <table className="modern-table" tabIndex={0} aria-label="Matriz de permissões (role para o lado no celular)">
            <caption className="sr-only">O que cada perfil pode fazer</caption>
            <thead>
              <tr>
                <th scope="col">Área</th>
                {PAPEIS.map((p) => (
                  <th scope="col" key={p} style={{ textAlign: 'center' }}>
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MATRIZ.map((l) => (
                <tr key={l.area}>
                  <th scope="row" style={{ fontWeight: 500, textAlign: 'left' }}>
                    {l.area}
                    <br />
                    <small className="muted">Regra na API: {l.politica}</small>
                  </th>
                  {PAPEIS.map((p) => {
                    const ok = l.permitidos.includes(p);
                    return (
                      <td key={p} style={{ textAlign: 'center' }}>
                        <i className={ok ? 'ri-checkbox-circle-fill' : 'ri-close-circle-line'} aria-hidden="true" style={{ color: ok ? '#16a34a' : '#9ca3af', fontSize: '1.3rem' }} />
                        <span className="sr-only">{ok ? 'Permitido' : 'Não permitido'}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
