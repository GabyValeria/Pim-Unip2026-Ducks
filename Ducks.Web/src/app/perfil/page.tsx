'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { contaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { sessao } from '@/lib/api/sessao';
import { data, iniciais, numero } from '@/lib/formatacao';
import { regras, temErros, validar } from '@/lib/validacao';
import { NOME_PAPEL, ehEquipe } from '@/lib/papeis';
import { useAuth } from '@/contexts/AuthContext';
import { useTema, type Tema } from '@/contexts/TemaContext';
import { useAvisos } from '@/contexts/AvisosContext';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta } from '@/components/ui/Estado';
import { CampoTexto } from '@/components/ui/Campo';
import { Dialogo } from '@/components/ui/Dialogo';
import { PreferenciasCookies } from '@/components/cookies/PreferenciasCookies';
import { registrarEvento } from '@/lib/analytics';
import { SolicitarPapel } from '@/components/perfil/SolicitarPapel';

/** Perfil e configurações (configuracoes.html) para qualquer perfil logado. */
export default function PaginaPerfil() {
  const conta = useQuery({ queryKey: chaves.conta, queryFn: contaApi.obter });
  return (
    <>
      <title>Perfil e Configurações | Ducks</title>
      <CabecalhoPagina titulo="Perfil e Configurações" descricao="Seus dados, sua senha, a aparência do site e a sua privacidade." />
      <div className="settings-grid">
        <Consulta consulta={conta}>{(c) => <DadosConta nome={c.nomeUsuario} email={c.email} papeis={c.papeis} criadoEm={c.criadoEm} xp={c.totalXP} nivel={c.nivelAtualID} />}</Consulta>
        <TrocarSenha />
        <SolicitarPapel />
        <Aparencia />
        <section className="setting-section" aria-labelledby="titulo-cookies">
          <h2 id="titulo-cookies" style={{ fontSize: '1.2rem' }}>
            Cookies e privacidade
          </h2>
          <p className="config-nota" style={{ marginTop: 6 }}>
            Você pode mudar ou retirar seu consentimento a qualquer momento.
          </p>
          <PreferenciasCookies />
        </section>
        <MeusDados />
        <Sessao />
      </div>
    </>
  );
}

function DadosConta({ nome, email, papeis, criadoEm, xp, nivel }: { nome: string; email: string; papeis: string[]; criadoEm: string; xp: number; nivel: number }) {
  const [valor, setValor] = useState(nome);
  const [erro, setErro] = useState<string | null>(null);
  const salvar = useMutacao((n: string) => contaApi.atualizarPerfil(n), {
    sucesso: 'Nome atualizado.',
    invalidar: [chaves.conta],
    aoConcluir: (r) => sessao.atualizarNome(r.nomeUsuario)
  });
  const { usuario } = useAuth();
  const aluno = !ehEquipe(usuario?.papeis);

  function aoSalvar(e: FormEvent) {
    e.preventDefault();
    const msg = regras.tamanho(valor, 2, 100, 'O nome');
    setErro(msg);
    if (!msg) salvar.mutate(valor.trim());
  }

  return (
    <section className="setting-section" aria-labelledby="titulo-conta">
      <h2 id="titulo-conta" style={{ fontSize: '1.2rem', marginBottom: 14 }}>
        Minha conta
      </h2>
      <div className="user-header">
        <span className="avatar" aria-hidden="true" style={{ width: 50, height: 50, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}>
          {iniciais(nome)}
        </span>
        <div style={{ minWidth: 0 }}>
          <strong style={{ display: 'block', overflowWrap: 'anywhere' }}>{nome}</strong>
          <small style={{ overflowWrap: 'anywhere' }}>{email}</small>
        </div>
      </div>
      <ul style={{ listStyle: 'none', padding: 0, margin: '16px 0', lineHeight: 1.9 }}>
        <li>
          <strong>Perfil:</strong> {papeis.map((p) => NOME_PAPEL[p as keyof typeof NOME_PAPEL] ?? p).join(', ')}
        </li>
        <li>
          <strong>Conta criada em:</strong> {data(criadoEm)}
        </li>
        {aluno && (
          <li>
            <strong>Nível e XP:</strong> Nível {nivel} · {numero(xp)} XP
          </li>
        )}
      </ul>
      <form onSubmit={aoSalvar} noValidate>
        <CampoTexto rotulo="Nome exibido" value={valor} onChange={(e) => setValor(e.target.value)} erro={erro} maxLength={100} autoComplete="name" required />
        <button type="submit" className="btn-submit" disabled={salvar.isPending || valor.trim() === nome} aria-busy={salvar.isPending}>
          {salvar.isPending ? 'Salvando...' : 'Salvar nome'}
        </button>
      </form>
      <p className="config-nota" style={{ marginTop: 10 }}>
        Para trocar o e-mail, fale com a administração da plataforma.
      </p>
    </section>
  );
}

function TrocarSenha() {
  const { encerrarLocal, usuario } = useAuth();
  const router = useRouter();
  const avisos = useAvisos();
  const [campos, setCampos] = useState({ atual: '', nova: '', confirmar: '' });
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const trocar = useMutacao(() => contaApi.trocarSenha(campos.atual, campos.nova), {
    aoConcluir: () => {
      const equipe = ehEquipe(usuario?.papeis);
      avisos.sucesso('Senha alterada. Entre de novo com a nova senha.');
      encerrarLocal();
      router.replace(equipe ? '/login/equipe?senha=alterada' : '/login?senha=alterada');
    }
  });

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({
      atual: regras.obrigatorio(campos.atual, 'Informe a senha atual.'),
      nova: regras.senhaNova(campos.nova),
      confirmar: regras.confirmacao(campos.nova, campos.confirmar)
    });
    setErros(r);
    if (!temErros(r)) trocar.mutate();
  }

  const mudar = (k: keyof typeof campos) => (e: { target: { value: string } }) => setCampos((c) => ({ ...c, [k]: e.target.value }));

  return (
    <section className="setting-section" aria-labelledby="titulo-senha">
      <h2 id="titulo-senha" style={{ fontSize: '1.2rem', marginBottom: 14 }}>
        Trocar senha
      </h2>
      <form onSubmit={aoEnviar} noValidate>
        <CampoTexto rotulo="Senha atual" type="password" value={campos.atual} onChange={mudar('atual')} erro={erros.atual} autoComplete="current-password" required />
        <CampoTexto rotulo="Nova senha" type="password" value={campos.nova} onChange={mudar('nova')} erro={erros.nova} autoComplete="new-password" dica="De 8 a 128 caracteres." required />
        <CampoTexto rotulo="Confirme a nova senha" type="password" value={campos.confirmar} onChange={mudar('confirmar')} erro={erros.confirmar} autoComplete="new-password" required />
        <button type="submit" className="btn-submit" disabled={trocar.isPending} aria-busy={trocar.isPending}>
          {trocar.isPending ? 'Alterando...' : 'Alterar senha'}
        </button>
      </form>
      <p className="config-nota" style={{ marginTop: 10 }}>
        Ao trocar a senha, todas as sessões abertas em outros aparelhos são encerradas.
      </p>
    </section>
  );
}

function Aparencia() {
  const { tema, definirTema } = useTema();
  const opcoes: { valor: Tema; texto: string }[] = [
    { valor: 'claro', texto: 'Claro' },
    { valor: 'escuro', texto: 'Escuro' },
    { valor: 'sistema', texto: 'Igual ao aparelho' }
  ];
  return (
    <section className="setting-section" aria-labelledby="titulo-aparencia">
      <h2 id="titulo-aparencia" style={{ fontSize: '1.2rem', marginBottom: 14 }}>
        Aparência
      </h2>
      <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
        <legend className="config-nota" style={{ marginBottom: 10 }}>
          Escolha o tema do site. A escolha fica salva só neste navegador.
        </legend>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {opcoes.map((o) => (
            <label key={o.valor} className={`option${tema === o.valor ? ' selecionada' : ''}`} style={{ margin: 0, flex: '1 1 140px', padding: 14 }}>
              <input type="radio" name="tema" value={o.valor} checked={tema === o.valor} onChange={() => definirTema(o.valor)} style={{ marginRight: 8 }} />
              {o.texto}
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  );
}

function MeusDados() {
  const avisos = useAvisos();
  const [baixando, setBaixando] = useState(false);
  async function baixar() {
    setBaixando(true);
    try {
      const dados = await contaApi.meusDados();
      const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `meus-dados-ducks-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      avisos.sucesso('Arquivo com seus dados gerado.');
    } catch (e) {
      avisos.erro(e instanceof Error ? e.message : 'Não foi possível exportar seus dados.');
    } finally {
      setBaixando(false);
    }
  }
  return (
    <section className="setting-section" aria-labelledby="titulo-dados">
      <h2 id="titulo-dados" style={{ fontSize: '1.2rem', marginBottom: 8 }}>
        Meus dados (LGPD)
      </h2>
      <p className="config-nota" style={{ marginBottom: 14 }}>
        Baixe uma cópia dos dados pessoais e do histórico que a plataforma guarda sobre você, em formato JSON.
      </p>
      <button type="button" className="btn-logout" onClick={baixar} disabled={baixando} aria-busy={baixando}>
        <i className="ri-download-2-line" aria-hidden="true" /> {baixando ? 'Gerando arquivo...' : 'Baixar meus dados'}
      </button>
    </section>
  );
}

function Sessao() {
  const { sair, encerrarLocal } = useAuth();
  const router = useRouter();
  const [abrir, setAbrir] = useState(false);
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const desativar = useMutacao((s: string) => contaApi.desativar(s), {
    aoConcluir: () => {
      registrarEvento('conta_desativada');
      encerrarLocal();
      router.replace('/login?conta=desativada');
    }
  });

  function confirmar(e: FormEvent) {
    e.preventDefault();
    if (!senha) {
      setErro('Informe sua senha para confirmar.');
      return;
    }
    setErro(null);
    desativar.mutate(senha);
  }

  return (
    <section className="setting-section" aria-labelledby="titulo-sessao">
      <h2 id="titulo-sessao" style={{ fontSize: '1.2rem', marginBottom: 14 }}>
        Sessão e conta
      </h2>
      <button type="button" className="btn-logout" onClick={() => sair()}>
        <i className="ri-logout-box-r-line" aria-hidden="true" /> Sair da conta
      </button>
      <button type="button" className="btn-delete" style={{ marginTop: 12 }} onClick={() => setAbrir(true)}>
        <i className="ri-user-unfollow-line" aria-hidden="true" /> Desativar minha conta
      </button>
      <Dialogo
        aberto={abrir}
        aoFechar={() => {
          setAbrir(false);
          setSenha('');
          setErro(null);
        }}
        titulo="Desativar conta"
        descricao="Sua conta fica bloqueada e você sai de todos os aparelhos. Para reativar, é preciso falar com a administração."
      >
        <form onSubmit={confirmar} noValidate>
          <CampoTexto rotulo="Digite sua senha para confirmar" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} erro={erro} autoComplete="current-password" />
          <div className="dialogo-acoes">
            <button type="button" className="botao-secundario" onClick={() => setAbrir(false)} disabled={desativar.isPending}>
              Cancelar
            </button>
            <button type="submit" className="botao-perigo" disabled={desativar.isPending} aria-busy={desativar.isPending}>
              {desativar.isPending ? 'Desativando...' : 'Desativar conta'}
            </button>
          </div>
        </form>
      </Dialogo>
    </section>
  );
}
