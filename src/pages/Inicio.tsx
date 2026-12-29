import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDados } from '../store';
import { FaseIcone } from '../components/ui';
import { FASE_COR, FASE_SOFT } from '../util';
import { diasAte, faseAtual, fimDe, inicioDe, projetosNoTempo, saudacao, semDado, type ProjetoNoTempo } from '../plano';
import type { Kpi } from '../types';

const DIA = 86_400_000;
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES_TL = 6;

export default function Inicio({ nome }: { nome: string }) {
  const { dados } = useDados();
  const d = dados!;
  const hoje = useMemo(() => new Date(), []);
  const [todos, setTodos] = useState(false);

  const ativas = d.acoes.filter((a) => a.status === 'ativa');
  const backlog = d.acoes.filter((a) => a.status === 'backlog');
  const fase = faseAtual(d.fases, hoje);
  const projetos = useMemo(() => projetosNoTempo(d, hoje), [d, hoje]);

  const limiteAgora = hoje.getTime() + 45 * DIA;
  const agora = (ini: Date, fim: Date) => ini.getTime() <= limiteAgora && fim.getTime() >= hoje.getTime();
  const emAndamento = projetos.filter((p) => p.acoes.some((x) => agora(x.inicio, x.fim)))
    .sort((x, y) => x.inicio.getTime() - y.inicio.getTime() || (x.m.codigo ?? '').localeCompare(y.m.codigo ?? ''));
  const andando = ativas.filter((a) => agora(inicioDe(a, hoje), fimDe(a, hoje))).length;

  // Pontos de atenção: o que precisa de decisão ou de dono antes de andar.
  const proximas = ativas.filter((a) => inicioDe(a, hoje).getTime() <= hoje.getTime() + 120 * DIA);
  const semDono = proximas.filter((a) => !a.responsavel);
  const apostasPerto = proximas.filter((a) => (a.impacto ?? 0) >= 4 && (a.esforco ?? 0) >= 4);
  const outraArea = proximas.filter((a) => a.escopo === 'Outra área');
  const kpisFase = d.kpis.filter((k) => k.fase_id === fase.id).sort((a, b) => a.ordem - b.ordem);
  const kpisSemBase = kpisFase.filter((k) => semDado(k.hoje) || semDado(k.meta));
  const backlogSemMotivo = backlog.filter((a) => !a.motivo_backlog);

  const atencao = [
    apostasPerto.length > 0 && { titulo: `${apostasPerto.length} apostas grandes começam nos próximos 4 meses`, texto: 'Impacto e esforço altos. Vale fechar dono, verba e calendário antes de começar.', itens: apostasPerto.slice(0, 4).map((a) => ({ id: a.id, txt: `${a.codigo} · ${a.nome}` })) },
    kpisSemBase.length > 0 && { titulo: `${kpisSemBase.length} indicadores da fase ${fase.id.slice(1)} sem linha de base ou meta`, texto: 'Sem o número de hoje e a meta, fica difícil mostrar que a fase andou.', itens: [], link: `/fase/${fase.id}` },
    outraArea.length > 0 && { titulo: `${outraArea.length} ações próximas dependem de outra área`, texto: 'A marca empregadora comunica, mas a decisão é de outra área. Combine com quem decide.', itens: outraArea.slice(0, 3).map((a) => ({ id: a.id, txt: `${a.codigo} · ${a.nome} · ${a.responsavel ?? 'sem dono'}` })) },
    semDono.length > 0 && { titulo: `${semDono.length} ações próximas sem responsável`, texto: 'Defina quem toca cada uma.', itens: semDono.slice(0, 4).map((a) => ({ id: a.id, txt: `${a.codigo} · ${a.nome}` })) },
    backlogSemMotivo.length > 0 && { titulo: `${backlogSemMotivo.length} ações no backlog sem motivo registrado`, texto: 'Registrar o motivo ajuda na revisão do plano.', itens: [], link: '/priorizar' },
  ].filter(Boolean) as { titulo: string; texto: string; itens: { id: string; txt: string }[]; link?: string }[];

  const dataLonga = hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const resumo = `${andando} ações em andamento ou começando nas próximas semanas, em ${emAndamento.length} projetos.`;

  return (
    <div className="pagina">
      <section className="ola">
        <div className="ola-txt">
          <p className="eyebrow claro">{dataLonga}</p>
          <h1 className="ola-h1">{saudacao(hoje)}, {nome}.</h1>
          <p className="ola-lead">{resumo}</p>
        </div>
      </section>

      <section className="card painel">
        <div className="painel-topo">
          <div>
            <p className="eyebrow"><FaseIcone id={fase.id} tam={14} /> Indicadores da fase {fase.id.slice(1)}</p>
            <h2 className="painel-h">Os números que mostram se a fase andou</h2>
          </div>
          <Link className="link" to={`/fase/${fase.id}`}>Atualizar na fase {fase.id.slice(1)} →</Link>
        </div>
        <div className="medidores">
          {kpisFase.map((k) => <Medidor key={k.id} k={k} cor={FASE_COR[fase.id]} />)}
          {kpisFase.length === 0 && <p className="mini">A fase ainda não tem indicadores.</p>}
        </div>
      </section>

      <div className="inicio-grid">
        <section className="card painel">
          <div className="painel-topo">
            <div>
              <p className="eyebrow">Em andamento</p>
              <h2 className="painel-h">O que está rodando agora</h2>
            </div>
            <span className="mini">Começa até {new Date(limiteAgora).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}</span>
          </div>
          {emAndamento.length === 0 && <p className="mini">Nenhum projeto começa nas próximas semanas.</p>}
          <div className="proj-lista">
            {(todos ? emAndamento : emAndamento.slice(0, 6)).map((p) => <ProjetoLinha key={p.m.id} p={p} hoje={hoje} limite={limiteAgora} />)}
          </div>
          {emAndamento.length > 6 && (
            <button className="link mais" onClick={() => setTodos((v) => !v)}>{todos ? 'Mostrar menos' : `Ver todos os ${emAndamento.length} projetos`}</button>
          )}
        </section>

        <section className="card painel">
          <div className="painel-topo">
            <div>
              <p className="eyebrow">Fique de olho</p>
              <h2 className="painel-h">Pontos de atenção</h2>
            </div>
          </div>
          {atencao.length === 0 && <p className="mini">Nada pedindo atenção agora.</p>}
          <div className="atencao-lista">
            {atencao.map((x) => (
              <div key={x.titulo} className="atencao">
                <p className="atencao-t">{x.titulo}</p>
                <p className="mini">{x.texto}</p>
                {x.itens.length > 0 && (
                  <ul>{x.itens.map((i) => <li key={i.id}><Link to={`/acao/${i.id}`}>{i.txt}</Link></li>)}</ul>
                )}
                {x.link && <Link className="link" to={x.link}>Ver →</Link>}
              </div>
            ))}
          </div>
        </section>
      </div>

      <LinhaCurta projetos={projetos} hoje={hoje} />
    </div>
  );
}

/** Lê o primeiro número de um texto como "6,92", "+70 ou mais" ou "85% ou mais". */
function numero(t: string | null | undefined): number | null {
  const m = (t ?? '').match(/[+-]?\d+(?:[.,]\d+)?/);
  return m ? Number(m[0].replace(',', '.')) : null;
}

function direcao(t: string | null | undefined) {
  const s = (t ?? '').toLowerCase();
  if (/subir|subindo|aumentar|liderar/.test(s)) return 'sobe';
  if (/cair|reduzir|diminuir/.test(s)) return 'cai';
  return null;
}

/** Velocímetro do indicador: o ponteiro mostra quanto do caminho até a meta já foi feito. */
function Medidor({ k, cor }: { k: Kpi; cor: string }) {
  const h = semDado(k.hoje) ? null : numero(k.hoje);
  const m = semDado(k.meta) ? null : numero(k.meta);
  const p = h != null && m != null && m !== 0 ? Math.max(0, Math.min(1, h / m)) : null;
  const dir = direcao(k.meta);
  const R = 62, CX = 80, CY = 76;
  const ponto = (f: number, r = R) => {
    const ang = Math.PI * (1 - f);
    return [CX + r * Math.cos(ang), CY - r * Math.sin(ang)];
  };
  const arco = (f: number) => {
    const [x, y] = ponto(f);
    return `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
  };
  const [nx, ny] = ponto(p ?? 0, R - 14);
  const valor = h != null ? k.hoje : semDado(k.hoje) ? 'a medir' : k.hoje;
  const meta = k.meta && !semDado(k.meta) ? k.meta : null;

  return (
    <div className={`medidor ${p == null ? 'sem-leitura' : ''}`}>
      <svg viewBox="0 0 160 92" className="medidor-svg" aria-hidden="true">
        <path d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`} className="medidor-trilho" />
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const [x1, y1] = ponto(f, R + 7), [x2, y2] = ponto(f, R + 12);
          return <line key={f} x1={x1} y1={y1} x2={x2} y2={y2} className="medidor-marca" />;
        })}
        {p != null && p > 0 && <path d={arco(p)} className="medidor-arco" style={{ stroke: cor }} />}
        {p != null && <line x1={CX} y1={CY} x2={nx} y2={ny} className="medidor-ponteiro" />}
        <circle cx={CX} cy={CY} r="5" className="medidor-eixo" style={{ fill: p != null ? 'var(--verde-escuro, #013d21)' : '#c9c2b4' }} />
      </svg>
      <div className="medidor-num">
        <b className={h == null ? 'falta' : ''}>{valor}</b>
        <span className="mini">
          {p != null ? `${Math.round(p * 100)}% da meta` : meta ? `meta: ${meta}` : dir === 'sobe' ? 'meta: subir' : dir === 'cai' ? 'meta: cair' : 'meta a definir'}
        </span>
      </div>
      <p className="medidor-ind">{k.indicador}</p>
      {p != null && meta && <p className="mini">Meta: {meta}</p>}
      {p == null && <p className="mini medidor-falta">{dir === 'cai' ? '↓ ' : dir === 'sobe' ? '↑ ' : ''}{h == null ? 'Falta a linha de base' : 'Falta um número na meta'}</p>}
    </div>
  );
}

function ProjetoLinha({ p, hoje, limite }: { p: ProjetoNoTempo; hoje: Date; limite: number }) {
  const ja = p.acoes.filter((x) => x.inicio.getTime() <= limite && x.fim.getTime() >= hoje.getTime());
  const dias = diasAte(p.inicio, hoje);
  const f = p.m.fase_id ?? 'F1';
  return (
    <div className="proj-linha" style={{ borderLeftColor: FASE_COR[f] }}>
      <Link to={`/fase/${f}#proj-${p.m.codigo}`} className="proj-nome"><FaseIcone id={f} tam={15} cor={FASE_COR[f]} /> <span className="codigo">{p.m.codigo}</span> {p.m.nome}</Link>
      <span className="mini">{dias > 0 ? `começa em ${dias} ${dias === 1 ? 'dia' : 'dias'}` : 'em andamento'} · {ja.length} de {p.acoes.length} ações · {p.m.responsavel ?? 'Responsável a definir'}</span>
      <div className="proj-acoes">
        {ja.slice(0, 3).map(({ a }) => <Link key={a.id} to={`/acao/${a.id}`} className="proj-acao" title={a.nome}><span className="codigo">{a.codigo}</span> {a.nome}</Link>)}
        {ja.length > 3 && <span className="mini">+{ja.length - 3}</span>}
      </div>
    </div>
  );
}

/** Linha do tempo dos próximos seis meses, um projeto por linha. */
function LinhaCurta({ projetos, hoje }: { projetos: ProjetoNoTempo[]; hoje: Date }) {
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const meses = Array.from({ length: MESES_TL }, (_, i) => new Date(base.getFullYear(), base.getMonth() + i, 1));
  const fimJanela = new Date(base.getFullYear(), base.getMonth() + MESES_TL, 0, 23, 59);
  const idx = (dt: Date) => (dt.getFullYear() - base.getFullYear()) * 12 + dt.getMonth() - base.getMonth();

  const linhas = projetos
    .map((p) => {
      const dentro = p.acoes.filter((x) => x.inicio <= fimJanela && x.fim >= base);
      if (!dentro.length) return null;
      const ini = Math.max(0, Math.min(...dentro.map((x) => idx(x.inicio))));
      const fim = Math.min(MESES_TL - 1, Math.max(...dentro.map((x) => idx(x.fim))));
      return { p, ini, fim, n: dentro.length };
    })
    .filter((x): x is { p: ProjetoNoTempo; ini: number; fim: number; n: number } => !!x)
    .sort((a, b) => a.ini - b.ini || (a.p.m.fase_id ?? '').localeCompare(b.p.m.fase_id ?? '') || (a.p.m.codigo ?? '').localeCompare(b.p.m.codigo ?? ''));

  const mesHoje = 0;
  const posHoje = (hoje.getDate() - 1) / new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();

  return (
    <section className="card painel">
      <div className="painel-topo">
        <div>
          <p className="eyebrow">Próximos 6 meses</p>
          <h2 className="painel-h">Linha do tempo</h2>
        </div>
        <Link className="link" to="/linha-do-tempo">Ver a linha do tempo completa →</Link>
      </div>
      {linhas.length === 0 && <p className="mini">Nenhum projeto nesse período.</p>}
      {linhas.length > 0 && (
        <div className="ltc" style={{ ['--meses' as string]: MESES_TL }}>
          <div className="ltc-cab">
            <span />
            {meses.map((m) => <span key={m.toISOString()} className="ltc-mes">{MES[m.getMonth()]}{m.getMonth() === 0 || m === meses[0] ? `/${String(m.getFullYear()).slice(2)}` : ''}</span>)}
          </div>
          <div className="ltc-corpo">
            <div className="ltc-grade" aria-hidden="true">
              <span />
              {meses.map((m) => <span key={m.toISOString()} />)}
            </div>
            <i className="ltc-hoje" style={{ ['--pos' as string]: mesHoje + posHoje }} title="Hoje" />
            {linhas.map(({ p, ini, fim, n }) => {
              const f = p.m.fase_id ?? 'F1';
              return (
                <Link key={p.m.id} to={`/fase/${f}#proj-${p.m.codigo}`} className="ltc-linha">
                  <span className="ltc-rot"><FaseIcone id={f} tam={14} cor={FASE_COR[f]} /><span className="codigo">{p.m.codigo}</span> <span className="ltc-nome">{p.m.nome}</span></span>
                  <span className="ltc-barra" style={{ gridColumn: `${ini + 2} / ${fim + 3}`, background: FASE_SOFT[f], borderColor: FASE_COR[f] }}>
                    <b style={{ color: FASE_COR[f] === '#016d3b' ? '#016d3b' : '#013d21' }}>{n} {n === 1 ? 'ação' : 'ações'}</b>
                  </span>
                </Link>
              );
            })}
          </div>
          <div className="ltc-leg">
            {['F1', 'F2', 'F3'].map((f) => <span key={f}><FaseIcone id={f} tam={14} cor={FASE_COR[f]} /> Fase {f.slice(1)}</span>)}
          </div>
        </div>
      )}
    </section>
  );
}
