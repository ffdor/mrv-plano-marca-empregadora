import { useState } from 'react';

/** Texto que vira campo de edição ao clicar no lápis. */
export function Editavel({ valor, onSalvar, multilinha, className, placeholder }: {
  valor: string | null;
  onSalvar: (v: string) => Promise<void>;
  multilinha?: boolean;
  className?: string;
  placeholder?: string;
}) {
  const [editando, setEditando] = useState(false);
  const [txt, setTxt] = useState(valor ?? '');
  const [salvando, setSalvando] = useState(false);

  if (!editando) {
    return (
      <span className={`editavel ${className ?? ''}`}>
        {valor || <span className="placeholder">{placeholder ?? 'Sem texto'}</span>}
        <button className="lapis" title="Editar" onClick={() => { setTxt(valor ?? ''); setEditando(true); }}>✎</button>
      </span>
    );
  }
  const salvar = async () => {
    setSalvando(true);
    try { await onSalvar(txt); setEditando(false); } finally { setSalvando(false); }
  };
  return (
    <span className="editando">
      {multilinha
        ? <textarea autoFocus rows={4} value={txt} onChange={(e) => setTxt(e.target.value)} />
        : <input autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && salvar()} />}
      <span className="editando-botoes">
        <button className="btn btn-peq" disabled={salvando} onClick={salvar}>Salvar</button>
        <button className="btn btn-peq btn-sec" onClick={() => setEditando(false)}>Cancelar</button>
      </span>
    </span>
  );
}
