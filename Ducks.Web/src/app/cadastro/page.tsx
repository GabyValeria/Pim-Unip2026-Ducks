import type { Metadata } from 'next';
import { CartaoAuth } from '@/components/auth/CartaoAuth';
import { FormCadastro } from '@/components/auth/FormCadastro';

export const metadata: Metadata = { title: 'Criar conta' };

export default function Cadastro() {
  return (
    <CartaoAuth titulo="Crie sua conta" subtitulo="Cadastro de aluno. É rápido e gratuito." largo>
      <FormCadastro />
    </CartaoAuth>
  );
}
