'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth, type TipoAcesso } from '@/contexts/AuthContext';
import { CampoAuth } from '@/components/ui/Campo';
import { Alerta } from '@/components/ui/Alerta';
import { regras, temErros, validar } from '@/lib/validacao';
import { destinoSeguro, ehEquipe, paginaInicial, papelPermiteDestino, temPapel } from '@/lib/papeis';
import { ApiError } from '@/lib/api/erros';

/** Formulário de login usado nas duas entradas: aluno (/login) e equipe (/login/equipe). */
export function FormLogin({ tipo }: { tipo: TipoAcesso }) {
  const { entrar, status, usuario } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erros, setErros] = useState<{ email?: string; senha?: string }>({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const refEmail = useRef<HTMLInputElement>(null);

  const aviso = params.get('expirada')
    ? 'Sua sessão expirou. Entre novamente para continuar.'
    : params.get('senha') === 'redefinida'
      ? 'Senha redefinida. Entre com a nova senha.'
      : params.get('senha') === 'alterada'
        ? 'Senha alterada. Entre novamente com a nova senha.'
        : params.get('conta') === 'desativada'
          ? 'Sua conta foi desativada.'
          : '';

  function destino(papeis: Parameters<typeof paginaInicial>[0]) {
    const pedido = destinoSeguro(params.get('proximo'));
    return pedido && papelPermiteDestino(papeis, pedido) ? pedido : paginaInicial(papeis);
  }

  // Quem já está conectado com o perfil desta entrada vai direto para o painel.
  useEffect(() => {
    if (status !== 'autenticado' || !usuario || enviando) return;
    const combina = tipo === 'aluno' ? temPapel(usuario.papeis, 'Estudante') : ehEquipe(usuario.papeis);
    if (combina) router.replace(destino(usuario.papeis));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, usuario]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErroGeral('');
    const novos = validar({ email: regras.email(email), senha: senha ? null : 'Informe sua senha.' });
    setErros(novos);
    if (temErros(novos)) {
      (novos.email ? refEmail.current : document.getElementById('login-senha'))?.focus();
      return;
    }
    setEnviando(true);
    try {
      const u = await entrar(email, senha, tipo);
      router.replace(destino(u.papeis));
    } catch (erro) {
      const status = erro instanceof ApiError ? erro.status : 0;
      setErroGeral(status === 401 ? 'E-mail ou senha incorretos, ou conta bloqueada.' : erro instanceof Error ? erro.message : 'Não foi possível entrar.');
      setEnviando(false);
    }
  }

  const outro = tipo === 'aluno' ? { href: '/login/equipe', texto: 'É da equipe (administrador, curador ou moderador)?', link: 'Acesso administrativo' } : { href: '/login', texto: 'É aluno?', link: 'Use o login do aluno' };

  return (
    <>
      <div className="alternar-acesso">
        <i className={tipo === 'aluno' ? 'ri-shield-user-line' : 'ri-graduation-cap-line'} aria-hidden="true" />
        <span>
          {outro.texto} <Link href={outro.href}>{outro.link}</Link>
        </span>
      </div>
      <Alerta tipo="info">{aviso}</Alerta>
      <Alerta tipo="erro">{erroGeral}</Alerta>

      <form onSubmit={enviar} noValidate aria-label={tipo === 'aluno' ? 'Login do aluno' : 'Login administrativo'}>
        <CampoAuth
          ref={refEmail}
          rotulo="E-mail"
          id="login-email"
          type="email"
          placeholder="seu@email.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          erro={erros.email}
          required
        />
        <CampoAuth
          rotulo="Senha"
          id="login-senha"
          type={mostrarSenha ? 'text' : 'password'}
          placeholder="Sua senha"
          autoComplete="current-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          erro={erros.senha}
          required
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '10px 0 25px', gap: 10, flexWrap: 'wrap' }}>
          <label style={{ fontSize: '.85rem', display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
            <input type="checkbox" checked={mostrarSenha} onChange={(e) => setMostrarSenha(e.target.checked)} /> Mostrar senha
          </label>
          <Link href="/recuperar-senha" style={{ fontSize: '0.85rem', fontWeight: 500 }}>
            Esqueci minha senha
          </Link>
        </div>
        <button type="submit" className="btn btn-primary" style={{ width: '100%', height: 50 }} disabled={enviando} aria-busy={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      {tipo === 'aluno' && (
        <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.9rem', marginBottom: 0 }}>
          Não tem uma conta?{' '}
          <Link href="/cadastro" style={{ fontWeight: 600 }}>
            Cadastre-se
          </Link>
        </p>
      )}
    </>
  );
}
