'use client';

/** Último recurso: erro no próprio layout raiz. Sem dependências, para sempre conseguir renderizar. */
export default function ErroGlobal({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: 'Poppins, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0, background: '#f8f8fc' }}>
        <main style={{ textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontFamily: 'Montserrat, sans-serif', color: '#1c1c1c' }}>500 · Algo deu errado</h1>
          <p style={{ color: '#52525b' }}>Não foi possível carregar o Ducks agora.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: '12px 28px', borderRadius: 50, border: 'none', background: '#ffd60a', fontWeight: 700, cursor: 'pointer' }}>
            Tentar novamente
          </button>
        </main>
      </body>
    </html>
  );
}
