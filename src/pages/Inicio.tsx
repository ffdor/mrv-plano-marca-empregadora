import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDados } from '../store';
import { FaseTag } from '../components/ui';
import { FASE_COR, faixa, prioridade } from '../util';
import { diasAte, faseAtual, inicioDe, projetosNoTempo, rotuloData, saudacao, semDado, type ProjetoNoTempo } from '../plano';

const DIA = 86_400_000;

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
  const limiteDepois = hoje.getTime() + 240 * DIA;
  const emAndamento = projetos.filter((p) => p.inicio.getTime() <= limiteAgora && p.inicio.getTime() >= hoje.getTime() - 365 * DIA)
    .sort((x, y) => x.inicio.getTime() - y.inicio.getTime() || (x.m.codigo ?? '').localeCompare(y.m.codigo ?? ''));
  const aSeguir = projetos.filter((p) => p.inicio.getTime() > limiteAgora && p.inicio.getTime() <= limiteDepois)
    .sort((x, y) => x.inicio.getTime() - y.inicio.getTime());

  const inicioPlano = new Date(2027, 0, 1);
  const faltam = diasAte(inicioPlano, hoje);
  const comecamLogo = ativas.filter((a) => inicioDe(a, hoje).getTime() <= limiteAgora).length;

  // Pontos de atenção: o que precisa de decisão ou de dono antes de andar.
  const proximas = ativas.filter((a) => inicioDe(a, hoje).getTime() <= hoje.getTime() + 120 * DIA);
  const semDono = proximas.filter((a) => !a.responsavel);
  const apostasPerto = proximas.filter((a) => (a.impacto ?? 0) >= 4 && (a.esforco ?? 0) >= 4);
  const outraArea = proximas.filter((a) => a.escopo === 'Outra área');
  const kpisFase = d.kpis.filter((k) => k.fase_id === fase.id).sort((a, b) => a.ordem - b.ordem);
  const kpisSemBase = kpisFase.filter((k) => semDado(k.hoje) || semDado(k.meta));
  const backlogSemMotivo = backlog.filter((a) => !a.motivo_backlog);

  const atencao = [
    apostasPerto.length > 0 && { tom: 'laranja', titulo: `${apostasPerto.length} apostas grandes começam nos próximos 4 meses`, texto: 'Impacto e esforço altos. Vale fechar dono, verba e calendário antes de começar.', itens: apostasPerto.slice(0, 4).map((a) => ({ id: a.id, txt: `${a.codigo} · ${a.nome}` })) },
    kpisSemBase.length > 0 && { tom: 'amarelo', titulo: `${kpisSemBase.length} indicadores da fase ${fase.id.slice(1)} sem linha de base ou meta`, texto: 'Sem o número de hoje e a meta, fica difícil mostrar que a fase andou.', itens: [], link: `/fase/${fase.id}` },
    outraArea.length > 0 && { tom: 'neutro', titulo: `${outraArea.length} ações próximas dependem de outra área`, texto: 'A marca empregadora comunica, mas a decisão é de outra área. Combine com quem decide.', itens: outraArea.slice(0, 3).map((a) => ({ id: a.id, txt: `${a.codigo} · ${a.nome} · ${a.responsavel ?? 'sem dono'}` })) },
    semDono.length > 0 && { tom: 'laranja', titulo: `${semDono.length} ações próximas sem responsável`, texto: 'Defina quem toca cada uma.', itens: semDono.slice(0, 4).map((a) => ({ id: a.id, txt: `${a.codigo} · ${a.nome}` })) },
    backlogSemMotivo.length > 0 && { tom: 'neutro', titulo: `${backlogSemMotivo.length} ações no backlog sem motivo registrado`, texto: 'Registrar o motivo ajuda na revisão do plano.', itens: [], link: '/priorizar' },
  ].filter(Boolean) as { tom: string; titulo: string; texto: string; itens: { id: string; txt: string }[]; link?: string }[];

  const dataLonga = hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const resumo = faltam > 0
    ? `Faltam ${faltam} ${faltam === 1 ? 'dia' : 'dias'} para a fase 1 começar. ${comecamLogo} ações entram em campo nas próximas semanas.`
    : `Estamos na fase ${fase.id.slice(1)}: ${fase.nome}. ${comecamLogo} ações estão em andamento ou começam nas próximas semanas.`;

  return (
    <div className="pagina">
      <section className="ola">
        <div className="ola-txt">
          <p className="eyebrow claro">{dataLonga}</p>
          <h1 className="ola-h1">{saudacao(hoje)}, {nome}.</h1>
          <p className="ola-lead">{resumo}</p>
        </div>
        <div className="ola-nums">
          <Num valor={ativas.length} rotulo="ações no plano" to="/acoes" />
          <Num valor={d.macroacoes.length} rotulo="projetos" to="/fase/F1" />
          <Num valor={backlog.length} rotulo="no backlog" to="/priorizar" />
          <Num valor={faixa(ativas.reduce((s, a) => s + (a.orcamento_min ?? 0), 0), ativas.reduce((s, a) => s + (a.orcamento_max ?? 0), 0))} rotulo="orçamento estimado" pequeno />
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
              <div key={x.titulo} className={`atencao atencao-${x.tom}`}>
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

      <section className="card painel">
        <div className="painel-topo">
          <div>
            <p className="eyebrow">A seguir</p>
            <h2 className="painel-h">O que vem depois, nos próximos meses</h2>
          </div>
          <Link className="link" to="/fase/F2">Ver a fase 2 →</Link>
        </div>
        {aSeguir.length === 0 && <p className="mini">Nenhum projeto começa nesse intervalo.</p>}
        <div className="linha-tempo">
          {agrupar(aSeguir).map(([rot, ps]) => (
            <div key={rot} className="lt-col">
              <p className="lt-rot">{rot}</p>
              {ps.map((p) => (
                <Link key={p.m.id} to={`/fase/${p.m.fase_id}#proj-${p.m.codigo}`} className="lt-item" style={{ borderLeftColor: FASE_COR[p.m.fase_id ?? 'F1'] }}>
                  <span className="codigo">{p.m.codigo}</span> <b>{p.m.nome}</b>
                  <span className="mini">{p.acoes.length} ações · {p.m.responsavel ?? 'Responsável a definir'}</span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="card painel">
        <div className="painel-topo">
          <div>
            <p className="eyebrow">Indicadores da fase {fase.id.slice(1)}</p>
            <h2 className="painel-h">Os números que mostram se a fase andou</h2>
          </div>
          <Link className="link" to={`/fase/${fase.id}`}>Editar na fase {fase.id.slice(1)} →</Link>
        </div>
        <div className="kpi-cards">
          {kpisFase.map((k) => (
            <div key={k.id} className="kpi-card" style={{ borderTopColor: FASE_COR[fase.id] }}>
              <p className="kpi-card-ind">{k.indicador}{k.ligado_dho && <span className="dhob">DHO</span>}</p>
              <div className="kpi-card-vals">
                <div><span className="mini-rot">Hoje</span><b className={semDado(k.hoje) ? 'falta' : ''}>{k.hoje || 'a medir'}</b></div>
                <div><span className="mini-rot">Meta</span><b className={semDado(k.meta) ? 'falta' : ''}>{k.meta || 'a definir'}</b></div>
              </div>
              {k.fonte && <p className="mini">{k.fonte}</p>}
            </div>
          ))}
          {kpisFase.length === 0 && <p className="mini">A fase ainda não tem indicadores.</p>}
        </div>
      </section>

      <section className="fases-rapidas">
        {d.fases.map((f) => {
          const af = ativas.filter((a) => a.fase_id === f.id);
          return (
            <Link key={f.id} to={`/fase/${f.id}`} className={`fase-rapida ${f.id === fase.id ? 'atual' : ''}`} style={{ borderTopColor: FASE_COR[f.id] }}>
              <FaseTag id={f.id} />
              <b>{f.nome}</b>
              <span className="mini">{f.periodo} · {d.macroacoes.filter((m) => m.fase_id === f.id).length} projetos · {af.length} ações</span>
              <span className="mini">{af.filter((a) => prioridade(a) === 'Ganho rápido').length} ganhos rápidos · {af.filter((a) => prioridade(a) === 'Aposta').length} apostas</span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}

function Num({ valor, rotulo, to, pequeno }: { valor: string | number; rotulo: string; to?: string; pequeno?: boolean }) {
  const dentro = <><b className={pequeno ? 'peq' : ''}>{valor}</b><span>{rotulo}</span></>;
  return to ? <Link to={to} className="ola-num">{dentro}</Link> : <div className="ola-num">{dentro}</div>;
}

function ProjetoLinha({ p, hoje, limite }: { p: ProjetoNoTempo; hoje: Date; limite: number }) {
  const ja = p.acoes.filter((x) => x.inicio.getTime() <= limite);
  const dias = diasAte(p.inicio, hoje);
  return (
    <div className="proj-linha" style={{ borderLeftColor: FASE_COR[p.m.fase_id ?? 'F1'] }}>
      <Link to={`/fase/${p.m.fase_id}#proj-${p.m.codigo}`} className="proj-nome"><span className="codigo">{p.m.codigo}</span> {p.m.nome}</Link>
      <span className="mini">{dias > 0 ? `começa em ${dias} ${dias === 1 ? 'dia' : 'dias'}` : 'em andamento'} · {ja.length} de {p.acoes.length} ações · {p.m.responsavel ?? 'Responsável a definir'}</span>
      <div className="proj-acoes">
        {ja.slice(0, 3).map(({ a }) => <Link key={a.id} to={`/acao/${a.id}`} className="proj-acao" title={a.nome}><span className="codigo">{a.codigo}</span> {a.nome}</Link>)}
        {ja.length > 3 && <span className="mini">+{ja.length - 3}</span>}
      </div>
    </div>
  );
}

function agrupar(ps: ProjetoNoTempo[]): [string, ProjetoNoTempo[]][] {
  const m = new Map<string, ProjetoNoTempo[]>();
  ps.forEach((p) => { const k = rotuloData(p.inicio); m.set(k, [...(m.get(k) ?? []), p]); });
  return [...m.entries()];
}
