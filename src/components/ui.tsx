import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Acao, Dados, Macro } from '../types';
import { FASE_COR, FASE_SOFT, faixa, nivel, norm, prioridade } from '../util';
import { useDados } from '../store';

export function Logo() {
  return (
    <span className="logo" aria-label="MRV&CO">
      MRV<span className="logo-co">&amp;CO</span>
    </span>
  );
}

// Um ícone por fase: a casa arrumada (F1), a porta aberta para quem chega (F2) e o brilho de quem encanta (F3).
const FASE_ICONE: Record<string, ReactNode> = {
  F1: <><path d="M4 11.2 12 4.5l8 6.7" /><path d="M6.2 9.6V19.5h11.6V9.6" /><path d="M10 19.5v-5h4v5" /></>,
  F2: <><path d="M5 20h14" /><path d="M7 20V4.5h8.5V20" /><path d="M15.5 4.5 11 6.2V21.6l4.5-1.6" /><circle cx="12.9" cy="13" r=".6" fill="currentColor" /></>,
  F3: <><path d="M12 3.5c.7 4.2 2.3 5.8 6.5 6.5-4.2.7-5.8 2.3-6.5 6.5-.7-4.2-2.3-5.8-6.5-6.5 4.2-.7 5.8-2.3 6.5-6.5Z" /><path d="M18.5 15.5c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5Z" /></>,
};

export function FaseIcone({ id, tam = 16, className, cor }: { id: string | null; tam?: number; className?: string; cor?: string }) {
  if (!id || !FASE_ICONE[id]) return null;
  return (
    <svg className={`fase-ico ${className ?? ''}`} width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke={cor ?? 'currentColor'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {FASE_ICONE[id]}
    </svg>
  );
}

export function FaseTag({ id, curta }: { id: string | null; curta?: boolean }) {
  if (!id) return null;
  return (
    <span className="tag-fase" style={{ background: FASE_SOFT[id], color: id === 'F3' ? '#8a3f00' : '#014d2a' }}>
      <FaseIcone id={id} tam={13} cor={FASE_COR[id]} /> {curta ? id : `Fase ${id.slice(1)}`}
    </span>
  );
}

export function TipoChip({ tipo }: { tipo: string | null }) {
  if (!tipo) return <span className="tipo tipo-vazio">Sem tipo</span>;
  return <span className={`tipo tipo-${norm(tipo).replace(/[^a-z]+/g, '-')}`}>{tipo}</span>;
}

export function Chip({ children, tom = 'neutro', title }: { children: ReactNode; tom?: 'neutro' | 'verde' | 'laranja' | 'cinza' | 'amarelo'; title?: string }) {
  return <span className={`chip chip-${tom}`} title={title}>{children}</span>;
}

export function StatusChip({ status }: { status: Acao['status'] }) {
  if (status === 'ativa') return <Chip tom="verde">No plano</Chip>;
  if (status === 'backlog') return <Chip tom="amarelo">Backlog</Chip>;
  return <Chip tom="cinza">Juntada a outra</Chip>;
}

export function PrioChip({ a }: { a: Pick<Acao, 'impacto' | 'esforco'> }) {
  const p = prioridade(a);
  const tom = p === 'Ganho rápido' ? 'verde' : p === 'Aposta' ? 'laranja' : p === 'Ajuste' ? 'neutro' : 'cinza';
  return <Chip tom={tom}>{p}</Chip>;
}

export function Escala({ valor, rotulo }: { valor: number | null; rotulo: string }) {
  return (
    <div className="escala" title={`${rotulo}: ${nivel(valor)}`}>
      <span className="escala-rot">{rotulo}</span>
      <span className="escala-pts">
        {[1, 2, 3, 4, 5].map((n) => <i key={n} className={valor && n <= valor ? 'on' : ''} />)}
      </span>
      <span className="escala-val">{nivel(valor)}</span>
    </div>
  );
}

export function Modal({ titulo, onClose, children, largo }: { titulo: string; onClose: () => void; children: ReactNode; largo?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${largo ? 'modal-largo' : ''}`} role="dialog" aria-label={titulo}>
        <div className="modal-topo">
          <h3>{titulo}</h3>
          <button className="fechar" onClick={onClose} aria-label="Fechar">×</button>
        </div>
        <div className="modal-corpo">{children}</div>
      </div>
    </div>
  );
}

export function Campo({ rotulo, children, ajuda }: { rotulo: string; children: ReactNode; ajuda?: string }) {
  return (
    <label className="campo">
      <span className="campo-rot">{rotulo}</span>
      {children}
      {ajuda && <span className="campo-ajuda">{ajuda}</span>}
    </label>
  );
}

export function NivelSelect({ value, onChange }: { value: number | null; onChange: (n: number | null) => void }) {
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
      <option value="">—</option>
      {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} · {nivel(n)}</option>)}
    </select>
  );
}

/** Campo de áreas: escolhe das já cadastradas ou digita uma nova. */
export function AreasInput({ value, onChange, opcoes, excluir }: { value: string[]; onChange: (v: string[]) => void; opcoes: string[]; excluir?: string | null }) {
  const [txt, setTxt] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  const add = (s: string) => {
    const t = s.trim();
    if (t && !value.includes(t)) onChange([...value, t]);
    setTxt('');
  };
  const disp = opcoes.filter((o) => !value.includes(o) && o !== excluir);
  return (
    <div className="areas-input" onClick={() => ref.current?.focus()}>
      {value.map((v) => (
        <span key={v} className="chip chip-verde">
          {v}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Tirar ${v}`}>×</button>
        </span>
      ))}
      <input
        ref={ref}
        list="lista-areas"
        value={txt}
        placeholder={value.length ? '' : 'Escolha ou digite uma área'}
        onChange={(e) => {
          const v = e.target.value;
          if (disp.includes(v)) add(v); else setTxt(v);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(txt); }
          if (e.key === 'Backspace' && !txt && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => txt && add(txt)}
      />
      <datalist id="lista-areas">{disp.map((o) => <option key={o} value={o} />)}</datalist>
    </div>
  );
}

export function AreaSelect({ value, onChange, opcoes }: { value: string | null; onChange: (v: string | null) => void; opcoes: string[] }) {
  return (
    <>
      <input list="lista-resp" value={value ?? ''} placeholder="Área responsável" onChange={(e) => onChange(e.target.value || null)} />
      <datalist id="lista-resp">{opcoes.map((o) => <option key={o} value={o} />)}</datalist>
    </>
  );
}

export function Pessoas({ resp, areas }: { resp: string | null; areas: string[] }) {
  return (
    <div className="pessoas">
      <div><span className="mini-rot">Responsável</span><b>{resp || 'A definir'}</b></div>
      {areas.length > 0 && (
        <div><span className="mini-rot">Áreas envolvidas</span><span className="chips">{areas.map((a) => <Chip key={a}>{a}</Chip>)}</span></div>
      )}
    </div>
  );
}

export function AcaoCard({ a, dados, mostrarMacro, onMudou }: { a: Acao; dados: Dados; mostrarMacro?: boolean; onMudou?: (id: string) => void }) {
  const m = dados.macroacoes.find((x) => x.id === a.macroacao_id);
  const fr = dados.frentes.find((x) => x.id === a.dho_frente_id);
  return (
    <Link to={`/acao/${a.id}`} className={`acao-card ${a.status !== 'ativa' ? 'apagada' : ''}`} style={{ borderTopColor: FASE_COR[a.fase_id ?? 'F1'] }}>
      <div className="acao-card-topo">
        <span className="codigo">{a.codigo}</span>
        <FaseTag id={a.fase_id} curta />
        <span className="acao-card-toggle"><PlanoToggle a={a} rotulo onMudou={onMudou} /></span>
      </div>
      <p className="acao-card-nome">{a.nome}</p>
      {a.oque && <p className="acao-card-oque">{a.oque}</p>}
      <div className="acao-card-meta">
        {mostrarMacro && m && <span>{m.codigo} · {m.nome}</span>}
        {fr && <span>DHO {fr.id.slice(1)} · {fr.nome}</span>}
        <span>{a.responsavel || 'Responsável a definir'}</span>
      </div>
      <div className="acao-card-pe">
        <PrioChip a={a} />
        <span className="din">{faixa(a.orcamento_min, a.orcamento_max)}</span>
      </div>
    </Link>
  );
}

export function useMacroDe(dados: Dados) {
  return (id: string | null): Macro | undefined => dados.macroacoes.find((m) => m.id === id);
}

export function Vazio({ children }: { children: ReactNode }) {
  return <div className="vazio">{children}</div>;
}

export function Confirmar({ texto, onSim, onNao }: { texto: string; onSim: () => void; onNao: () => void }) {
  return (
    <Modal titulo="Confirmar" onClose={onNao}>
      <p>{texto}</p>
      <div className="acoes-form">
        <button className="btn btn-perigo" onClick={onSim}>Sim, excluir</button>
        <button className="btn btn-sec" onClick={onNao}>Cancelar</button>
      </div>
    </Modal>
  );
}

/** Botão de liga e desliga: a ação fica no plano ou vai para o backlog. Funciona dentro de links e linhas clicáveis. */
export function PlanoToggle({ a, rotulo, onMudou }: { a: Pick<Acao, 'id' | 'status' | 'codigo'>; rotulo?: boolean; onMudou?: (id: string) => void }) {
  const { statusAcao } = useDados();
  if (a.status === 'juntada') return <Chip tom="cinza">Juntada</Chip>;
  const noPlano = a.status === 'ativa';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={noPlano}
      aria-label={`${a.codigo ?? 'Ação'}: ${noPlano ? 'no plano. Mandar para o backlog' : 'no backlog. Trazer para o plano'}`}
      title={noPlano ? 'No plano. Clique para mandar para o backlog' : 'No backlog. Clique para trazer para o plano'}
      className={`switch-btn ${noPlano ? 'on' : ''} ${rotulo ? 'com-rot' : ''}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onMudou?.(a.id);
        statusAcao(a.id, noPlano ? 'backlog' : 'ativa');
      }}
    >
      <span className="switch-trilho"><i /></span>
      {rotulo && <span className="switch-rot">{noPlano ? 'No plano' : 'Backlog'}</span>}
    </button>
  );
}
