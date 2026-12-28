import type { Acao, Dados, Fase, Macro } from './types';
import { norm } from './util';

// Leitura do calendário a partir do campo "Quando" de cada ação.
const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const INICIO_FASE: Record<string, Date> = { F1: new Date(2027, 0, 1), F2: new Date(2027, 6, 1), F3: new Date(2028, 6, 1) };

/** "2027-03-01" → 1º de março de 2027, no fuso local. */
export function dataDe(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d || 1);
}
export function isoMes(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

/** Mês de início da ação. Sem data gravada, lê o texto de "Quando"; sem data no texto, vale o início da fase. */
export function inicioDe(a: Pick<Acao, 'quando' | 'fase_id'> & Partial<Pick<Acao, 'inicio'>>, hoje = new Date()): Date {
  if (a.inicio) return dataDe(a.inicio);
  const t = norm(a.quando ?? '');
  const datas: Date[] = [];
  if (/imediat|ja em|desde ja/.test(t)) datas.push(hoje);
  for (const m of t.matchAll(/([1-4])[ºo°]?\s*(trimestre|semestre)\s*(?:de\s*)?(20\d\d)/g)) {
    const n = Number(m[1]);
    datas.push(new Date(Number(m[3]), m[2] === 'trimestre' ? (n - 1) * 3 : (n - 1) * 6, 1));
  }
  MESES.forEach((mes, i) => {
    const r = new RegExp(`${mes}[^0-9]{0,30}(20\\d\\d)`, 'g');
    for (const m of t.matchAll(r)) datas.push(new Date(Number(m[1]), i, 1));
  });
  for (const m of t.matchAll(/\b(20\d\d)\b/g)) datas.push(new Date(Number(m[1]), 0, 1));
  if (!datas.length) return INICIO_FASE[a.fase_id ?? 'F1'] ?? INICIO_FASE.F1;
  // "1º semestre de 2027" também gera "2027" (1º de janeiro): fica a data mais precisa do menor ano.
  const menorAno = Math.min(...datas.map((d) => d.getFullYear()));
  const doAno = datas.filter((d) => d.getFullYear() === menorAno);
  const precisas = doAno.filter((d) => !(d.getMonth() === 0 && !/janeiro|1[ºo°]?\s*(trimestre|semestre)/.test(t)));
  const lista = precisas.length ? precisas : doAno;
  return new Date(Math.min(...lista.map((d) => d.getTime())));
}

/** Último dia do mês de fim da ação. */
export function fimDe(a: Pick<Acao, 'quando' | 'fase_id'> & Partial<Pick<Acao, 'inicio' | 'fim'>>, hoje = new Date()): Date {
  const base = a.fim ? dataDe(a.fim) : inicioDe(a, hoje);
  return new Date(base.getFullYear(), base.getMonth() + 1, 0, 23, 59);
}

export function rotuloData(d: Date) {
  const tri = Math.floor(d.getMonth() / 3) + 1;
  return `${tri}º tri de ${d.getFullYear()}`;
}

export function diasAte(d: Date, hoje = new Date()) {
  return Math.ceil((d.getTime() - hoje.getTime()) / 86_400_000);
}

export function faseAtual(fases: Fase[], hoje = new Date()): Fase {
  const ano = hoje.getFullYear();
  const id = ano <= 2027 ? 'F1' : ano === 2028 ? 'F2' : 'F3';
  return fases.find((f) => f.id === id) ?? fases[0];
}

export interface ProjetoNoTempo { m: Macro; inicio: Date; fim: Date; acoes: { a: Acao; inicio: Date; fim: Date }[] }

/** Projetos com as ações no plano e a data de início de cada uma. */
export function projetosNoTempo(d: Dados, hoje = new Date()): ProjetoNoTempo[] {
  return d.macroacoes.map((m) => {
    const acoes = d.acoes
      .filter((a) => a.macroacao_id === m.id && a.status === 'ativa')
      .map((a) => ({ a, inicio: inicioDe(a, hoje), fim: fimDe(a, hoje) }))
      .sort((x, y) => x.inicio.getTime() - y.inicio.getTime());
    const inicio = acoes[0]?.inicio ?? INICIO_FASE[m.fase_id ?? 'F1'];
    const fim = new Date(Math.max(...acoes.map((x) => x.fim.getTime()), inicio.getTime()));
    return { m, inicio, fim, acoes };
  }).filter((p) => p.acoes.length);
}

export function saudacao(hoje = new Date()) {
  const h = hoje.getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export function primeiroNome(nome: string | null | undefined, email: string) {
  if (nome && nome.trim()) return nome.trim().split(/\s+/)[0];
  const base = email.split('@')[0].split(/[._-]/)[0];
  const conhecidos: Record<string, string> = { joao: 'João', fernando: 'Fernando' };
  return conhecidos[base] ?? base.charAt(0).toUpperCase() + base.slice(1);
}

export function semDado(v: string | null | undefined) {
  const t = norm(v ?? '');
  return !t || t.includes('a definir') || t.includes('[dado') || t.includes('medir');
}
