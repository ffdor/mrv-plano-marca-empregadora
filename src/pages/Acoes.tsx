import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDados } from '../store';
import { AcaoCard, FaseTag, PlanoToggle, PrioChip, StatusChip, Vazio } from '../components/ui';
import { faixa, norm, porCodigo, prioridade } from '../util';

export default function Acoes() {
  const { dados } = useDados();
  const d = dados!;
  const nav = useNavigate();
  const [qs, setQs] = useSearchParams();
  const [busca, setBusca] = useState('');
  // Ações que mudaram de status nesta visita continuam na lista, para dar para voltar atrás.
  const [mexidas, setMexidas] = useState<Set<string>>(new Set());
  const mexeu = (id: string) => setMexidas((s) => new Set(s).add(id));
  const get = (k: string, def = 'todas') => qs.get(k) ?? def;
  const setF = (k: string, v: string) => {
    const n = new URLSearchParams(qs);
    if (v === 'todas' || (k === 'status' && v === 'ativa')) n.delete(k); else n.set(k, v);
    setQs(n, { replace: true });
  };
  const status = get('status', 'ativa');
  const fase = get('fase'), macro = get('macro'), dho = get('dho'), evp = get('evp'), resp = get('resp'), prio = get('prio');
  const modo = get('ver', 'lista');

  const lista = useMemo(() => {
    const q = norm(busca);
    return d.acoes.filter((a) =>
      (status === 'todas' || a.status === status || mexidas.has(a.id)) &&
      (fase === 'todas' || a.fase_id === fase) &&
      (macro === 'todas' || a.macroacao_id === macro) &&
      (dho === 'todas' || a.dho_frente_id === dho) &&
      (evp === 'todas' || a.pilar_evp === evp) &&
      (resp === 'todas' || a.responsavel === resp || a.areas_envolvidas.includes(resp)) &&
      (prio === 'todas' || prioridade(a) === prio) &&
      (!q || norm(`${a.codigo} ${a.nome} ${a.oque ?? ''} ${a.responsavel ?? ''} ${a.areas_envolvidas.join(' ')}`).includes(q)),
    ).sort((a, b) => (a.fase_id ?? '').localeCompare(b.fase_id ?? '') || porCodigo(a, b));
  }, [d.acoes, busca, status, fase, macro, dho, evp, resp, prio, mexidas]);

  const responsaveis = [...new Set(d.acoes.flatMap((a) => [a.responsavel, ...a.areas_envolvidas]).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const macroDe = (id: string | null) => d.macroacoes.find((m) => m.id === id);
  const min = lista.reduce((s, a) => s + (a.orcamento_min ?? 0), 0), max = lista.reduce((s, a) => s + (a.orcamento_max ?? 0), 0);

  return (
    <div className="pagina">
      <div className="barra-filtros">
        <div>
          <p className="eyebrow">Banco de ações</p>
          <h1 className="h1">Todas as ações</h1>
          <p className="nota">{lista.length} ações · {faixa(min, max)}</p>
        </div>
        <div className="filtros-dir">
          <div className="seg">
            <button className={modo === 'lista' ? 'on' : ''} onClick={() => setF('ver', 'lista')}>Lista</button>
            <button className={modo === 'cards' ? 'on' : ''} onClick={() => setF('ver', 'cards')}>Cards</button>
          </div>
          <button className="btn" onClick={() => nav('/acao/nova')}>+ Nova ação</button>
        </div>
      </div>

      <div className="filtros">
        <input className="busca" placeholder="Buscar por nome, código, área…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select value={status} onChange={(e) => setF('status', e.target.value)}>
          <option value="ativa">No plano</option>
          <option value="backlog">Backlog</option>
          <option value="juntada">Juntadas</option>
          <option value="todas">Todos os status</option>
        </select>
        <select value={fase} onChange={(e) => setF('fase', e.target.value)}>
          <option value="todas">Todas as fases</option>
          {d.fases.map((f) => <option key={f.id} value={f.id}>Fase {f.id.slice(1)}</option>)}
        </select>
        <select value={macro} onChange={(e) => setF('macro', e.target.value)}>
          <option value="todas">Todos os projetos</option>
          {d.macroacoes.slice().sort(porCodigo).map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.nome}</option>)}
        </select>
        <select value={dho} onChange={(e) => setF('dho', e.target.value)}>
          <option value="todas">Todos os pilares de DHO</option>
          {d.frentes.map((f) => <option key={f.id} value={f.id}>DHO {f.id.slice(1)} · {f.nome}</option>)}
        </select>
        <select value={evp} onChange={(e) => setF('evp', e.target.value)}>
          <option value="todas">Todos os pilares do EVP</option>
          {d.pilares.map((p) => <option key={p.id} value={p.id}>EVP {p.id.slice(1)} · {p.titulo}</option>)}
        </select>
        <select value={resp} onChange={(e) => setF('resp', e.target.value)}>
          <option value="todas">Todas as áreas</option>
          {responsaveis.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select value={prio} onChange={(e) => setF('prio', e.target.value)}>
          <option value="todas">Toda prioridade</option>
          {['Ganho rápido', 'Aposta', 'Ajuste', 'Repensar'].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        {[...qs.keys()].some((k) => k !== 'ver') && <button className="link" onClick={() => setQs(modo === 'cards' ? { ver: 'cards' } : {}, { replace: true })}>Limpar filtros</button>}
      </div>

      {lista.length === 0 && <Vazio>Nenhuma ação com esses filtros.</Vazio>}

      {modo === 'cards' ? (
        <div className="cards">{lista.map((a) => <AcaoCard key={a.id} a={a} dados={d} mostrarMacro onMudou={mexeu} />)}</div>
      ) : (
        <div className="tabela-wrap">
          <table className="tabela">
            <thead>
              <tr><th className="col-toggle">No plano</th><th>Ação</th><th>Fase</th><th>Projeto</th><th>Pilar de DHO</th><th>Responsável</th><th>Prioridade</th><th className="num">Orçamento</th></tr>
            </thead>
            <tbody>
              {lista.map((a) => {
                const m = macroDe(a.macroacao_id);
                return (
                  <tr key={a.id} className={a.status !== 'ativa' ? 'apagada' : ''} onClick={() => nav(`/acao/${a.id}`)}>
                    <td className="col-toggle"><PlanoToggle a={a} onMudou={mexeu} /></td>
                    <td><Link to={`/acao/${a.id}`} onClick={(e) => e.stopPropagation()}><span className="codigo">{a.codigo}</span> {a.nome}</Link>{a.status !== 'ativa' && <> <StatusChip status={a.status} /></>}</td>
                    <td><FaseTag id={a.fase_id} curta /></td>
                    <td className="mini">{m ? `${m.codigo} · ${m.nome}` : '—'}</td>
                    <td className="mini">{a.dho_frente_id ? `${a.dho_frente_id.slice(1)} · ${d.frentes.find((f) => f.id === a.dho_frente_id)?.nome ?? ''}` : '—'}</td>
                    <td className="mini">{a.responsavel ?? '—'}{a.areas_envolvidas.length > 0 && <span className="cinza"> +{a.areas_envolvidas.length}</span>}</td>
                    <td><PrioChip a={a} /></td>
                    <td className="num din">{faixa(a.orcamento_min, a.orcamento_max)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
