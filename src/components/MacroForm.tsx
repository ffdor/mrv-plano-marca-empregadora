import { useState } from 'react';
import { useDados } from '../store';
import type { Macro } from '../types';
import { AreaSelect, AreasInput, Campo, Confirmar, Modal, NivelSelect } from './ui';

export function MacroForm({ macro, faseId, onClose }: { macro?: Macro; faseId?: string; onClose: () => void }) {
  const { dados, salvarMacro, excluirMacro } = useDados();
  const d = dados!;
  const [m, setM] = useState<Partial<Macro>>(macro ? { ...macro } : { nome: '', fase_id: faseId ?? 'F1', areas_envolvidas: [], referencias: [], impacto: 3, esforco: 3 });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const up = (p: Partial<Macro>) => setM((x) => ({ ...x, ...p }));

  async function salvar() {
    if (!m.nome?.trim()) { setErro('Dê um nome à macroação.'); return; }
    setSalvando(true);
    try { await salvarMacro(m); onClose(); } catch (e) { setErro((e as Error).message); } finally { setSalvando(false); }
  }

  const qtd = macro ? d.acoes.filter((a) => a.macroacao_id === macro.id).length : 0;

  return (
    <Modal titulo={macro ? `Editar ${macro.codigo}` : 'Nova macroação'} onClose={onClose} largo>
      <div className="form-grid">
        <Campo rotulo="Nome"><input value={m.nome ?? ''} onChange={(e) => up({ nome: e.target.value })} /></Campo>
        <Campo rotulo="Código"><input value={m.codigo ?? ''} placeholder="Gerado se ficar vazio" onChange={(e) => up({ codigo: e.target.value })} /></Campo>
        <Campo rotulo="Fase">
          <select value={m.fase_id ?? ''} onChange={(e) => up({ fase_id: e.target.value })}>
            {d.fases.map((f) => <option key={f.id} value={f.id}>Fase {f.id.slice(1)} · {f.nome}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Pilar de DHO">
          <select value={m.dho_frente_id ?? ''} onChange={(e) => up({ dho_frente_id: e.target.value || null })}>
            <option value="">—</option>
            {d.frentes.map((f) => <option key={f.id} value={f.id}>{f.id.slice(1)} · {f.nome}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Frente de DHO"><input value={m.dho_subfrente ?? ''} onChange={(e) => up({ dho_subfrente: e.target.value })} /></Campo>
        <Campo rotulo="Responsável"><AreaSelect value={m.responsavel ?? null} onChange={(v) => up({ responsavel: v })} opcoes={d.areas} /></Campo>
        <div className="span2">
          <Campo rotulo="Áreas envolvidas">
            <AreasInput value={m.areas_envolvidas ?? []} onChange={(v) => up({ areas_envolvidas: v })} opcoes={d.areas} excluir={m.responsavel} />
          </Campo>
        </div>
        <div className="span2"><Campo rotulo="O que é"><textarea rows={3} value={m.oque ?? ''} onChange={(e) => up({ oque: e.target.value })} /></Campo></div>
        <div className="span2"><Campo rotulo="O que move no objetivo"><input value={m.move ?? ''} onChange={(e) => up({ move: e.target.value })} /></Campo></div>
        <Campo rotulo="Impacto"><NivelSelect value={m.impacto ?? null} onChange={(v) => up({ impacto: v })} /></Campo>
        <Campo rotulo="Esforço"><NivelSelect value={m.esforco ?? null} onChange={(v) => up({ esforco: v })} /></Campo>
      </div>
      {erro && <p className="msg-erro">{erro}</p>}
      <div className="acoes-form">
        <button className="btn" disabled={salvando} onClick={salvar}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        <button className="btn btn-sec" onClick={onClose}>Cancelar</button>
        {macro && <button className="btn btn-perigo empurra" onClick={() => setConfirmar(true)}>Excluir macroação</button>}
      </div>
      {confirmar && macro && (
        <Confirmar
          texto={`Excluir “${macro.nome}”? ${qtd ? `As ${qtd} ações dela continuam no banco, sem macroação.` : ''}`}
          onSim={async () => { await excluirMacro(macro.id); onClose(); }}
          onNao={() => setConfirmar(false)}
        />
      )}
    </Modal>
  );
}
