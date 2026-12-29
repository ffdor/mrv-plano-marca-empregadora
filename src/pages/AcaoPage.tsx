import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useDados } from '../store';
import type { Acao, Referencia } from '../types';
import { AreaSelect, AreasInput, Campo, Chip, Confirmar, Escala, FaseTag, NivelSelect, Pessoas, PrioChip, StatusChip, PlanoToggle } from '../components/ui';
import { FASE_COR, TIPOS, faixa, porCodigo } from '../util';

const NOVA: Partial<Acao> = {
  nome: '', status: 'ativa', areas_envolvidas: [], referencias: [], impacto: 3, esforco: 3,
  esforco_tempo: 3, esforco_pessoas: 3, esforco_financeiro: 3, origem: 'Nova (aplicação)', continua: false,
};

export default function AcaoPage() {
  const { id } = useParams();
  return <AcaoInner key={id} />;
}

function AcaoInner() {
  const { id } = useParams();
  const [qs] = useSearchParams();
  const { dados } = useDados();
  const d = dados!;
  const nova = id === 'nova';
  const acao = d.acoes.find((a) => a.id === id);
  const [editando, setEditando] = useState(nova);

  const inicial = useMemo<Partial<Acao>>(() => {
    if (acao) return acao;
    const macro = d.macroacoes.find((m) => m.id === qs.get('macro'));
    return {
      ...NOVA,
      macroacao_id: macro?.id ?? null,
      fase_id: qs.get('fase') ?? macro?.fase_id ?? 'F1',
      dho_frente_id: macro?.dho_frente_id ?? null,
      dho_subfrente: macro?.dho_subfrente ?? null,
      responsavel: macro?.responsavel ?? null,
    };
  }, [acao, d.macroacoes, qs]);

  if (!nova && !acao) return <div className="pagina"><p>Ação não encontrada. <Link to="/acoes">Voltar para as ações</Link></p></div>;
  if (editando) return <AcaoForm inicial={inicial} onCancel={() => setEditando(false)} />;
  return <AcaoVer a={acao!} onEditar={() => setEditando(true)} />;
}

function AcaoVer({ a, onEditar }: { a: Acao; onEditar: () => void }) {
  const { dados, excluirAcao } = useDados();
  const nav = useNavigate();
  const d = dados!;
  const [confirmar, setConfirmar] = useState(false);
  const m = d.macroacoes.find((x) => x.id === a.macroacao_id);
  const fr = d.frentes.find((x) => x.id === a.dho_frente_id);
  const pil = d.pilares.find((x) => x.id === a.pilar_evp);
  const irmas = m ? d.acoes.filter((x) => x.macroacao_id === m.id && x.status === 'ativa' && x.id !== a.id).sort(porCodigo) : [];

  const w = [
    { k: 'O quê', v: a.oque, big: true },
    { k: 'Por quê', v: a.porque },
    { k: 'Onde', v: a.onde },
    { k: 'Quando', v: a.quando },
    { k: 'Quem', v: a.quem },
    { k: 'Como', v: a.como, big: true },
    { k: 'Quanto', v: a.quanto, extra: faixa(a.orcamento_min, a.orcamento_max) },
  ];

  return (
    <div className="pagina">
      <div className="migalha">
        <Link to={`/fase/${a.fase_id}`}>Fase {a.fase_id?.slice(1)}</Link>
        {m && <> / <span>{m.codigo} · {m.nome}</span></>}
        <> / <span>{a.codigo}</span></>
      </div>

      <section className="acao-hero" style={{ borderTopColor: FASE_COR[a.fase_id ?? 'F1'] }}>
        <div className="acao-hero-txt">
          <div className="chips">
            <span className="codigo">{a.codigo}</span>
            <FaseTag id={a.fase_id} />
            <StatusChip status={a.status} />
            <PrioChip a={a} />
          </div>
          <h1 className="acao-h1">{a.nome}</h1>
          {a.status === 'backlog' && a.motivo_backlog && <p className="aviso-suave">No backlog: {a.motivo_backlog}</p>}
        </div>
        <div className="acao-hero-botoes">
          <button className="btn" onClick={onEditar}>Editar</button>
          {a.status !== 'juntada' && <span className="toggle-caixa"><PlanoToggle a={a} rotulo /></span>}
          <button className="btn btn-perigo" onClick={() => setConfirmar(true)}>Excluir</button>
        </div>
      </section>

      <div className="acao-grid">
        <section className="w5">
          <p className="eyebrow">5W2H</p>
          {w.map((x) => (
            <div key={x.k} className={`w5-linha ${x.big ? 'w5-big' : ''}`}>
              <span className="w5-k">{x.k}</span>
              <div className="w5-v">
                <p>{x.v || <span className="placeholder">A preencher</span>}</p>
                {x.extra && <p className="w5-din">{x.extra}</p>}
              </div>
            </div>
          ))}
        </section>

        <aside className="acao-lado">
          <div className="card">
            <p className="mini-rot">Quem faz</p>
            <Pessoas resp={a.responsavel} areas={a.areas_envolvidas} />
          </div>
          <div className="card">
            <p className="mini-rot">Impacto e esforço</p>
            <Escala valor={a.impacto} rotulo="Impacto" />
            {a.porque_impacto && <p className="mini">{a.porque_impacto}</p>}
            <Escala valor={a.esforco} rotulo="Esforço geral" />
            <Escala valor={a.esforco_tempo} rotulo="Tempo" />
            <Escala valor={a.esforco_pessoas} rotulo="Pessoas" />
            <Escala valor={a.esforco_financeiro} rotulo="Financeiro" />
          </div>
          <div className="card">
            <p className="mini-rot">Onde se conecta</p>
            <dl className="dl">
              <dt>Projeto</dt><dd>{m ? `${m.codigo} · ${m.nome}` : '—'}</dd>
              <dt>Pilar de DHO</dt><dd>{fr ? `${fr.id.slice(1)} · ${fr.nome}` : '—'}</dd>
              <dt>Frente de DHO</dt><dd>{a.dho_subfrente || '—'}</dd>
              <dt>Projeto de DHO</dt><dd>{a.dho_projeto || '—'}</dd>
              <dt>Pilar do EVP</dt><dd>{pil ? `${pil.id.slice(1)} · ${pil.titulo}` : '—'}</dd>
            </dl>
          </div>
        </aside>
      </div>

      <section className="bloco grid2">
        <div className="card soft">
          <p className="mini-rot">Contexto</p>
          <dl className="dl">
            <dt>Dor que endereça</dt><dd>{a.dor || '—'}</dd>
            <dt>Público</dt><dd>{a.publico || '—'}</dd>
            <dt>Momento da jornada</dt><dd>{a.jornada || '—'}</dd>
            <dt>Tipo · Escopo</dt><dd>{[a.tipo, a.escopo].filter(Boolean).join(' · ') || '—'}</dd>
            <dt>Origem</dt><dd>{a.origem || '—'}</dd>
            <dt>Agrupamento</dt><dd>{a.agrupamento || '—'}</dd>
            <dt>Notas</dt><dd>{a.notas || '—'}</dd>
          </dl>
        </div>
        <div className="card soft">
          <p className="mini-rot">Como funciona em outras empresas</p>
          {a.referencias.length === 0 && <p className="mini">Sem referência de mercado ainda.</p>}
          <ul className="refs">
            {a.referencias.map((r) => (
              <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.label} ↗</a>{r.como && <span>{r.como}</span>}</li>
            ))}
          </ul>
          {m && m.referencias.length > 0 && (
            <details className="mini">
              <summary>Referências do projeto ({m.referencias.length})</summary>
              <ul className="refs">{m.referencias.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.label} ↗</a>{r.como && <span>{r.como}</span>}</li>)}</ul>
            </details>
          )}
        </div>
      </section>

      {irmas.length > 0 && (
        <section className="bloco">
          <p className="eyebrow">No mesmo projeto</p>
          <div className="chips">{irmas.map((x) => <Link key={x.id} to={`/acao/${x.id}`}><Chip>{x.codigo} · {x.nome}</Chip></Link>)}</div>
        </section>
      )}

      {confirmar && (
        <Confirmar
          texto={`Excluir “${a.nome}” de vez? Se for só para tirar do plano, prefira mandar para o backlog.`}
          onSim={async () => { await excluirAcao(a.id); nav(a.fase_id ? `/fase/${a.fase_id}` : '/acoes'); }}
          onNao={() => setConfirmar(false)}
        />
      )}
    </div>
  );
}

function AcaoForm({ inicial, onCancel }: { inicial: Partial<Acao>; onCancel: () => void }) {
  const { dados, salvarAcao } = useDados();
  const nav = useNavigate();
  const d = dados!;
  const [a, setA] = useState<Partial<Acao>>({ ...inicial });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const up = (p: Partial<Acao>) => setA((x) => ({ ...x, ...p }));
  const macrosFase = d.macroacoes.filter((m) => !a.fase_id || m.fase_id === a.fase_id).sort(porCodigo);

  async function salvar() {
    if (!a.nome?.trim()) { setErro('Dê um nome à ação.'); return; }
    setSalvando(true);
    setErro(null);
    try {
      const tres = [a.esforco_tempo, a.esforco_pessoas, a.esforco_financeiro].filter((x): x is number => !!x);
      const payload = { ...a, esforco: a.esforco ?? (tres.length ? Math.round(tres.reduce((s, x) => s + x, 0) / tres.length) : null) };
      const r = await salvarAcao(payload);
      if (inicial.id) onCancel(); else nav(`/acao/${r.id}`, { replace: true });
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  const voltar = () => (inicial.id ? onCancel() : nav(-1));
  const txt = (k: keyof Acao, rot: string, rows = 2) => (
    <Campo rotulo={rot}><textarea rows={rows} value={(a[k] as string) ?? ''} onChange={(e) => up({ [k]: e.target.value } as Partial<Acao>)} /></Campo>
  );
  const linha = (k: keyof Acao, rot: string) => (
    <Campo rotulo={rot}><input value={(a[k] as string) ?? ''} onChange={(e) => up({ [k]: e.target.value } as Partial<Acao>)} /></Campo>
  );

  return (
    <div className="pagina">
      <div className="migalha"><button className="link" onClick={voltar}>← Voltar</button></div>
      <h1 className="acao-h1">{inicial.id ? `Editar ${inicial.codigo}` : 'Nova ação'}</h1>

      <section className="form-bloco">
        <p className="eyebrow">Básico</p>
        <div className="form-grid">
          <div className="span2">{linha('nome', 'Nome da ação')}</div>
          <Campo rotulo="Status">
            <select value={a.status} onChange={(e) => up({ status: e.target.value as Acao['status'] })}>
              <option value="ativa">No plano</option>
              <option value="backlog">Backlog</option>
              <option value="juntada">Juntada a outra</option>
            </select>
          </Campo>
          {a.status !== 'ativa' ? linha('motivo_backlog', 'Motivo') : <Campo rotulo="Código"><input value={a.codigo ?? ''} placeholder="Gerado se ficar vazio" onChange={(e) => up({ codigo: e.target.value })} /></Campo>}
          <Campo rotulo="Fase">
            <select value={a.fase_id ?? ''} onChange={(e) => up({ fase_id: e.target.value })}>
              {d.fases.map((f) => <option key={f.id} value={f.id}>Fase {f.id.slice(1)} · {f.nome}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Projeto">
            <select value={a.macroacao_id ?? ''} onChange={(e) => {
              const m = d.macroacoes.find((x) => x.id === e.target.value);
              up({ macroacao_id: e.target.value || null, ...(m && !a.dho_frente_id ? { dho_frente_id: m.dho_frente_id, dho_subfrente: m.dho_subfrente } : {}) });
            }}>
              <option value="">Sem projeto</option>
              {macrosFase.map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.nome}</option>)}
            </select>
          </Campo>
          <div className="span2">{txt('oque', 'O que é', 3)}</div>
        </div>
      </section>

      <section className="form-bloco">
        <p className="eyebrow">Quem faz</p>
        <div className="form-grid">
          <Campo rotulo="Responsável (área)"><AreaSelect value={a.responsavel ?? null} onChange={(v) => up({ responsavel: v })} opcoes={d.areas} /></Campo>
          <Campo rotulo="Áreas envolvidas"><AreasInput value={a.areas_envolvidas ?? []} onChange={(v) => up({ areas_envolvidas: v })} opcoes={d.areas} excluir={a.responsavel} /></Campo>
        </div>
      </section>

      <section className="form-bloco">
        <p className="eyebrow">5W2H</p>
        <div className="form-grid">
          {txt('porque', 'Por quê')}
          {txt('onde', 'Onde')}
          {txt('quando', 'Quando')}
          {txt('quem', 'Quem')}
          <div className="form-grid-2">
            <Campo rotulo="Começa em"><input type="month" min="2027-01" max="2029-12" value={a.inicio?.slice(0, 7) ?? ''} onChange={(e) => up({ inicio: e.target.value ? `${e.target.value}-01` : null })} /></Campo>
            <Campo rotulo="Termina em"><input type="month" min="2027-01" max="2029-12" value={a.fim?.slice(0, 7) ?? ''} onChange={(e) => up({ fim: e.target.value ? `${e.target.value}-01` : null })} /></Campo>
          </div>
          <label className="toggle" style={{ alignSelf: 'end', justifySelf: 'start' }}><input type="checkbox" checked={!!a.continua} onChange={(e) => up({ continua: e.target.checked })} /> Segue como rotina depois do fim</label>
          <div className="span2">{txt('como', 'Como', 3)}</div>
          {txt('quanto', 'Quanto (texto)')}
          <div className="form-grid-2">
            <Campo rotulo="Orçamento mínimo (R$)"><input type="number" min={0} step={1000} value={a.orcamento_min ?? ''} onChange={(e) => up({ orcamento_min: e.target.value === '' ? null : Number(e.target.value) })} /></Campo>
            <Campo rotulo="Orçamento máximo (R$)"><input type="number" min={0} step={1000} value={a.orcamento_max ?? ''} onChange={(e) => up({ orcamento_max: e.target.value === '' ? null : Number(e.target.value) })} /></Campo>
          </div>
        </div>
      </section>

      <section className="form-bloco">
        <p className="eyebrow">Impacto e esforço</p>
        <div className="form-grid form-grid-4">
          <Campo rotulo="Impacto"><NivelSelect value={a.impacto ?? null} onChange={(v) => up({ impacto: v })} /></Campo>
          <Campo rotulo="Esforço geral" ajuda="Usado na matriz"><NivelSelect value={a.esforco ?? null} onChange={(v) => up({ esforco: v })} /></Campo>
          <Campo rotulo="Esforço de tempo"><NivelSelect value={a.esforco_tempo ?? null} onChange={(v) => up({ esforco_tempo: v })} /></Campo>
          <Campo rotulo="Esforço de pessoas"><NivelSelect value={a.esforco_pessoas ?? null} onChange={(v) => up({ esforco_pessoas: v })} /></Campo>
          <Campo rotulo="Esforço financeiro"><NivelSelect value={a.esforco_financeiro ?? null} onChange={(v) => up({ esforco_financeiro: v })} /></Campo>
          <div className="span3">{txt('porque_impacto', 'Por que esse impacto')}</div>
        </div>
      </section>

      <section className="form-bloco">
        <p className="eyebrow">Conexões</p>
        <div className="form-grid">
          <Campo rotulo="Pilar de DHO">
            <select value={a.dho_frente_id ?? ''} onChange={(e) => up({ dho_frente_id: e.target.value || null })}>
              <option value="">—</option>
              {d.frentes.map((f) => <option key={f.id} value={f.id}>{f.id.slice(1)} · {f.nome}</option>)}
            </select>
          </Campo>
          {linha('dho_subfrente', 'Frente de DHO')}
          {linha('dho_projeto', 'Projeto de DHO com que conversa')}
          <Campo rotulo="Pilar do EVP">
            <select value={a.pilar_evp ?? ''} onChange={(e) => up({ pilar_evp: e.target.value || null })}>
              <option value="">—</option>
              {d.pilares.map((p) => <option key={p.id} value={p.id}>{p.id.slice(1)} · {p.titulo}</option>)}
            </select>
          </Campo>
        </div>
      </section>

      <section className="form-bloco">
        <p className="eyebrow">Contexto</p>
        <div className="form-grid">
          {txt('dor', 'Dor do diagnóstico que endereça')}
          {linha('publico', 'Público')}
          {linha('jornada', 'Momento da jornada')}
          <Campo rotulo="Tipo">
            <select value={a.tipo ?? ''} onChange={(e) => up({ tipo: e.target.value || null })}>
              <option value="">—</option>
              {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Campo>
          {linha('escopo', 'Escopo')}
          {linha('origem', 'Origem')}
          {linha('agrupamento', 'Agrupamento')}
          <div className="span2">{txt('notas', 'Notas e pontos de atenção')}</div>
        </div>
      </section>

      <section className="form-bloco">
        <p className="eyebrow">Referências de mercado</p>
        <Refs value={a.referencias ?? []} onChange={(v) => up({ referencias: v })} />
      </section>

      {erro && <p className="msg-erro">{erro}</p>}
      <div className="acoes-form fixo">
        <button className="btn" disabled={salvando} onClick={salvar}>{salvando ? 'Salvando…' : 'Salvar ação'}</button>
        <button className="btn btn-sec" onClick={voltar}>Cancelar</button>
      </div>
    </div>
  );
}

function Refs({ value, onChange }: { value: Referencia[]; onChange: (v: Referencia[]) => void }) {
  const set = (i: number, p: Partial<Referencia>) => onChange(value.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <div className="refs-edit">
      {value.map((r, i) => (
        <div key={i} className="ref-linha">
          <input placeholder="Empresa · iniciativa" value={r.label} onChange={(e) => set(i, { label: e.target.value })} />
          <input placeholder="https://…" value={r.url} onChange={(e) => set(i, { url: e.target.value })} />
          <input placeholder="Como funciona lá" value={r.como ?? ''} onChange={(e) => set(i, { como: e.target.value })} />
          <button className="fechar" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Tirar referência">×</button>
        </div>
      ))}
      <button className="link mais" onClick={() => onChange([...value, { label: '', url: '', como: '' }])}>+ Referência</button>
    </div>
  );
}
