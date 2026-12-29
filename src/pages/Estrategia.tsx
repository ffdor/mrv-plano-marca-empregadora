import { Link } from 'react-router-dom';
import { useDados } from '../store';
import { Editavel } from '../components/Editavel';
import { Kpis } from '../components/Kpis';
import { FASE_COR, faixa } from '../util';
import { FaseIcone } from '../components/ui';

export default function Estrategia() {
  const { dados, salvarTexto, salvarPilar, salvarFase } = useDados();
  const d = dados!;
  const txt = (k: string) => d.textos.find((t) => t.chave === k);
  const ativas = d.acoes.filter((a) => a.status === 'ativa');
  const estrategia = txt('estrategia');
  const destino = txt('destino');
  const dho = txt('dho');

  return (
    <div className="pagina">
      <section className="hero">
        <div className="hero-txt">
          <p className="eyebrow claro">Estratégia de marca empregadora · 2027 a 2029</p>
          <h1 className="hero-h1">
            {estrategia && <Editavel valor={estrategia.titulo} onSalvar={(v) => salvarTexto({ ...estrategia, titulo: v })} />}
          </h1>
          <p className="hero-lead">
            {estrategia && <Editavel multilinha valor={estrategia.texto} onSalvar={(v) => salvarTexto({ ...estrategia, texto: v })} />}
          </p>
          <div className="hero-nums">
            <div><b>{ativas.length}</b><span>ações no plano</span></div>
            <div><b>{d.macroacoes.length}</b><span>projetos</span></div>
            <div><b>{d.acoes.filter((a) => a.status === 'backlog').length}</b><span>no backlog</span></div>
            <div><b>{faixa(ativas.reduce((s, a) => s + (a.orcamento_min ?? 0), 0), ativas.reduce((s, a) => s + (a.orcamento_max ?? 0), 0))}</b><span>orçamento estimado</span></div>
          </div>
        </div>
        <svg className="hero-leque" viewBox="0 0 400 400" aria-hidden="true">
          <rect x="170" y="10" width="200" height="150" rx="28" fill="#ff7c00" transform="rotate(12 270 85)" />
          <rect x="110" y="110" width="210" height="170" rx="28" fill="#ffffff" opacity=".18" transform="rotate(-8 215 195)" />
          <rect x="60" y="190" width="170" height="140" rx="26" fill="#00d885" transform="rotate(-14 145 260)" />
          <rect x="20" y="280" width="130" height="100" rx="22" fill="#ffb400" transform="rotate(-20 85 330)" />
        </svg>
      </section>

      {destino && (
        <section className="bloco">
          <p className="eyebrow">Aonde queremos chegar</p>
          <h2 className="h2"><Editavel valor={destino.titulo} onSalvar={(v) => salvarTexto({ ...destino, titulo: v })} /></h2>
          <p className="lead"><Editavel multilinha valor={destino.texto} onSalvar={(v) => salvarTexto({ ...destino, texto: v })} /></p>
          <div className="funil">
            {['Consciência', 'Conhecimento', 'Consideração', 'Decisão'].map((n, i) => (
              <div key={n} className={`funil-passo ${i === 2 ? 'destaque' : ''}`} style={{ width: `${100 - i * 15}%` }}>
                <b>{n}</b>{i === 2 && <span>Destino 2029</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bloco">
        <p className="eyebrow">A régua</p>
        <h2 className="h2">O EVP é a régua de cada ação</h2>
        <div className="grid4">
          {d.pilares.map((p) => (
            <div key={p.id} className="card">
              <p className="tag">Pilar {p.id.slice(1)}</p>
              <p className="ttl"><Editavel valor={p.titulo} onSalvar={(v) => salvarPilar({ ...p, titulo: v })} /></p>
              <p className="ct"><Editavel multilinha valor={p.descricao} onSalvar={(v) => salvarPilar({ ...p, descricao: v })} /></p>
              <p className="mini">{ativas.filter((a) => a.pilar_evp === p.id).length} ações no plano</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bloco">
        <p className="eyebrow">Três fases, um objetivo cada</p>
        <h2 className="h2">Objetivos e resultados-chave</h2>
        <p className="nota">Os indicadores e metas ainda serão fechados com a MRV. Clique no lápis para editar ou em “+ Indicador” para incluir.</p>
        <div className="grid3">
          {d.fases.map((f) => {
            const af = ativas.filter((a) => a.fase_id === f.id);
            return (
              <div key={f.id} className="card fase-card" style={{ borderTopColor: FASE_COR[f.id] }}>
                <p className="tag" style={{ color: FASE_COR[f.id] }}><FaseIcone id={f.id} tam={16} /> Fase {f.id.slice(1)} · <Editavel valor={f.periodo} onSalvar={(v) => salvarFase({ ...f, periodo: v })} /></p>
                <p className="ttl"><Editavel valor={f.nome} onSalvar={(v) => salvarFase({ ...f, nome: v })} /></p>
                <p className="ct"><Editavel multilinha valor={f.objetivo} onSalvar={(v) => salvarFase({ ...f, objetivo: v })} /></p>
                <div className="fase-nums">
                  <span><b>{d.macroacoes.filter((m) => m.fase_id === f.id).length}</b> projetos</span>
                  <span><b>{af.length}</b> ações</span>
                  <span><b>{faixa(af.reduce((s, a) => s + (a.orcamento_min ?? 0), 0), af.reduce((s, a) => s + (a.orcamento_max ?? 0), 0))}</b></span>
                </div>
                <p className="mini-rot" style={{ marginTop: 8 }}>Resultados-chave</p>
                <Kpis faseId={f.id} compacto />
                <Link className="btn btn-sec" to={`/fase/${f.id}`}>Ver a fase {f.id.slice(1)} →</Link>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bloco">
        <p className="eyebrow">Planejamento de DHO 2027-2028</p>
        <h2 className="h2">{dho ? <Editavel valor={dho.titulo} onSalvar={(v) => salvarTexto({ ...dho, titulo: v })} /> : 'Pilares de DHO'}</h2>
        {dho && <p className="nota"><Editavel multilinha valor={dho.texto} onSalvar={(v) => salvarTexto({ ...dho, texto: v })} /></p>}
        <div className="grid4">
          {d.frentes.map((fr) => (
            <div key={fr.id} className="card soft">
              <p className="tag">Pilar de DHO {fr.id.slice(1)}</p>
              <p className="ttl">{fr.nome}</p>
              <p className="ct">{fr.descricao}</p>
              <p className="mini">{ativas.filter((a) => a.dho_frente_id === fr.id).length} ações · {d.macroacoes.filter((m) => m.dho_frente_id === fr.id).length} projetos</p>
              <Link className="link" to={`/acoes?dho=${fr.id}`}>Ver ações →</Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
