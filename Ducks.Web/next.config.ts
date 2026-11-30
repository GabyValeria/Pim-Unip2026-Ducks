import type { NextConfig } from 'next';

/**
 * Configuração do Next.js do Ducks Web.
 *
 * Integração com a API (.NET):
 * - NEXT_PUBLIC_API_URL vazio (padrão): o navegador chama /api/... no próprio site e o Next
 *   repassa para API_URL_INTERNA (padrão http://localhost:5058, a porta do launchSettings da API).
 *   Assim não é preciso configurar CORS e os cookies da sessão ficam no mesmo endereço do site.
 * - NEXT_PUBLIC_API_URL preenchido (ex.: https://ducks-api.azurewebsites.net): o navegador chama a API
 *   direto. Nesse caso a API precisa liberar a origem do site em Cors__AllowedOrigins__0.
 */
const apiInterna = (process.env.API_URL_INTERNA || 'http://localhost:5058').replace(/\/$/, '');
const apiPublica = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { formats: ['image/avif', 'image/webp'] },
  async rewrites() {
    if (apiPublica) return [];
    return [{ source: '/api/:path*', destination: `${apiInterna}/api/:path*` }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' }
        ]
      }
    ];
  }
};

export default nextConfig;
