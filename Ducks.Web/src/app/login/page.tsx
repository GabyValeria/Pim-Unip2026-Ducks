import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CartaoAuth } from '@/components/auth/CartaoAuth';
import { FormLogin } from '@/components/auth/FormLogin';

export const metadata: Metadata = { title: 'Login do aluno' };

export default function LoginAluno() {
  return (
    <CartaoAuth titulo="Bem-vindo de volta!" subtitulo="Login do aluno: insira seus dados para acessar sua conta.">
      <Suspense>
        <FormLogin tipo="aluno" />
      </Suspense>
    </CartaoAuth>
  );
}
