'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ApiError } from '@/lib/api/erros';
import { AuthProvider } from '@/contexts/AuthContext';
import { ConsentimentoProvider } from '@/contexts/ConsentimentoContext';
import { TemaProvider } from '@/contexts/TemaContext';
import { AvisosProvider } from '@/contexts/AvisosContext';
import { BannerCookies } from './cookies/BannerCookies';
import { RastreadorPaginas } from './analytics/RastreadorPaginas';

export function Provedores({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 20_000,
            refetchOnWindowFocus: true,
            // Não insiste em erros que não mudam ao repetir (401, 403, 404, validação)
            retry: (falhas, erro) => !(erro instanceof ApiError && erro.status >= 400 && erro.status < 500) && falhas < 2
          },
          mutations: { retry: false }
        }
      })
  );
  return (
    <QueryClientProvider client={queryClient}>
      <TemaProvider>
        <ConsentimentoProvider>
          <AvisosProvider>
            <AuthProvider>
              {children}
              <BannerCookies />
              <RastreadorPaginas />
            </AuthProvider>
          </AvisosProvider>
        </ConsentimentoProvider>
      </TemaProvider>
    </QueryClientProvider>
  );
}
