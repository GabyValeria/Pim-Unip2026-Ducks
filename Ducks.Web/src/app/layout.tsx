import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import '@fontsource/poppins/300.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import 'remixicon/fonts/remixicon.css';
import '@/styles/ducks-style.css';
import '@/styles/ducks-components.css';
import '@/styles/ducks-paginas.css';
import '@/styles/ducks-app.css';
import { Provedores } from '@/components/Provedores';
import { scriptTemaInicial } from '@/contexts/TemaContext';

export const metadata: Metadata = {
  title: { default: 'Ducks | Plataforma de Aprendizado Inteligente', template: '%s | Ducks' },
  description: 'Plataforma educacional gamificada com trilhas, aulas, simulados, desafios e conquistas.',
  icons: { icon: '/favicon.png' },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#7c3aed' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  // O nonce vem do middleware (Content-Security-Policy). Ler os headers também deixa as páginas dinâmicas.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: scriptTemaInicial }} />
      </head>
      <body>
        <a href="#conteudo" className="skip-link">
          Pular para o conteúdo
        </a>
        <Provedores>{children}</Provedores>
      </body>
    </html>
  );
}
