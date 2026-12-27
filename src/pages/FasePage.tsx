import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDados } from '../store';
import { Kpis } from '../components/Kpis';
import { MacroForm } from '../components/MacroForm';
import { Chip, Escala, FaseTag, PrioChip, StatusChip } from '../components/ui';
import type { Macro } from '../types';
import { FASE_COR, faixa, porCodigo } from '../util';

export default function FasePage() {
  const { id = 'F1' } = useParams();
  const nav = useNavigate();
  const { dados } = useDados();
  const d = dados!;
  const fase = d.fases.find((f) => f.id === id);
  const [verBacklog, setVerBacklog] = useState(false);
  const [editMacro, setEditMacro] = useState<Macro | 'nova' | null>(null);
  if (!fase) return <p>Fase não encontrada.</p>;

  const macros = d.macroacoes.filter((m) => m.fase_id === id).sort(porCodigo);
  const ativas = d.acoes.filter((a) => a.fase_id === id && a.status === 'ativa');
  const backlogSoltas = d.acoes.filter((a) => a.fase_id === id && a.status === 'backlog' && !a.macroacao_id);
  const semMacro = ativas.filter((a) => !a.macroacao_id || !d.macroacoes.some((m) => m.id === a.macroacao_id));

  return (
    <div className="pagina">
      <section className="fase-hero" style={{ background: FASE_COR[id] }}>
        <p className="eyebrow claro">Fase {id.slice(1)} · {fase.periodo}</p>
        <h1 className="hero-h1">{fase.nome}</h1>
        <p className="hero-lead">{fase.objetivo}</p>
        <div className="hero-nums">
          <div><b>{macros.length}</b><span>macroações</span></div>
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
            <h2 className="h2">Macroações e ações da fase {id.slice(1)}</h2>
          </div>
          <div className="filtros-dir">
            <label className="toggle"><input type="checkbox" checked={verBacklog} onChange={(e) => setVerBacklog(e.target.checked)} /> Mostrar backlog</label>
            <button className="btn btn-sec" onClick={() => setEditMacro('nova')}>+ Macroação</button>
          </div>
        </div>

        <div className="macros">
          {macros.map((m) => {
            const acoes = d.acoes.filter((a) => a.macroacao_id === m.id && (verBacklog ? a.status !== 'juntada' : a.status === 'ativa')).sort(porCodigo);
            const at = acoes.filter((a) => a.status === 'ativa');
            const fr = d.frentes.find((f) => f.id === m.dho_frente_id);
            return (
              <article key={m.id} className="macro" style={{ borderLeftColor: FASE_COR[id] }}>
                <header className="macro-topo">
                  <div>
                    <p className="tag">{m.codigo} · {fr ? `Pilar de DHO ${fr.id.slice(1)} · ${m.dho_subfrente ?? fr.nome}` : 'Sem pilar de DHO'}</p>
                    <h3 className="macro-nome">{m.nome}</h3>
                    <p className="ct">{m.oque}</p>
                    {m.move && <p className="mini"><b>Move:</b> {m.move}</p>}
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
                <ul className="acoes-lista">
                  {acoes.map((a) => (
                    <li key={a.id} className={a.status !== 'ativa' ? 'apagada' : ''}>
                      <Link to={`/acao/${a.id}`}>
                        <span className="codigo">{a.codigo}</span>
                        <span className="nome">{a.nome}</span>
                        <span className="resp">{a.responsavel}</span>
                        {a.status !== 'ativa' ? <StatusChip status={a.status} /> : <PrioChip a={a} />}
                        <span className="din">{faixa(a.orcamento_min, a.orcamento_max)}</span>
                      </Link>
                    </li>
                  ))}
                  {acoes.length === 0 && <li className="vazio-li">Nenhuma ação nesta macroação.</li>}
                </ul>
                <button className="link mais" onClick={() => nav(`/acao/nova?macro=${m.id}&fase=${id}`)}>+ Ação nesta macroação</button>
              </article>
            );
          })}
        </div>

        {(semMacro.length > 0 || (verBacklog && backlogSoltas.length > 0)) && (
          <article className="macro macro-solta">
            <header className="macro-topo"><div><p className="tag">Sem macroação</p><h3 className="macro-nome">Ações soltas da fase</h3></div></header>
            <ul className="acoes-lista">
              {[...semMacro, ...(verBacklog ? backlogSoltas : [])].sort(porCodigo).map((a) => (
                <li key={a.id} className={a.status !== 'ativa' ? 'apagada' : ''}>
                  <Link to={`/acao/${a.id}`}>
                    <span className="codigo">{a.codigo}</span><span className="nome">{a.nome}</span><span className="resp">{a.responsavel}</span>
                    {a.status !== 'ativa' ? <StatusChip status={a.status} /> : <PrioChip a={a} />}
                    <span className="din">{faixa(a.orcamento_min, a.orcamento_max)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </article>
        )}
        <p className="nota">As ações no backlog ficam guardadas no banco e não aparecem aqui, a não ser com “Mostrar backlog”. <FaseTag id={id} /></p>
      </section>

      {editMacro && <MacroForm macro={editMacro === 'nova' ? undefined : editMacro} faseId={id} onClose={() => setEditMacro(null)} />}
    </div>
  );
}
