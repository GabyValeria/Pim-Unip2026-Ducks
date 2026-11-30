'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { CampoAuth } from '@/components/ui/Campo';
import { Alerta } from '@/components/ui/Alerta';
import { regras, temErros, validar, type Erros } from '@/lib/validacao';
import { ApiError } from '@/lib/api/erros';

type CampoCadastro = 'nome' | 'email' | 'senha' | 'confirmacao' | 'termos';

/** Cadastro de aluno (POST /api/auth/registrar). A API sempre cria a conta com o perfil Estudante. */
export function FormCadastro() {
  const { cadastrar } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ nome: '', email: '', senha: '', confirmacao: '' });
  const [termos, setTermos] = useState(false);
  const [erros, setErros] = useState<Erros<CampoCadastro>>({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const alterar = (campo: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErroGeral('');
    const novos = validar<CampoCadastro>({
      nome: regras.tamanho(form.nome, 3, 100, 'O nome'),
      email: regras.email(form.email),
      senha: regras.senhaNova(form.senha),
      confirmacao: regras.confirmacao(form.senha, form.confirmacao),
      termos: termos ? null : 'Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.'
    });
    setErros(novos);
    if (temErros(novos)) {
      document.getElementById(`cadastro-${Object.keys(novos)[0]}`)?.focus();
      return;
    }
    setEnviando(true);
    try {
      await cadastrar(form.nome, form.email, form.senha);
      router.replace('/aluno?bemvindo=1');
    } catch (erro) {
      if (erro instanceof ApiError && erro.status === 409) setErros({ email: 'Este e-mail já está cadastrado. Entre ou recupere sua senha.' });
      else if (erro instanceof ApiError && Object.keys(erro.camposComErro).length) {
        const c = erro.camposComErro;
        setErros({ nome: c.nomeUsuario, email: c.email, senha: c.senha });
        setErroGeral(erro.message);
      } else setErroGeral(erro instanceof Error ? erro.message : 'Não foi possível criar a conta.');
      setEnviando(false);
    }
  }

  return (
    <>
      <Alerta tipo="erro">{erroGeral}</Alerta>
      <form onSubmit={enviar} noValidate aria-label="Cadastro de aluno">
        <CampoAuth rotulo="Nome" id="cadastro-nome" autoComplete="name" placeholder="Como quer ser chamado" value={form.nome} onChange={alterar('nome')} erro={erros.nome} maxLength={100} required />
        <CampoAuth rotulo="E-mail" id="cadastro-email" type="email" autoComplete="email" placeholder="seu@email.com" value={form.email} onChange={alterar('email')} erro={erros.email} maxLength={150} required />
        <CampoAuth
          rotulo="Senha"
          id="cadastro-senha"
          type="password"
          autoComplete="new-password"
          placeholder="Crie uma senha"
          value={form.senha}
          onChange={alterar('senha')}
          erro={erros.senha}
          dica="Mínimo de 8 caracteres. Use letras, números e símbolos para ficar mais segura."
          maxLength={128}
          required
        />
        <CampoAuth rotulo="Confirmar senha" id="cadastro-confirmacao" type="password" autoComplete="new-password" placeholder="Repita a senha" value={form.confirmacao} onChange={alterar('confirmacao')} erro={erros.confirmacao} maxLength={128} required />

        <div style={{ margin: '18px 0 22px' }}>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: '.88rem', cursor: 'pointer', lineHeight: 1.5 }}>
            <input
              type="checkbox"
              id="cadastro-termos"
              checked={termos}
              onChange={(e) => setTermos(e.target.checked)}
              aria-invalid={erros.termos ? true : undefined}
              aria-describedby={erros.termos ? 'cadastro-termos-erro' : undefined}
              style={{ marginTop: 4 }}
            />
            <span>
              Li e aceito os <Link href="/termos" target="_blank">Termos de Uso</Link> e a <Link href="/privacidade" target="_blank">Política de Privacidade</Link>.
            </span>
          </label>
          {erros.termos && (
            <small id="cadastro-termos-erro" className="field-error">
              {erros.termos}
            </small>
          )}
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', height: 50 }} disabled={enviando} aria-busy={enviando}>
          {enviando ? 'Criando conta...' : 'Criar conta'}
        </button>
      </form>
      <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.9rem', marginBottom: 0 }}>
        Já tem conta? <Link href="/login" style={{ fontWeight: 600 }}>Entrar</Link>
      </p>
    </>
  );
}
