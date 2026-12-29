import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useDados } from '../store';
import { Kpis } from '../components/Kpis';
import { MacroForm } from '../components/MacroForm';
import { Chip, Escala, FaseIcone, FaseTag, PlanoToggle, StatusChip, TipoChip } from '../components/ui';
import type { Acao } from '../types';
import type { Macro } from '../types';
import { FASE_COR, faixa, nivel, porCodigo } from '../util';

export default function FasePage() {
  const { id = 'F1' } = useParams();
  const nav = useNavigate();
  const { dados } = useDados();
  const d = dados!;
  const fase = d.fases.find((f) => f.id === id);
  const [verBacklog, setVerBacklog] = useState(false);
  const [editMacro, setEditMacro] = useState<Macro | 'nova' | null>(null);
  // Ações que mudaram de status aqui continuam visíveis até sair da página.
  const [mexidas, setMexidas] = useState<Set<string>>(new Set());
  const mexeu = (aid: string) => setMexidas((s) => new Set(s).add(aid));
  const loc = useLocation();
  const [destaque, setDestaque] = useState<string | null>(null);
  useEffect(() => { setMexidas(new Set()); }, [id]);
  useEffect(() => {
    if (!loc.hash) return;
    const alvo = decodeURIComponent(loc.hash.slice(1));
    const t = setTimeout(() => {
      document.getElementById(alvo)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setDestaque(alvo);
      setTimeout(() => setDestaque(null), 2200);
    }, 60);
    return () => clearTimeout(t);
  }, [loc.hash, id]);
  if (!fase) return <p>Fase não encontrada.</p>;

  const macros = d.macroacoes.filter((m) => m.fase_id === id).sort(porCodigo);
  const ativas = d.acoes.filter((a) => a.fase_id === id && a.status === 'ativa');
  const backlogSoltas = d.acoes.filter((a) => a.fase_id === id && a.status === 'backlog' && !a.macroacao_id);
  const semMacro = d.acoes.filter((a) => a.fase_id === id && (a.status === 'ativa' || mexidas.has(a.id)) && a.status !== 'juntada' && (!a.macroacao_id || !d.macroacoes.some((m) => m.id === a.macroacao_id)));

  return (
    <div className="pagina">
      <section className="fase-hero" style={{ background: FASE_COR[id] }}>
        <FaseIcone id={id} tam={56} className="fase-hero-ico" />
        <p className="eyebrow claro">Fase {id.slice(1)} · {fase.periodo}</p>
        <h1 className="hero-h1">{fase.nome}</h1>
        <p className="hero-lead">{fase.objetivo}</p>
        <div className="hero-nums">
          <div><b>{macros.length}</b><span>projetos</span></div>
          <div><b>{ativas.length}</b><span>ações no plano</span></div>
          <div><b>{faixa(ativas.reduce((s, a) => s + (a.orcamento_min ?? 0), 0), ativas.reduce((s, a) => s + (a.orcamento_max ?? 0), 0))}</b><span>orçamento estimado</span></div>
        </div>
      </section>

      <section className="bloco">
        <div className="duas-col">
          <div>
            <p className="eyebrow">Resultados-chave da fase</p>
            <Kpis faseId={id} />
          </div>
          <div className="card soft">
            <p className="mini-rot">Pilares do EVP nesta fase</p>
            {d.pilares.map((p) => {
              const n = ativas.filter((a) => a.pilar_evp === p.id).length;
              return (
                <div key={p.id} className="barra-linha">
                  <span>{p.id.slice(1)} · {p.titulo}</span>
                  <span className="barra"><i style={{ width: `${(n / Math.max(1, ativas.length)) * 100}%`, background: FASE_COR[id] }} /></span>
                  <b>{n}</b>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bloco">
        <div className="barra-filtros">
          <div>
            <p className="eyebrow">O que entra</p>
            <h2 className="h2">Projetos e ações da fase {id.slice(1)}</h2>
          </div>
          <div className="filtros-dir">
            <label className="toggle"><input type="checkbox" checked={verBacklog} onChange={(e) => setVerBacklog(e.target.checked)} /> Mostrar backlog</label>
            <button className="btn btn-sec" onClick={() => setEditMacro('nova')}>+ Projeto</button>
          </div>
        </div>

        <div className="macros">
          {macros.map((m) => {
            const acoes = d.acoes.filter((a) => a.macroacao_id === m.id && (verBacklog ? a.status !== 'juntada' : a.status === 'ativa' || mexidas.has(a.id))).sort(porCodigo);
            const at = acoes.filter((a) => a.status === 'ativa');
            const fr = d.frentes.find((f) => f.id === m.dho_frente_id);
            return (
              <article key={m.id} id={`proj-${m.codigo}`} className={`macro ${destaque === `proj-${m.codigo}` ? 'macro-destaque' : ''}`} style={{ borderLeftColor: FASE_COR[id] }}>
                <header className="macro-topo">
                  <div>
                    <p className="tag macro-tag">{m.codigo} · {fr ? `Pilar de DHO ${fr.id.slice(1)} · ${m.dho_subfrente ?? fr.nome}` : 'Sem pilar de DHO'}</p>
                    <h3 className="macro-nome">{m.nome}</h3>
                    {m.oque && <p className="ct">{m.oque}</p>}
                  </div>
                  <div className="macro-lado">
                    <Escala valor={m.impacto} rotulo="Impacto" />
                    <Escala valor={m.esforco} rotulo="Esforço" />
                    <p className="mini"><b>{at.length}</b> ações · {faixa(at.reduce((s, a) => s + (a.orcamento_min ?? 0), 0), at.reduce((s, a) => s + (a.orcamento_max ?? 0), 0))}</p>
                    <button className="btn btn-peq btn-sec" onClick={() => setEditMacro(m)}>Editar</button>
                  </div>
                </header>
                <div className="macro-pessoas">
                  <span><span className="mini-rot">Responsável</span> <b>{m.responsavel || 'A definir'}</b></span>
                  {m.areas_envolvidas.length > 0 && <span className="chips">{m.areas_envolvidas.map((a) => <Chip key={a}>{a}</Chip>)}</span>}
                </div>
                <TabelaAcoes acoes={acoes} onMudou={mexeu} />
                <button className="link mais" onClick={() => nav(`/acao/nova?macro=${m.id}&fase=${id}`)}>+ Ação neste projeto</button>
              </article>
            );
          })}
        </div>

        {(semMacro.length > 0 || (verBacklog && backlogSoltas.length > 0)) && (
          <article className="macro macro-solta">
            <header className="macro-topo"><div><p className="tag">Sem projeto</p><h3 className="macro-nome">Ações soltas da fase</h3></div></header>
            <TabelaAcoes acoes={[...new Map([...semMacro, ...(verBacklog ? backlogSoltas : [])].map((a) => [a.id, a])).values()].sort(porCodigo)} onMudou={mexeu} />
          </article>
        )}
        <p className="nota">Use o botão ao lado de cada ação para deixá-la no plano ou mandá-la para o backlog. As ações no backlog ficam guardadas e só aparecem aqui com “Mostrar backlog”. <FaseTag id={id} /></p>
      </section>

      {editMacro && <MacroForm macro={editMacro === 'nova' ? undefined : editMacro} faseId={id} onClose={() => setEditMacro(null)} />}
    </div>
  );
}

function Pontos({ valor, rotulo }: { valor: number | null; rotulo: string }) {
  return (
    <span className="pontos" title={`${rotulo}: ${nivel(valor)}`} aria-label={`${rotulo}: ${nivel(valor)}`}>
      {[1, 2, 3, 4, 5].map((n) => <i key={n} className={valor && n <= valor ? 'on' : ''} />)}
    </span>
  );
}

/** Ações de um projeto em tabela: tipo, responsável, impacto, esforço e orçamento. */
function TabelaAcoes({ acoes, onMudou }: { acoes: Acao[]; onMudou: (id: string) => void }) {
  return (
    <div className="tab-acoes" role="table">
      <div className="tab-cab" role="row">
        <span className="tab-toggle" aria-hidden="true" />
        <div className="tab-linha">
          <span>Código</span><span>Ação</span><span>Tipo</span><span>Responsável</span><span>Impacto</span><span>Esforço</span><span className="dir">Orçamento</span>
        </div>
      </div>
      {acoes.map((a) => (
        <div key={a.id} role="row" className={`tab-row ${a.status !== 'ativa' ? 'apagada' : ''}`}>
          <span className="tab-toggle"><PlanoToggle a={a} onMudou={onMudou} /></span>
          <Link to={`/acao/${a.id}`} className="tab-linha">
            <span><span className="codigo">{a.codigo}</span></span>
            <span className="tab-nome">{a.nome}{a.status !== 'ativa' && <> <StatusChip status={a.status} /></>}</span>
            <span><TipoChip tipo={a.tipo} /></span>
            <span className="tab-resp">{a.responsavel || 'A definir'}</span>
            <span><Pontos valor={a.impacto} rotulo="Impacto" /></span>
            <span><Pontos valor={a.esforco} rotulo="Esforço" /></span>
            <span className="din">{faixa(a.orcamento_min, a.orcamento_max)}</span>
          </Link>
        </div>
      ))}
      {acoes.length === 0 && <p className="vazio-li">Nenhuma ação neste projeto.</p>}
    </div>
  );
}
