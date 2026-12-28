import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDados } from '../store';
import type { Acao } from '../types';
import { AreaSelect, Campo, FaseTag, Modal, NivelSelect, PrioChip } from './ui';
import { faixa, porCodigo } from '../util';

/** Pop-up de edição rápida de uma ação, usado na matriz e na linha do tempo. */
export function AcaoPopup({ a, onClose }: { a: Acao; onClose: () => void }) {
  const { dados, salvarAcao } = useDados();
  const d = dados!;
  const [x, setX] = useState<Acao>({ ...a });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const up = (p: Partial<Acao>) => setX((v) => ({ ...v, ...p }));
  const mudou = JSON.stringify(x) !== JSON.stringify(a);
  const projetos = d.macroacoes.filter((m) => m.fase_id === x.fase_id).sort(porCodigo);

  async function salvar() {
    if (!x.nome.trim()) { setErro('Dê um nome à ação.'); return; }
    setSalvando(true);
    setErro(null);
    try {
      await salvarAcao(x);
      onClose();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  const mes = (v: string | null) => (v ? v.slice(0, 7) : '');
  const deMes = (v: string) => (v ? `${v}-01` : null);

  return (
    <Modal titulo={`${a.codigo ?? ''} · editar ação`} onClose={onClose} largo>
      <div className="chips"><FaseTag id={x.fase_id} /><PrioChip a={x} /><span className="mini">Orçamento: <b>{faixa(x.orcamento_min, x.orcamento_max)}</b></span></div>

      <Campo rotulo="Nome"><input value={x.nome} onChange={(e) => up({ nome: e.target.value })} /></Campo>
      <Campo rotulo="O quê"><textarea rows={4} value={x.oque ?? ''} onChange={(e) => up({ oque: e.target.value })} /></Campo>

      <div className="form-grid">
        <Campo rotulo="Situação">
          <select value={x.status} onChange={(e) => up({ status: e.target.value as Acao['status'] })}>
            <option value="ativa">No plano</option>
            <option value="backlog">Backlog</option>
            {a.status === 'juntada' && <option value="juntada">Juntada</option>}
          </select>
        </Campo>
        <Campo rotulo="Projeto">
          <select value={x.macroacao_id ?? ''} onChange={(e) => up({ macroacao_id: e.target.value || null })}>
            <option value="">Sem projeto</option>
            {projetos.map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.nome}</option>)}
          </select>
        </Campo>
      </div>
      {x.status === 'backlog' && (
        <Campo rotulo="Motivo do backlog"><input value={x.motivo_backlog ?? ''} onChange={(e) => up({ motivo_backlog: e.target.value })} /></Campo>
      )}
      <div className="form-grid popup-3">
        <Campo rotulo="Responsável"><AreaSelect value={x.responsavel} onChange={(v) => up({ responsavel: v })} opcoes={d.areas} /></Campo>
        <Campo rotulo="Impacto"><NivelSelect value={x.impacto} onChange={(v) => up({ impacto: v })} /></Campo>
        <Campo rotulo="Esforço"><NivelSelect value={x.esforco} onChange={(v) => up({ esforco: v })} /></Campo>
        <Campo rotulo="Começa em"><input type="month" min="2027-01" max="2029-12" value={mes(x.inicio)} onChange={(e) => up({ inicio: deMes(e.target.value) })} /></Campo>
        <Campo rotulo="Termina em"><input type="month" min="2027-01" max="2029-12" value={mes(x.fim)} onChange={(e) => up({ fim: deMes(e.target.value) })} /></Campo>
        <label className="toggle popup-rotina"><input type="checkbox" checked={x.continua} onChange={(e) => up({ continua: e.target.checked })} /> Segue como rotina</label>
      </div>
      <Campo rotulo="Quando (texto)" ajuda="O texto que aparece na ficha da ação."><input value={x.quando ?? ''} onChange={(e) => up({ quando: e.target.value })} /></Campo>

      {erro && <p className="erro">{erro}</p>}
      <div className="acoes-form popup-pe">
        <Link className="link" to={`/acao/${a.id}`}>Ver a ação completa →</Link>
        <span className="popup-botoes">
          <button className="btn btn-sec" onClick={onClose}>Cancelar</button>
          <button className="btn" disabled={!mudou || salvando} onClick={salvar}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        </span>
      </div>
    </Modal>
  );
}
