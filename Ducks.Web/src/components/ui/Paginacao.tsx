/** Paginação das listas da API ({ page, pageSize, total }). */
export function Paginacao({ pagina, tamanho, total, aoMudar }: { pagina: number; tamanho: number; total: number; aoMudar: (pagina: number) => void }) {
  const paginas = Math.max(1, Math.ceil(total / tamanho));
  if (total <= tamanho) return total > 0 ? <p className="muted" style={{ marginTop: 14 }}>{total} registro(s).</p> : null;
  return (
    <nav className="paginacao" aria-label="Paginação">
      <span className="muted">
        Página {pagina} de {paginas} · {total} registro(s)
      </span>
      <div className="botoes">
        <button type="button" onClick={() => aoMudar(pagina - 1)} disabled={pagina <= 1} aria-label="Página anterior">
          <i className="ri-arrow-left-s-line" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => aoMudar(pagina + 1)} disabled={pagina >= paginas} aria-label="Próxima página">
          <i className="ri-arrow-right-s-line" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
