import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDados } from '../store';
import { FaseTag, StatusChip } from './ui';
import { norm, porCodigo } from '../util';

interface Resultado { tipo: 'projeto' | 'acao'; id: string; codigo: string | null; nome: string; sub: string; fase: string | null; to: string; status?: 'ativa' | 'backlog' | 'juntada' }

/** Busca em todo o plano: projetos e ações, por código, nome, descrição e áreas. */
export function Busca() {
  const { dados } = useDados();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [aberto, setAberto] = useState(false);
  const [sel, setSel] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const loc = useLocation();
  useEffect(() => { setQ(''); setAberto(false); }, [loc.pathname]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      const digitando = ['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName) || alvo.isContentEditable;
      if ((e.key === '/' && !digitando) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        ref.current?.focus();
        setAberto(true);
      }
    };
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false); };
    window.addEventListener('keydown', k);
    window.addEventListener('mousedown', fora);
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('mousedown', fora); };
  }, []);

  const resultados = useMemo<Resultado[]>(() => {
    const t = norm(q.trim());
    if (!t || !dados) return [];
    const termos = t.split(/\s+/);
    const casa = (s: string) => { const n = norm(s); return termos.every((x) => n.includes(x)); };
    const pontua = (codigo: string | null, nome: string) => (norm(codigo ?? '') === t ? 0 : norm(nome).includes(t) || norm(codigo ?? '').startsWith(t) ? 1 : 2);
    const projetos = dados.macroacoes
      .filter((m) => casa(`${m.codigo} ${m.nome} ${m.oque ?? ''} ${m.responsavel ?? ''} ${m.areas_envolvidas.join(' ')}`))
      .sort((a, b) => pontua(a.codigo, a.nome) - pontua(b.codigo, b.nome) || porCodigo(a, b))
      .slice(0, 5)
      .map<Resultado>((m) => ({ tipo: 'projeto', id: m.id, codigo: m.codigo, nome: m.nome, sub: m.oque ?? '', fase: m.fase_id, to: `/fase/${m.fase_id}#proj-${m.codigo}` }));
    const acoes = dados.acoes
      .filter((a) => casa(`${a.codigo} ${a.nome} ${a.oque ?? ''} ${a.responsavel ?? ''} ${a.areas_envolvidas.join(' ')} ${a.notas ?? ''}`))
      .sort((a, b) => pontua(a.codigo, a.nome) - pontua(b.codigo, b.nome) || (a.status === 'ativa' ? 0 : 1) - (b.status === 'ativa' ? 0 : 1) || porCodigo(a, b))
      .slice(0, 8)
      .map<Resultado>((a) => {
        const m = dados.macroacoes.find((x) => x.id === a.macroacao_id);
        return { tipo: 'acao', id: a.id, codigo: a.codigo, nome: a.nome, sub: m ? `${m.codigo} · ${m.nome}` : 'Sem projeto', fase: a.fase_id, to: `/acao/${a.id}`, status: a.status };
      });
    return [...projetos, ...acoes];
  }, [q, dados]);

  useEffect(() => setSel(0), [q]);

  const ir = (r: Resultado) => { nav(r.to); setAberto(false); setQ(''); ref.current?.blur(); };

  return (
    <div className="busca-global" ref={caixa}>
      <span className="busca-lupa" aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M13 13l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </span>
      <input
        ref={ref}
        value={q}
        placeholder="Buscar ação ou projeto por nome, código ou área…"
        aria-label="Buscar no plano"
        onChange={(e) => { setQ(e.target.value); setAberto(true); }}
        onFocus={() => setAberto(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, resultados.length - 1)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
          if (e.key === 'Enter' && resultados[sel]) ir(resultados[sel]);
          if (e.key === 'Escape') { setAberto(false); ref.current?.blur(); }
        }}
      />
      {!q && <kbd className="busca-atalho">/</kbd>}
      {aberto && q.trim() && (
        <div className="busca-res" role="listbox">
          {resultados.length === 0 && <p className="busca-vazio">Nada encontrado para “{q}”.</p>}
          {resultados.map((r, i) => (
            <div key={r.tipo + r.id}>
              {(i === 0 || resultados[i - 1].tipo !== r.tipo) && <p className="busca-sec">{r.tipo === 'projeto' ? 'Projetos' : 'Ações'}</p>}
              <button className={`busca-item ${i === sel ? 'on' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => ir(r)} role="option" aria-selected={i === sel}>
                <span className="codigo">{r.codigo}</span>
                <span className="busca-txt">
                  <b>{r.nome}</b>
                  <span>{r.sub}</span>
                </span>
                <span className="busca-tags"><FaseTag id={r.fase} curta />{r.status && r.status !== 'ativa' && <StatusChip status={r.status} />}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
