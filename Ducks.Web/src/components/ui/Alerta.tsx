import type { ReactNode } from 'react';

type Tipo = 'sucesso' | 'erro' | 'info';
const CLASSE: Record<Tipo, string> = { sucesso: 'alert-success', erro: 'alert-error', info: 'alert-info' };
const ICONE: Record<Tipo, string> = { sucesso: 'ri-checkbox-circle-line', erro: 'ri-error-warning-line', info: 'ri-information-line' };

/** Mensagem dentro da página, com ícone e texto (não depende só da cor). */
export function Alerta({ tipo = 'info', children, id }: { tipo?: Tipo; children: ReactNode; id?: string }) {
  if (!children) return null;
  return (
    <div id={id} className={`alert ${CLASSE[tipo]}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      <i className={ICONE[tipo]} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
