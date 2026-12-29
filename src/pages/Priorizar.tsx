import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDados } from '../store';
import type { Acao } from '../types';
import { FaseIcone, PrioChip } from '../components/ui';
import { FASE_COR, faixa, porCodigo } from '../util';

const MOTIVOS = [
  'Peça pequena. Entra dentro de um projeto se sobrar verba',
  'Repete ou cabe em outra ação do plano',
  'Depende de decisão de outra área. O plano registra a recomendação',
  'Custa mais do que move nos objetivos',
  'Impacto médio e fora do foco da fase',
];

export default function Priorizar() {
  const { dados, statusAcao, salvarAcao } = useDados();
  const d = dados!;
  const [fase, setFase] = useState('F1');
  const [ver, setVer] = useState<'todas' | 'ativa' | 'backlog'>('todas');

  const daFase = d.acoes.filter((a) => a.fase_id === fase && a.status !== 'juntada');
  const soma = (l: Acao[]) => faixa(l.reduce((s, a) => s + (a.orcamento_min ?? 0), 0), l.reduce((s, a) => s + (a.orcamento_max ?? 0), 0));
  const ativas = daFase.filter((a) => a.status === 'ativa');
  const backlog = daFase.filter((a) => a.status === 'backlog');
  const filtrar = (l: Acao[]) => l.filter((a) => ver === 'todas' || a.status === ver).sort(porCodigo);

  const grupos = [
    ...d.macroacoes.filter((m) => m.fase_id === fase).sort(porCodigo).map((m) => ({ id: m.id, titulo: `${m.codigo} · ${m.nome}`, acoes: filtrar(daFase.filter((a) => a.macroacao_id === m.id)) })),
    { id: 'solta', titulo: 'Sem projeto', acoes: filtrar(daFase.filter((a) => !a.macroacao_id)) },
  ].filter((g) => g.acoes.length);

  const totalGeral = d.acoes.filter((a) => a.status === 'ativa');

  return (
    <div className="pagina">
      <div className="barra-filtros">
        <div>
          <p className="eyebrow">Priorizar</p>
          <h1 className="h1">O que fica no plano e o que vai para o backlog</h1>
          <p className="nota">Ação no backlog continua guardada, com o motivo, e sai das telas de fase. Dá para trazer de volta a qualquer hora.</p>
        </div>
      </div>

      <div className="prio-resumo">
        {d.fases.map((f) => {
          const a = d.acoes.filter((x) => x.fase_id === f.id && x.status === 'ativa');
          const b = d.acoes.filter((x) => x.fase_id === f.id && x.status === 'backlog');
          return (
            <button key={f.id} className={`prio-fase ${fase === f.id ? 'on' : ''}`} style={{ borderTopColor: FASE_COR[f.id] }} onClick={() => setFase(f.id)}>
              <span className="tag"><FaseIcone id={f.id} tam={14} cor={FASE_COR[f.id]} /> Fase {f.id.slice(1)}</span>
              <b>{a.length} no plano</b>
              <span>{b.length} no backlog</span>
              <span className="mini">{soma(a)}</span>
            </button>
          );
        })}
        <div className="prio-fase total">
          <span className="tag">Plano inteiro</span>
          <b>{totalGeral.length} ações</b>
          <span className="mini">{soma(totalGeral)}</span>
        </div>
      </div>

      <div className="barra-filtros">
        <p className="mini">Fase {fase.slice(1)}: <b>{ativas.length}</b> no plano ({soma(ativas)}) · <b>{backlog.length}</b> no backlog ({soma(backlog)})</p>
        <div className="seg">
          {(['todas', 'ativa', 'backlog'] as const).map((v) => (
            <button key={v} className={ver === v ? 'on' : ''} onClick={() => setVer(v)}>{v === 'todas' ? 'Todas' : v === 'ativa' ? 'No plano' : 'Backlog'}</button>
          ))}
        </div>
      </div>

      {grupos.map((g) => (
        <section key={g.id} className="prio-grupo">
          <h3>{g.titulo}</h3>
          {g.acoes.map((a) => (
            <div key={a.id} className={`prio-linha ${a.status === 'backlog' ? 'apagada' : ''}`}>
              <label className="switch" title={a.status === 'ativa' ? 'No plano' : 'Backlog'}>
                <input type="checkbox" checked={a.status === 'ativa'} onChange={(e) => statusAcao(a.id, e.target.checked ? 'ativa' : 'backlog')} />
                <span />
              </label>
              <Link to={`/acao/${a.id}`} className="prio-nome"><span className="codigo">{a.codigo}</span> {a.nome}</Link>
              <PrioChip a={a} />
              <span className="din">{faixa(a.orcamento_min, a.orcamento_max)}</span>
              {a.status === 'backlog' ? (
                <select className="prio-motivo" value={a.motivo_backlog ?? ''} onChange={(e) => salvarAcao({ ...a, motivo_backlog: e.target.value || null })}>
                  <option value="">Motivo do backlog…</option>
                  {[...new Set([...MOTIVOS, a.motivo_backlog].filter(Boolean))].map((m) => <option key={m!} value={m!}>{m}</option>)}
                </select>
              ) : <span className="prio-motivo resp">{a.responsavel}</span>}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
