import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CartaoAuth } from '@/components/auth/CartaoAuth';
import { FormRedefinir } from '@/components/auth/FormRedefinir';

export const metadata: Metadata = { title: 'Criar nova senha', referrer: 'no-referrer' };

/** Endereço usado pela API no e-mail de recuperação: RecuperacaoSenha__UrlRedefinicao (padrão http://localhost:3000/redefinir-senha). */
export default function RedefinirSenha() {
  return (
    <CartaoAuth titulo="Criar nova senha" subtitulo="Escolha uma nova senha para a sua conta.">
      <Suspense>
        <FormRedefinir />
      </Suspense>
    </CartaoAuth>
  );
}
