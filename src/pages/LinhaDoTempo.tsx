import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDados } from '../store';
import type { Acao, Macro } from '../types';
import { AcaoPopup } from '../components/AcaoPopup';
import { FaseIcone } from '../components/ui';
import { FASE_COR, FASE_SOFT, porCodigo } from '../util';
import { fimDe, inicioDe, isoMes } from '../plano';

const ANO0 = 2027;
const TOTAL = 36; // jan/2027 a dez/2029
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const TEXTO_BARRA: Record<string, string> = { F1: '#fff', F2: '#013d21', F3: '#013d21' };
const ROT = 320; // largura da coluna de nomes
const ZOOM = {
  tudo: { de: 0, n: 36, min: 22, rot: '2027 a 2029' },
  '2027': { de: 0, n: 12, min: 56, rot: '2027' },
  '2028': { de: 12, n: 12, min: 56, rot: '2028' },
  '2029': { de: 24, n: 12, min: 56, rot: '2029' },
} as const;
type Zoom = keyof typeof ZOOM;

const idx = (d: Date) => (d.getFullYear() - ANO0) * 12 + d.getMonth();
const dataIdx = (i: number) => new Date(ANO0 + Math.floor(i / 12), i % 12, 1);
const rotMes = (i: number) => `${MES[i % 12]}/${String(ANO0 + Math.floor(i / 12)).slice(2)}`;
const limita = (i: number) => Math.max(0, Math.min(TOTAL - 1, i));

interface Arrasto { id: string; modo: 'mover' | 'ini' | 'fim'; x0: number; ini0: number; fim0: number; ini: number; fim: number; moveu: boolean }

export default function LinhaDoTempo() {
  const { dados, datasAcao } = useDados();
  const d = dados!;
  const [fase, setFase] = useState('todas');
  const [macro, setMacro] = useState('todas');
  const [resp, setResp] = useState('todas');
  const [verBacklog, setVerBacklog] = useState(false);
  const [zoom, setZoom] = useState<Zoom>('tudo');
  const [fechados, setFechados] = useState<Set<string>>(new Set());
  const [aberta, setAberta] = useState<string | null>(null);
  const [arrasto, setArrasto] = useState<Arrasto | null>(null);
  const arr = useRef<Arrasto | null>(null);
  const zz = ZOOM[zoom];
  const caixa = useRef<HTMLDivElement>(null);
  const [larg, setLarg] = useState(1100);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setLarg(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // A escala ocupa a largura do quadro; abaixo do mínimo, rola de lado.
  const z = { ...zz, col: Math.max(zz.min, Math.floor((larg - ROT - 2) / zz.n)) };

  const span = (a: Acao) => {
    if (arrasto?.id === a.id) return { ini: arrasto.ini, fim: arrasto.fim };
    const ini = limita(idx(inicioDe(a)));
    return { ini, fim: Math.max(ini, limita(idx(fimDe(a)))) };
  };

  const acoes = useMemo(() => d.acoes
    .filter((a) => (verBacklog ? a.status !== 'juntada' : a.status === 'ativa'))
    .filter((a) => fase === 'todas' || a.fase_id === fase)
    .filter((a) => macro === 'todas' || a.macroacao_id === macro)
    .filter((a) => resp === 'todas' || a.responsavel === resp || a.areas_envolvidas.includes(resp))
    .filter((a) => {
      // Na visão de um ano, só o que acontece nele (ou segue como rotina dentro dele).
      const ini = idx(inicioDe(a)), fim = idx(fimDe(a));
      return fim >= zz.de && ini <= zz.de + zz.n - 1 || (a.continua && fim < zz.de);
    })
    .sort(porCodigo), [d.acoes, fase, macro, resp, verBacklog, zz]);

  const grupos = useMemo(() => d.fases.map((f) => ({
    f,
    projetos: d.macroacoes.filter((m) => m.fase_id === f.id).sort(porCodigo)
      .map((m) => ({ m, acoes: acoes.filter((a) => a.macroacao_id === m.id) }))
      .filter((p) => p.acoes.length),
    soltas: acoes.filter((a) => a.fase_id === f.id && !a.macroacao_id),
  })).filter((g) => g.projetos.length || g.soltas.length), [d.fases, d.macroacoes, acoes]);

  const responsaveis = useMemo(() => [...new Set(d.acoes.filter((a) => a.status !== 'juntada').flatMap((a) => [a.responsavel, ...a.areas_envolvidas]).filter((x): x is string => !!x))].sort(), [d.acoes]);

  const largura = z.n * z.col;
  const px = (i: number) => (i - z.de) * z.col;

  // Arrastar: o corpo da barra muda as datas juntas; as pontas mudam início ou fim.
  const down = (e: React.PointerEvent, a: Acao, modo: Arrasto['modo']) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const s = span(a);
    const n: Arrasto = { id: a.id, modo, x0: e.clientX, ini0: s.ini, fim0: s.fim, ini: s.ini, fim: s.fim, moveu: false };
    arr.current = n;
    setArrasto(n);
  };
  const move = (e: React.PointerEvent) => {
    const g = arr.current;
    if (!g) return;
    const dx = e.clientX - g.x0;
    if (!g.moveu && Math.abs(dx) < 4) return;
    const dm = Math.round(dx / z.col);
    let ini = g.ini0, fim = g.fim0;
    if (g.modo === 'mover') {
      const dur = g.fim0 - g.ini0;
      ini = Math.max(0, Math.min(TOTAL - 1 - dur, g.ini0 + dm));
      fim = ini + dur;
    } else if (g.modo === 'ini') ini = Math.min(g.fim0, limita(g.ini0 + dm));
    else fim = Math.max(g.ini0, limita(g.fim0 + dm));
    const n = { ...g, ini, fim, moveu: true };
    arr.current = n;
    setArrasto(n);
  };
  const up = async (a: Acao) => {
    const g = arr.current;
    arr.current = null;
    setArrasto(null);
    if (!g) return;
    if (!g.moveu) { setAberta(a.id); return; }
    if (g.ini !== g.ini0 || g.fim !== g.fim0) await datasAcao(a.id, isoMes(dataIdx(g.ini)), isoMes(dataIdx(g.fim)));
  };

  const alternar = (id: string) => setFechados((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const todosProj = grupos.flatMap((g) => g.projetos.map((p) => p.m.id));
  const tudoFechado = todosProj.length > 0 && todosProj.every((id) => fechados.has(id));

  const editar = d.acoes.find((a) => a.id === aberta);
  const meses = Array.from({ length: z.n }, (_, k) => z.de + k);
  const anos = [...new Set(meses.map((i) => Math.floor(i / 12)))];

  const barra = (a: Acao) => {
    const s = span(a);
    if (s.fim < z.de || s.ini > z.de + z.n - 1) return a.continua && s.fim < z.de ? <i className="tl-rotina" style={{ left: 0, width: largura }} /> : null;
    const l = px(Math.max(s.ini, z.de));
    const w = px(Math.min(s.fim, z.de + z.n - 1) + 1) - l;
    const cor = FASE_COR[a.fase_id ?? 'F1'];
    const back = a.status !== 'ativa';
    const ativo = arrasto?.id === a.id;
    return (
      <>
        {a.continua && s.fim < z.de + z.n - 1 && <i className="tl-rotina" style={{ left: l + w, width: largura - (l + w), color: cor }} />}
        <div
          className={`tl-barra ${back ? 'tl-backlog' : ''} ${ativo ? 'tl-arrastando' : ''}`}
          style={{ left: l + 2, width: Math.max(w - 4, 10), background: back ? '#fff' : cor, borderColor: cor, color: back ? cor : TEXTO_BARRA[a.fase_id ?? 'F1'] }}
          title={`${a.codigo} · ${a.nome}\n${rotMes(s.ini)} a ${rotMes(s.fim)}${a.continua ? ', depois segue como rotina' : ''}`}
          onPointerDown={(e) => down(e, a, 'mover')}
          onPointerMove={move}
          onPointerUp={() => up(a)}
        >
          <span className="tl-alca tl-alca-i" onPointerDown={(e) => down(e, a, 'ini')} onPointerMove={move} onPointerUp={() => up(a)} />
          <span className="tl-barra-txt">{ativo ? `${rotMes(s.ini)} a ${rotMes(s.fim)}` : w > 60 ? a.codigo : ''}</span>
          <span className="tl-alca tl-alca-f" onPointerDown={(e) => down(e, a, 'fim')} onPointerMove={move} onPointerUp={() => up(a)} />
        </div>
      </>
    );
  };

  const linhaAcao = (a: Acao) => (
    <div key={a.id} className="tl-linha">
      <button className="tl-rot tl-rot-acao" onClick={() => setAberta(a.id)} title={a.nome}>
        <span className="codigo">{a.codigo}</span> <span className="tl-nome">{a.nome}</span>
      </button>
      <div className="tl-trilho" style={{ width: largura }}>{barra(a)}</div>
    </div>
  );

  const linhaProjeto = (m: Macro, lista: Acao[]) => {
    const ss = lista.map(span);
    const ini = Math.min(...ss.map((s) => s.ini)), fim = Math.max(...ss.map((s) => s.fim));
    const l = px(Math.max(ini, z.de)), r = px(Math.min(fim, z.de + z.n - 1) + 1);
    const fechado = fechados.has(m.id);
    return (
      <div className="tl-linha tl-linha-proj">
        <button className="tl-rot tl-rot-proj" onClick={() => alternar(m.id)} aria-expanded={!fechado}>
          <span className={`tl-seta ${fechado ? '' : 'aberta'}`}>›</span>
          <span className="codigo">{m.codigo}</span> <span className="tl-nome">{m.nome}</span>
          <span className="tl-conta">{lista.length}</span>
        </button>
        <div className="tl-trilho" style={{ width: largura }}>
          {r > l && fim >= z.de && ini <= z.de + z.n - 1 && (
            <div className="tl-resumo" style={{ left: l + 2, width: r - l - 4, background: FASE_SOFT[m.fase_id ?? 'F1'], borderColor: FASE_COR[m.fase_id ?? 'F1'] }}
              title={`${m.codigo} · ${rotMes(ini)} a ${rotMes(fim)}`} />
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="pagina">
      <div className="barra-filtros">
        <div>
          <p className="eyebrow">Linha do tempo</p>
          <h1 className="h1">As ações no tempo</h1>
          <p className="nota">Cada barra vai do mês de início ao mês de fim da ação. Arraste a barra para mudar as datas, ou puxe uma das pontas. Clique para editar. A parte listrada é a ação seguindo como rotina.</p>
        </div>
        <div className="filtros-dir">
          <div className="seg" role="group" aria-label="Período">
            {(Object.keys(ZOOM) as Zoom[]).map((k) => <button key={k} className={zoom === k ? 'on' : ''} onClick={() => setZoom(k)}>{ZOOM[k].rot}</button>)}
          </div>
          <select value={fase} onChange={(e) => { setFase(e.target.value); setMacro('todas'); }}>
            <option value="todas">Todas as fases</option>
            {d.fases.map((f) => <option key={f.id} value={f.id}>Fase {f.id.slice(1)}</option>)}
          </select>
          <select value={macro} onChange={(e) => setMacro(e.target.value)}>
            <option value="todas">Todos os projetos</option>
            {d.macroacoes.filter((m) => fase === 'todas' || m.fase_id === fase).sort(porCodigo).map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.nome}</option>)}
          </select>
          <select value={resp} onChange={(e) => setResp(e.target.value)}>
            <option value="todas">Todas as áreas</option>
            {responsaveis.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <label className="toggle"><input type="checkbox" checked={verBacklog} onChange={(e) => setVerBacklog(e.target.checked)} /> Mostrar backlog</label>
        </div>
      </div>

      <div className="card tl-card">
        <div className="tl-topo">
          <span className="mini">{acoes.length} ações · {grupos.reduce((s, g) => s + g.projetos.length, 0)} projetos{zoom !== 'tudo' ? ` com algo em ${zz.rot}` : ''}</span>
          <button className="link" onClick={() => setFechados(tudoFechado ? new Set() : new Set(d.macroacoes.map((m) => m.id)))}>{tudoFechado ? 'Abrir todos os projetos' : 'Ver só os projetos'}</button>
        </div>
        <div className="tl-scroll" ref={caixa}>
          <div className="tl" style={{ width: ROT + largura }}>
            <div className="tl-cab">
              <div className="tl-linha">
                <div className="tl-rot tl-rot-cab">Projeto e ação</div>
                <div className="tl-trilho" style={{ width: largura }}>
                  {anos.map((y) => {
                    const de = Math.max(y * 12, z.de), ate = Math.min(y * 12 + 11, z.de + z.n - 1);
                    const fid = ['F1', 'F2', 'F3'][y];
                    return <div key={y} className="tl-ano" style={{ left: px(de), width: (ate - de + 1) * z.col, borderTopColor: FASE_COR[fid] }}><b>{ANO0 + y}</b> <span>Fase {y + 1}</span></div>;
                  })}
                </div>
              </div>
              <div className="tl-linha">
                <div className="tl-rot tl-rot-cab" />
                <div className="tl-trilho" style={{ width: largura }}>
                  {z.n === 12
                    ? meses.map((i) => <div key={i} className="tl-mes" style={{ left: px(i), width: z.col }}>{MES[i % 12]}</div>)
                    : meses.filter((i) => i % 3 === 0).map((i) => <div key={i} className="tl-mes" style={{ left: px(i), width: z.col * 3 }}>{`T${(i % 12) / 3 + 1}`}</div>)}
                </div>
              </div>
            </div>

            <div className="tl-corpo">
              <div className="tl-grade" style={{ left: ROT, width: largura }}>
                {meses.map((i) => <i key={i} className={i % 12 === 0 ? 'ano' : i % 3 === 0 ? 'tri' : ''} style={{ left: px(i) }} />)}
              </div>
              {grupos.map((g) => (
                <div key={g.f.id}>
                  <div className="tl-linha tl-linha-fase">
                    <div className="tl-rot tl-rot-fase" style={{ borderLeftColor: FASE_COR[g.f.id] }}><FaseIcone id={g.f.id} tam={15} cor={FASE_COR[g.f.id]} /> Fase {g.f.id.slice(1)}</div>
                    <div className="tl-trilho tl-fase-nome" style={{ width: largura }}><span>{g.f.nome}</span></div>
                  </div>
                  {g.projetos.map(({ m, acoes: lista }) => (
                    <div key={m.id}>
                      {linhaProjeto(m, lista)}
                      {!fechados.has(m.id) && lista.map(linhaAcao)}
                    </div>
                  ))}
                  {g.soltas.map(linhaAcao)}
                </div>
              ))}
              {grupos.length === 0 && <p className="mini tl-vazio">Nenhuma ação com esses filtros.</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="legenda">
        {d.fases.map((f) => <span key={f.id}><FaseIcone id={f.id} tam={14} cor={FASE_COR[f.id]} /> Fase {f.id.slice(1)}</span>)}
        <span><i className="leg-rotina" /> Segue como rotina</span>
        {verBacklog && <span><i className="leg-backlog" /> Backlog</span>}
        <span>As datas saíram do campo "Quando" de cada ação. Ajuste aqui e elas ficam gravadas.</span>
      </div>

      {editar && <AcaoPopup key={editar.id} a={editar} onClose={() => setAberta(null)} />}
    </div>
  );
}
