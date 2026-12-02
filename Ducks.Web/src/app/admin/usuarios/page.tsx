'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useState, type FormEvent } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { data, numero } from '@/lib/formatacao';
import { regras, temErros, validar } from '@/lib/validacao';
import { useAuth } from '@/contexts/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Confirmacao, Dialogo } from '@/components/ui/Dialogo';
import { CampoSelecao, CampoTexto } from '@/components/ui/Campo';
import { Paginacao } from '@/components/ui/Paginacao';
import type { UsuarioAdmin } from '@/types/api';
import { SolicitacoesPapel } from '@/components/admin/SolicitacoesPapel';

function GestaoUsuarios() {
  const params = useSearchParams();
  const { usuario } = useAuth();
  const [busca, setBusca] = useState(params.get('q') ?? '');
  const [pagina, setPagina] = useState(1);
  const termo = useDebounce(busca.trim(), 350);
  const filtro = { search: termo || undefined, page: pagina, pageSize: 20 };
  const usuarios = useQuery({ queryKey: [...chaves.admin.usuarios, filtro], queryFn: () => adminApi.usuarios(filtro), placeholderData: keepPreviousData });
  const [bloqueio, setBloqueio] = useState<UsuarioAdmin | null>(null);
  const [papel, setPapel] = useState<UsuarioAdmin | null>(null);
  const [xp, setXp] = useState<UsuarioAdmin | null>(null);
  const [novo, setNovo] = useState(false);

  const bloquear = useMutacao((u: UsuarioAdmin) => adminApi.bloquear(u.usuarioID, !u.isBlocked), {
    sucesso: () => (bloqueio?.isBlocked ? 'Usuário desbloqueado.' : 'Usuário bloqueado.'),
    invalidar: [chaves.admin.tudo],
    aoConcluir: () => setBloqueio(null)
  });

  return (
    <>
      <title>Usuários | Ducks</title>
      <CabecalhoPagina
        titulo="Gerenciamento de Usuários"
        descricao="Busque contas, altere perfis, bloqueie acessos e cadastre a equipe."
        acoes={
          <button type="button" className="btn btn-pequeno" onClick={() => setNovo(true)}>
            <i className="ri-user-add-line" aria-hidden="true" /> Novo membro da equipe
          </button>
        }
      />
      <div className="filtros" role="search">
        <div className="campo">
          <label htmlFor="busca-usuarios">Buscar por nome ou e-mail</label>
          <input id="busca-usuarios" type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1); }} />
        </div>
      </div>
      <section className="table-card">
        <Consulta consulta={usuarios}>
          {(r) =>
            r.items.length ? (
              <>
                <table className="modern-table tabela-rotulada">
                  <thead>
                    <tr>
                      <th scope="col">Nome</th>
                      <th scope="col">Perfil</th>
                      <th scope="col">Cadastro</th>
                      <th scope="col">Situação</th>
                      <th scope="col">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.items.map((u) => {
                      const eu = String(u.usuarioID) === String(usuario?.id);
                      return (
                        <tr key={u.usuarioID}>
                          <td data-label="Nome" className="texto-curto">
                            <strong>{u.nomeUsuario}</strong> {eu && <span className="selo selo-info">Você</span>}
                            <br />
                            <small className="muted">{u.email}</small>
                          </td>
                          <td data-label="Perfil">{u.roles.length ? u.roles.join(', ') : <span className="muted">Sem perfil</span>}</td>
                          <td data-label="Cadastro">{data(u.criadoEm)}</td>
                          <td data-label="Situação">
                            {u.isBlocked ? (
                              <span className="selo selo-rejeitado">
                                <i className="ri-lock-line" aria-hidden="true" /> Bloqueado
                              </span>
                            ) : (
                              <span className="selo selo-aprovado">
                                <i className="ri-check-line" aria-hidden="true" /> Ativo
                              </span>
                            )}
                          </td>
                          <td data-label="Ações">
                            <div className="acoes-linha">
                              <button type="button" className="btn-action btn-edit" onClick={() => setPapel(u)} disabled={eu} title={eu ? 'Você não pode mudar o próprio perfil' : undefined}>
                                Perfil
                              </button>
                              {u.roles.includes('Estudante') && (
                                <button type="button" className="btn-action btn-read" onClick={() => setXp(u)}>
                                  XP
                                </button>
                              )}
                              <button type="button" className={`btn-action ${u.isBlocked ? 'btn-approve' : 'btn-reject'}`} onClick={() => setBloqueio(u)} disabled={eu} title={eu ? 'Você não pode bloquear a própria conta' : undefined}>
                                {u.isBlocked ? 'Desbloquear' : 'Bloquear'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <Paginacao pagina={r.page} tamanho={r.pageSize} total={r.total} aoMudar={setPagina} />
              </>
            ) : (
              <Vazio texto={termo ? 'Nenhum usuário encontrado.' : 'Nenhum usuário cadastrado.'} icone="ri-group-line" />
            )
          }
        </Consulta>
      </section>

      <Confirmacao
        aberto={!!bloqueio}
        titulo={bloqueio?.isBlocked ? 'Desbloquear usuário?' : 'Bloquear usuário?'}
        mensagem={
          <p>
            {bloqueio?.isBlocked ? (
              <>
                <strong>{bloqueio?.nomeUsuario}</strong> poderá entrar de novo na plataforma.
              </>
            ) : (
              <>
                <strong>{bloqueio?.nomeUsuario}</strong> não conseguirá mais entrar. O histórico e o XP são mantidos.
              </>
            )}
          </p>
        }
        textoConfirmar={bloqueio?.isBlocked ? 'Desbloquear' : 'Bloquear'}
        perigo={!bloqueio?.isBlocked}
        ocupado={bloquear.isPending}
        aoConfirmar={() => bloqueio && bloquear.mutate(bloqueio)}
        aoCancelar={() => setBloqueio(null)}
      />
      {papel && <TrocarPerfil usuario={papel} aoFechar={() => setPapel(null)} />}
      {xp && <AjustarXp usuario={xp} aoFechar={() => setXp(null)} />}
      {novo && <NovoMembro aoFechar={() => setNovo(false)} />}
    </>
  );
}

function TrocarPerfil({ usuario, aoFechar }: { usuario: UsuarioAdmin; aoFechar: () => void }) {
  const papeis = useQuery({ queryKey: chaves.admin.papeis, queryFn: adminApi.papeis });
  const [papelID, setPapelID] = useState('');
  const atual = papeis.data?.find((p) => usuario.roles.includes(p.nomePapel));
  const escolhido = papelID ? Number(papelID) : atual?.papelID;
  const salvar = useMutacao(() => adminApi.atribuirPapel(usuario.usuarioID, escolhido as number), {
    sucesso: 'Perfil atualizado. Vale a partir do próximo login do usuário.',
    invalidar: [chaves.admin.tudo],
    aoConcluir: aoFechar
  });
  return (
    <Dialogo aberto aoFechar={aoFechar} titulo={`Perfil de ${usuario.nomeUsuario}`} descricao="Cada usuário tem um perfil. O novo perfil substitui o atual.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          salvar.mutate();
        }}
      >
        <CampoSelecao rotulo="Perfil" value={escolhido ? String(escolhido) : ''} onChange={(e) => setPapelID(e.target.value)}>
          {(papeis.isPending || !escolhido) && <option value="">{papeis.isPending ? 'Carregando...' : 'Selecione'}</option>}
          {papeis.data?.map((p) => (
            <option key={p.papelID} value={p.papelID}>
              {p.nomePapel}
              {p.descricao ? ` — ${p.descricao}` : ''}
            </option>
          ))}
        </CampoSelecao>
        <div className="dialogo-acoes">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={salvar.isPending}>
            Cancelar
          </button>
          <button type="submit" className="botao-primario" disabled={salvar.isPending || !escolhido || escolhido === atual?.papelID} aria-busy={salvar.isPending}>
            {salvar.isPending ? 'Salvando...' : 'Salvar perfil'}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}

function AjustarXp({ usuario, aoFechar }: { usuario: UsuarioAdmin; aoFechar: () => void }) {
  const atual = useQuery({ queryKey: [...chaves.admin.usuarios, 'xp', usuario.usuarioID], queryFn: () => adminApi.xpUsuario(usuario.usuarioID), retry: false });
  const [quantidade, setQuantidade] = useState('');
  const [motivo, setMotivo] = useState('');
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const salvar = useMutacao(() => adminApi.adicionarXp(usuario.usuarioID, Number(quantidade), motivo.trim()), {
    sucesso: 'XP ajustado.',
    invalidar: [chaves.admin.tudo],
    aoConcluir: aoFechar
  });
  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({
      quantidade: regras.inteiro(quantidade, -10000, 10000) ?? (Number(quantidade) === 0 ? 'Informe um valor diferente de zero.' : null),
      motivo: regras.tamanho(motivo, 3, 250, 'O motivo')
    });
    setErros(r);
    if (!temErros(r)) salvar.mutate();
  }
  return (
    <Dialogo aberto aoFechar={aoFechar} titulo={`XP de ${usuario.nomeUsuario}`} descricao="Ajuste manual (bônus ou correção). Fica registrado no histórico de XP do aluno.">
      <p style={{ marginBottom: 14 }}>
        <strong>XP atual:</strong> {atual.isPending ? 'carregando...' : atual.data ? `${numero(atual.data.totalXP)} XP · nível ${atual.data.nivelAtualID}` : '0 XP (ainda sem registro)'}
      </p>
      <form onSubmit={enviar} noValidate>
        <CampoTexto rotulo="Quantidade de XP" type="number" min={-10000} max={10000} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} erro={erros.quantidade} dica="Use número negativo para retirar XP." />
        <CampoTexto rotulo="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} erro={erros.motivo} maxLength={250} />
        <div className="dialogo-acoes">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={salvar.isPending}>
            Cancelar
          </button>
          <button type="submit" className="botao-primario" disabled={salvar.isPending} aria-busy={salvar.isPending}>
            {salvar.isPending ? 'Salvando...' : 'Aplicar'}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}

function NovoMembro({ aoFechar }: { aoFechar: () => void }) {
  const papeis = useQuery({ queryKey: chaves.admin.papeis, queryFn: adminApi.papeis });
  const [v, setV] = useState({ nome: '', email: '', senha: '', papel: '' });
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const mudar = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));
  const criar = useMutacao(() => adminApi.criarUsuario({ nomeUsuario: v.nome.trim(), email: v.email.trim(), senha: v.senha, papelID: Number(v.papel) }), {
    sucesso: 'Conta criada. Passe a senha provisória à pessoa por um canal seguro e peça que ela troque no primeiro acesso.',
    invalidar: [chaves.admin.tudo],
    aoConcluir: aoFechar
  });
  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({
      nome: regras.tamanho(v.nome, 2, 100, 'O nome'),
      email: regras.email(v.email),
      senha: regras.senhaNova(v.senha),
      papel: v.papel ? null : 'Escolha o perfil.'
    });
    setErros(r);
    if (!temErros(r)) criar.mutate();
  }
  return (
    <Dialogo aberto aoFechar={aoFechar} titulo="Novo membro da equipe" descricao="Para curadores, moderadores e administradores. Alunos se cadastram sozinhos pelo site.">
      <form onSubmit={enviar} noValidate>
        <CampoTexto rotulo="Nome" value={v.nome} onChange={mudar('nome')} erro={erros.nome} maxLength={100} autoComplete="off" />
        <CampoTexto rotulo="E-mail" type="email" value={v.email} onChange={mudar('email')} erro={erros.email} maxLength={150} autoComplete="off" />
        <CampoTexto rotulo="Senha provisória" type="password" value={v.senha} onChange={mudar('senha')} erro={erros.senha} autoComplete="new-password" dica="De 8 a 128 caracteres." />
        <CampoSelecao rotulo="Perfil" value={v.papel} onChange={mudar('papel')} erro={erros.papel}>
          <option value="">{papeis.isPending ? 'Carregando...' : 'Selecione'}</option>
          {papeis.data?.map((p) => (
            <option key={p.papelID} value={p.papelID}>
              {p.nomePapel}
            </option>
          ))}
        </CampoSelecao>
        <div className="dialogo-acoes">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={criar.isPending}>
            Cancelar
          </button>
          <button type="submit" className="botao-primario" disabled={criar.isPending} aria-busy={criar.isPending}>
            {criar.isPending ? 'Criando...' : 'Criar conta'}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}

export default function PaginaUsuarios() {
  return (
    <Suspense>
      <GestaoUsuarios />
      <SolicitacoesPapel />
    </Suspense>
  );
}
