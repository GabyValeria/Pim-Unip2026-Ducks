'use client';

import { useId, type Ref, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

/**
 * Campos de formulário com rótulo associado, dica e mensagem de erro ligadas por aria-describedby.
 * Usam as classes .form-group (áreas internas) do site original.
 */
interface Base {
  rotulo: string;
  erro?: string | null;
  dica?: ReactNode;
  /** Rótulo só para leitores de tela (como no login original, que mostra só o placeholder). */
  rotuloOculto?: boolean;
}

function Moldura({ id, rotulo, erro, dica, rotuloOculto, children }: Base & { id: string; children: ReactNode }) {
  return (
    <div className="form-group">
      <label htmlFor={id} className={rotuloOculto ? 'sr-only' : undefined}>
        {rotulo}
      </label>
      {children}
      {dica && (
        <small id={`${id}-dica`} className="requisitos-senha" style={{ display: 'block' }}>
          {dica}
        </small>
      )}
      {erro && (
        <small id={`${id}-erro`} className="field-error">
          {erro}
        </small>
      )}
    </div>
  );
}

const descricao = (id: string, erro?: string | null, dica?: ReactNode) =>
  [dica ? `${id}-dica` : '', erro ? `${id}-erro` : ''].filter(Boolean).join(' ') || undefined;

export function CampoTexto({ rotulo, erro, dica, rotuloOculto, id, ...props }: Base & InputHTMLAttributes<HTMLInputElement>) {
  const gerado = useId();
  const campoId = id ?? gerado;
  return (
    <Moldura id={campoId} rotulo={rotulo} erro={erro} dica={dica} rotuloOculto={rotuloOculto}>
      <input id={campoId} aria-invalid={erro ? true : undefined} aria-describedby={descricao(campoId, erro, dica)} {...props} />
    </Moldura>
  );
}

export function CampoArea({ rotulo, erro, dica, id, ...props }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const gerado = useId();
  const campoId = id ?? gerado;
  return (
    <Moldura id={campoId} rotulo={rotulo} erro={erro} dica={dica}>
      <textarea id={campoId} aria-invalid={erro ? true : undefined} aria-describedby={descricao(campoId, erro, dica)} {...props} />
    </Moldura>
  );
}

export function CampoSelecao({ rotulo, erro, dica, id, children, ...props }: Base & SelectHTMLAttributes<HTMLSelectElement>) {
  const gerado = useId();
  const campoId = id ?? gerado;
  return (
    <Moldura id={campoId} rotulo={rotulo} erro={erro} dica={dica}>
      <select id={campoId} aria-invalid={erro ? true : undefined} aria-describedby={descricao(campoId, erro, dica)} {...props}>
        {children}
      </select>
    </Moldura>
  );
}

/** Campo das telas de login/cadastro (.input-field do auth-card original). */
export function CampoAuth({ rotulo, erro, dica, id, ref, ...props }: Base & InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  const gerado = useId();
  const campoId = id ?? gerado;
  return (
    <>
      <label htmlFor={campoId} className="field-label">
        {rotulo}
      </label>
      <input
        id={campoId}
        ref={ref}
        className="input-field"
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao(campoId, erro, dica)}
        {...props}
      />
      {dica && (
        <small id={`${campoId}-dica`} className="requisitos-senha" style={{ display: 'block' }}>
          {dica}
        </small>
      )}
      {erro && (
        <small id={`${campoId}-erro`} className="field-error">
          {erro}
        </small>
      )}
    </>
  );
}
