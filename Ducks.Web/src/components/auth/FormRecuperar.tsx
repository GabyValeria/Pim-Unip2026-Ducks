'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { authApi } from '@/lib/api/endpoints';
import { CampoAuth } from '@/components/ui/Campo';
import { Alerta } from '@/components/ui/Alerta';
import { regras } from '@/lib/validacao';

/** POST /api/auth/esqueci-senha. A API responde igual exista ou não o e-mail (não revela contas). */
export function FormRecuperar() {
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [erroGeral, setErroGeral] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    const v = regras.email(email);
    setErro(v);
    setErroGeral('');
    if (v) return document.getElementById('recuperar-email')?.focus();
    setEnviando(true);
    try {
      await authApi.esqueciSenha(email.trim());
      setEnviado(true);
    } catch (falha) {
      setErroGeral(falha instanceof Error ? falha.message : 'Não foi possível enviar agora.');
    } finally {
      setEnviando(false);
    }
  }

  if (enviado)
    return (
      <>
        <Alerta tipo="sucesso">
          Se existir uma conta com <strong>{email.trim()}</strong>, você receberá em instantes um e-mail com o link para criar uma nova senha. O link vale por
          30 minutos e só pode ser usado uma vez.
        </Alerta>
        <p style={{ fontSize: '.9rem' }}>Não chegou? Confira a caixa de spam ou tente novamente em alguns minutos.</p>
        <Link href="/login" className="btn btn-primary" style={{ width: '100%', marginTop: 10 }}>
          Voltar ao login
        </Link>
      </>
    );

  return (
    <>
      <Alerta tipo="erro">{erroGeral}</Alerta>
      <form onSubmit={enviar} noValidate aria-label="Recuperar senha">
        <CampoAuth rotulo="E-mail" id="recuperar-email" type="email" autoComplete="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} erro={erro} required />
        <button type="submit" className="btn btn-primary" style={{ width: '100%', height: 50, marginTop: 24 }} disabled={enviando} aria-busy={enviando}>
          {enviando ? 'Enviando...' : 'Enviar link'}
        </button>
      </form>
      <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.9rem', marginBottom: 0 }}>
        Lembrou? <Link href="/login" style={{ fontWeight: 600 }}>Entrar</Link>
      </p>
    </>
  );
}
