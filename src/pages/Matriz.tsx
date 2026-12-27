import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDados } from '../store';
import type { Acao } from '../types';
import { FaseTag, Modal, NivelSelect, Pessoas, PrioChip, StatusChip } from '../components/ui';
import { FASE_COR, faixa, nivel, porCodigo } from '../util';

const QUAD = [
  { nome: 'Ganhos rápidos', dica: 'Impacto alto, esforço baixo', x: 0, y: 0, cor: '#e3f4ea' },
  { nome: 'Apostas', dica: 'Impacto alto, esforço alto', x: 1, y: 0, cor: '#fff0e0' },
  { nome: 'Ajustes', dica: 'Impacto menor, esforço baixo', x: 0, y: 1, cor: '#f6f3ec' },
  { nome: 'Repensar', dica: 'Impacto menor, esforço alto', x: 1, y: 1, cor: '#efe9e0' },
];

export default function Matriz() {
  const { dados, moverAcao } = useDados();
  const d = dados!;
  const [fase, setFase] = useState<string>('todas');
  const [macro, setMacro] = useState<string>('todas');
  const [verBacklog, setVerBacklog] = useState(false);
  const [aberta, setAberta] = useState<string | null>(null);
  const [arrasto, setArrasto] = useState<{ id: string; x: number; y: number } | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const moveu = useRef(false);

  const lista = useMemo(() => d.acoes
    .filter((a) => (verBacklog ? a.status !== 'juntada' : a.status === 'ativa'))
    .filter((a) => fase === 'todas' || a.fase_id === fase)
    .filter((a) => macro === 'todas' || a.macroacao_id === macro)
    .filter((a) => a.impacto && a.esforco)
    .sort(porCodigo), [d.acoes, fase, macro, verBacklog]);

  // Posição: célula 1..5 x 1..5, pontos espalhados dentro da célula.
  const pos = useMemo(() => {
    const cel = new Map<string, Acao[]>();
    lista.forEach((a) => {
      const k = `${a.esforco}-${a.impacto}`;
      cel.set(k, [...(cel.get(k) ?? []), a]);
    });
    const out = new Map<string, { left: number; top: number; denso: boolean }>();
    cel.forEach((arr) => {
      const n = arr.length;
      const cols = Math.min(n, Math.ceil(Math.sqrt(n * 1.6)));
      const rows = Math.ceil(n / cols);
      arr.forEach((a, i) => {
        const cx = (a.esforco! - 1) / 5, cy = (5 - a.impacto!) / 5;
        const c = i % cols, r = Math.floor(i / cols);
        out.set(a.id, {
          left: (cx + ((c + 0.5) / cols) * 0.2) * 100,
          top: (cy + ((r + 0.5) / rows) * 0.2) * 100,
          denso: n > 6,
        });
      });
    });
    return out;
  }, [lista]);

  const celulaDe = (clientX: number, clientY: number) => {
    const r = area.current!.getBoundingClientRect();
    const fx = Math.min(0.999, Math.max(0, (clientX - r.left) / r.width));
    const fy = Math.min(0.999, Math.max(0, (clientY - r.top) / r.height));
    return { esforco: Math.floor(fx * 5) + 1, impacto: 5 - Math.floor(fy * 5) };
  };

  const onDown = (e: React.PointerEvent, a: Acao) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    moveu.current = false;
    setArrasto({ id: a.id, x: e.clientX, y: e.clientY });
  };
  const onMove = (e: React.PointerEvent) => {
    if (!arrasto) return;
    if (Math.abs(e.clientX - arrasto.x) + Math.abs(e.clientY - arrasto.y) > 4) moveu.current = true;
    if (moveu.current) setArrasto({ ...arrasto, x: e.clientX, y: e.clientY });
  };
  const onUp = async (e: React.PointerEvent, a: Acao) => {
    const foi = moveu.current;
    setArrasto(null);
    if (!foi) { setAberta(a.id); return; }
    const c = celulaDe(e.clientX, e.clientY);
    if (c.esforco !== a.esforco || c.impacto !== a.impacto) await moverAcao(a.id, c.impacto, c.esforco);
  };

  const sel = d.acoes.find((a) => a.id === aberta);
  const contagem = QUAD.map((q) => lista.filter((a) => (q.x === 0 ? a.esforco! <= 2 : a.esforco! >= 3) && (q.y === 0 ? a.impacto! >= 4 : a.impacto! <= 3)).length);

  return (
    <div className="pagina">
      <div className="barra-filtros">
        <div>
          <p className="eyebrow">Matriz de esforço e impacto</p>
          <h1 className="h1">Cada ponto é uma ação</h1>
          <p className="nota">Arraste um ponto para mudar a nota. Clique para ver a ação e ajustar impacto e esforço.</p>
        </div>
        <div className="filtros-dir">
          <select value={fase} onChange={(e) => { setFase(e.target.value); setMacro('todas'); }}>
            <option value="todas">Todas as fases</option>
            {d.fases.map((f) => <option key={f.id} value={f.id}>Fase {f.id.slice(1)}</option>)}
          </select>
          <select value={macro} onChange={(e) => setMacro(e.target.value)}>
            <option value="todas">Todas as macroações</option>
            {d.macroacoes.filter((m) => fase === 'todas' || m.fase_id === fase).sort(porCodigo).map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.nome}</option>)}
          </select>
          <label className="toggle"><input type="checkbox" checked={verBacklog} onChange={(e) => setVerBacklog(e.target.checked)} /> Mostrar backlog</label>
        </div>
      </div>

      <div className="matriz-wrap">
        <div className="eixo-y"><span>Impacto</span></div>
        <div className="matriz-col">
          <div className="matriz" ref={area} onPointerMove={onMove}>
            {QUAD.map((q, i) => (
              <div key={q.nome} className="quad" style={{ left: q.x ? '40%' : 0, top: q.y ? '40%' : 0, width: q.x ? '60%' : '40%', height: q.y ? '60%' : '40%', background: q.cor }}>
                <b>{q.nome}</b><span>{q.dica} · {contagem[i]}</span>
              </div>
            ))}
            {[1, 2, 3, 4].map((n) => <i key={`v${n}`} className="linha-v" style={{ left: `${n * 20}%` }} />)}
            {[1, 2, 3, 4].map((n) => <i key={`h${n}`} className="linha-h" style={{ top: `${n * 20}%` }} />)}
            {lista.map((a) => {
              const p = pos.get(a.id)!;
              const arr = arrasto?.id === a.id && moveu.current;
              const r = area.current?.getBoundingClientRect();
              const style = arr && r
                ? { left: `${((arrasto!.x - r.left) / r.width) * 100}%`, top: `${((arrasto!.y - r.top) / r.height) * 100}%` }
                : { left: `${p.left}%`, top: `${p.top}%` };
              return (
                <button
                  key={a.id}
                  className={`ponto ${p.denso ? 'denso' : ''} ${a.status !== 'ativa' ? 'ponto-backlog' : ''} ${arr ? 'arrastando' : ''}`}
                  style={{ ...style, background: a.status !== 'ativa' ? '#fff' : FASE_COR[a.fase_id ?? 'F1'], borderColor: FASE_COR[a.fase_id ?? 'F1'] }}
                  title={`${a.codigo} · ${a.nome}`}
                  onPointerDown={(e) => onDown(e, a)}
                  onPointerUp={(e) => onUp(e, a)}
                >
                  <span className="ponto-rot">{a.codigo}</span>
                </button>
              );
            })}
          </div>
          <div className="eixo-x"><span>Esforço baixo</span><b>Esforço</b><span>Esforço alto</span></div>
        </div>
      </div>
      <div className="legenda">
        {d.fases.map((f) => <span key={f.id}><i style={{ background: FASE_COR[f.id] }} /> Fase {f.id.slice(1)}</span>)}
        {verBacklog && <span><i className="leg-backlog" /> Backlog</span>}
        <span>{lista.length} ações na matriz</span>
      </div>

      {sel && <PopupAcao a={sel} onClose={() => setAberta(null)} />}
    </div>
  );
}

function PopupAcao({ a, onClose }: { a: Acao; onClose: () => void }) {
  const { dados, moverAcao } = useDados();
  const m = dados!.macroacoes.find((x) => x.id === a.macroacao_id);
  return (
    <Modal titulo={`${a.codigo} · ${a.nome}`} onClose={onClose}>
      <div className="chips"><FaseTag id={a.fase_id} /><StatusChip status={a.status} /><PrioChip a={a} /></div>
      {m && <p className="mini"><b>{m.codigo}</b> · {m.nome}</p>}
      {a.oque && <p>{a.oque}</p>}
      <Pessoas resp={a.responsavel} areas={a.areas_envolvidas} />
      <p className="mini">Orçamento: <b>{faixa(a.orcamento_min, a.orcamento_max)}</b> · Quando: {a.quando || '—'}</p>
      <div className="form-grid">
        <label className="campo"><span className="campo-rot">Impacto ({nivel(a.impacto)})</span>
          <NivelSelect value={a.impacto} onChange={(v) => v && moverAcao(a.id, v, a.esforco ?? 3)} />
        </label>
        <label className="campo"><span className="campo-rot">Esforço ({nivel(a.esforco)})</span>
          <NivelSelect value={a.esforco} onChange={(v) => v && moverAcao(a.id, a.impacto ?? 3, v)} />
        </label>
      </div>
      <div className="acoes-form">
        <Link className="btn" to={`/acao/${a.id}`}>Abrir a ação</Link>
        <button className="btn btn-sec" onClick={onClose}>Fechar</button>
      </div>
    </Modal>
  );
}
