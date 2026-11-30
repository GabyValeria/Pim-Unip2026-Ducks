/** Barra de progresso do layout original (.progress-bar/.progress-fill), anunciada como progressbar. */
export function BarraProgresso({ valor, rotulo, amarela = false }: { valor: number; rotulo: string; amarela?: boolean }) {
  const pct = Math.max(0, Math.min(100, Math.round(valor)));
  if (amarela)
    return (
      <div className="progress-container" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
      </div>
    );
  return (
    <div className="progress-bar" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <div className="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Gráfico de barras sem biblioteca (.grafico-barras do site original), com tabela equivalente para leitores de tela. */
export function GraficoBarras({ titulo, itens }: { titulo: string; itens: { rotulo: string; valor: number; texto?: string }[] }) {
  const maior = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <figure style={{ margin: 0 }}>
      <div className="grafico-barras" aria-hidden="true">
        {itens.map((i) => (
          <div className="grafico-coluna" key={i.rotulo}>
            <span className="grafico-valor">{i.texto ?? i.valor}</span>
            <div className="bar" style={{ height: `${Math.max(2, (i.valor / maior) * 85)}%` }} />
            <span className="grafico-rotulo">{i.rotulo}</span>
          </div>
        ))}
      </div>
      <figcaption className="sr-only">
        {titulo}: {itens.map((i) => `${i.rotulo} ${i.texto ?? i.valor}`).join('; ')}
      </figcaption>
    </figure>
  );
}
