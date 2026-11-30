'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { authApi } from '@/lib/api/endpoints';
import { CampoAuth } from '@/components/ui/Campo';
import { Alerta } from '@/components/ui/Alerta';
import { regras, temErros, validar } from '@/lib/validacao';

/** POST /api/auth/redefinir-senha com o token do link (?token=...). Depois, todas as sessões antigas deixam de valer. */
export function FormRedefinir() {
  const params = useSearchParams();
  const router = useRouter();
  const [token, setToken] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erros, setErros] = useState<{ senha?: string; confirmacao?: string }>({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Guarda o token e tira da barra de endereço (não fica no histórico nem é enviado ao Analytics).
  useEffect(() => {
    const t = params.get('token');
    if (t) {
      setToken(t);
      window.history.replaceState(null, '', '/redefinir-senha');
    }
  }, [params]);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErroGeral('');
    const novos = validar({ senha: regras.senhaNova(senha), confirmacao: regras.confirmacao(senha, confirmacao) });
    setErros(novos);
    if (temErros(novos)) return;
    setEnviando(true);
    try {
      await authApi.redefinirSenha(token, senha);
      router.replace('/login?senha=redefinida');
    } catch (falha) {
      setErroGeral(falha instanceof Error ? falha.message : 'Não foi possível redefinir a senha.');
      setEnviando(false);
    }
  }

  if (!token)
    return (
      <>
        <Alerta tipo="erro">Link inválido ou incompleto. Abra o link exatamente como veio no e-mail, ou peça um novo.</Alerta>
        <Link href="/recuperar-senha" className="btn btn-primary" style={{ width: '100%', marginTop: 10 }}>
          Pedir novo link
        </Link>
      </>
    );

  return (
    <>
      <Alerta tipo="erro">
        {erroGeral}
        {erroGeral && (
          <>
            {' '}
            <Link href="/recuperar-senha">Pedir novo link</Link>
          </>
        )}
      </Alerta>
      <form onSubmit={enviar} noValidate aria-label="Criar nova senha">
        <CampoAuth rotulo="Nova senha" id="redefinir-senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} dica="Mínimo de 8 caracteres." maxLength={128} required />
        <CampoAuth rotulo="Confirmar nova senha" id="redefinir-confirmacao" type="password" autoComplete="new-password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} erro={erros.confirmacao} maxLength={128} required />
        <button type="submit" className="btn btn-primary" style={{ width: '100%', height: 50, marginTop: 24 }} disabled={enviando} aria-busy={enviando}>
          {enviando ? 'Salvando...' : 'Salvar nova senha'}
        </button>
      </form>
    </>
  );
}
