import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CartaoAuth } from '@/components/auth/CartaoAuth';
import { FormLogin } from '@/components/auth/FormLogin';

export const metadata: Metadata = { title: 'Acesso administrativo' };

export default function LoginEquipe() {
  return (
    <CartaoAuth titulo="Acesso administrativo" subtitulo="Entrada da equipe: administradores, curadores e moderadores.">
      <Suspense>
        <FormLogin tipo="equipe" />
      </Suspense>
    </CartaoAuth>
  );
}
