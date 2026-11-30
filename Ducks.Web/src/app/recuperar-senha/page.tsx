import type { Metadata } from 'next';
import { CartaoAuth } from '@/components/auth/CartaoAuth';
import { FormRecuperar } from '@/components/auth/FormRecuperar';

export const metadata: Metadata = { title: 'Recuperar senha' };

export default function RecuperarSenha() {
  return (
    <CartaoAuth titulo="Esqueceu a senha?" subtitulo="Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha.">
      <FormRecuperar />
    </CartaoAuth>
  );
}
