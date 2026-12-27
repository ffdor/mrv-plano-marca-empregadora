import { useState } from 'react';
import { useDados } from '../store';
import type { Kpi } from '../types';

const VAZIO = { indicador: '', hoje: '', meta: '', fonte: '', ligado_dho: false };

export function Kpis({ faseId, compacto }: { faseId: string; compacto?: boolean }) {
  const { dados, salvarKpi, excluirKpi } = useDados();
  const lista = dados!.kpis.filter((k) => k.fase_id === faseId).sort((a, b) => a.ordem - b.ordem);
  const [editId, setEditId] = useState<string | 'novo' | null>(null);
  const [form, setForm] = useState<Partial<Kpi>>(VAZIO);
  const [salvando, setSalvando] = useState(false);

  const abrir = (k?: Kpi) => { setForm(k ? { ...k } : { ...VAZIO, fase_id: faseId }); setEditId(k ? k.id : 'novo'); };
  const salvar = async () => {
    if (!form.indicador?.trim()) return;
    setSalvando(true);
    try { await salvarKpi({ ...form, fase_id: faseId }); setEditId(null); } finally { setSalvando(false); }
  };

  const formulario = (
    <div className="kpi-form">
      <input placeholder="Indicador" value={form.indicador ?? ''} onChange={(e) => setForm({ ...form, indicador: e.target.value })} autoFocus />
      <div className="kpi-form-linha">
        <input placeholder="Hoje" value={form.hoje ?? ''} onChange={(e) => setForm({ ...form, hoje: e.target.value })} />
        <input placeholder="Meta" value={form.meta ?? ''} onChange={(e) => setForm({ ...form, meta: e.target.value })} />
      </div>
      <input placeholder="Fonte (pesquisa, painel, Glassdoor…)" value={form.fonte ?? ''} onChange={(e) => setForm({ ...form, fonte: e.target.value })} />
      <label className="check"><input type="checkbox" checked={!!form.ligado_dho} onChange={(e) => setForm({ ...form, ligado_dho: e.target.checked })} /> Já está no planejamento de DHO</label>
      <div className="acoes-form">
        <button className="btn btn-peq" disabled={salvando} onClick={salvar}>Salvar</button>
        <button className="btn btn-peq btn-sec" onClick={() => setEditId(null)}>Cancelar</button>
        {editId !== 'novo' && editId && (
          <button className="btn btn-peq btn-perigo" onClick={async () => { await excluirKpi(editId); setEditId(null); }}>Excluir</button>
        )}
      </div>
    </div>
  );

  return (
    <div className={`kpis ${compacto ? 'kpis-compacto' : ''}`}>
      {lista.map((k) => (editId === k.id ? <div key={k.id}>{formulario}</div> : (
        <div key={k.id} className="kpi">
          <div className="kpi-txt">
            <p className="kpi-ind">{k.indicador}{k.ligado_dho && <span className="dhob">DHO</span>}</p>
            <p className="kpi-val">Hoje: {k.hoje || '—'} · <b>Meta: {k.meta || 'a definir'}</b>{k.fonte ? ` · ${k.fonte}` : ''}</p>
          </div>
          <button className="lapis" title="Editar indicador" onClick={() => abrir(k)}>✎</button>
        </div>
      )))}
      {editId === 'novo' ? formulario : <button className="link mais" onClick={() => abrir()}>+ Indicador</button>}
    </div>
  );
}
