import type { Acao } from './types';

export const NIVEIS = ['Muito baixo', 'Baixo', 'Médio', 'Alto', 'Muito alto'];
export const nivel = (n: number | null | undefined) => (n ? NIVEIS[n - 1] : '—');

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
export function dinheiro(v: number | null | undefined) {
  if (v === null || v === undefined) return '—';
  if (Math.abs(v) >= 1_000_000) return 'R$ ' + (v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi';
  if (Math.abs(v) >= 1_000) return 'R$ ' + Math.round(v / 1_000).toLocaleString('pt-BR') + ' mil';
  return brl.format(v);
}
export function faixa(min: number | null, max: number | null) {
  if (min == null && max == null) return 'Sem estimativa';
  if (min === max || max == null) return dinheiro(min);
  if (min == null) return 'até ' + dinheiro(max);
  return `${dinheiro(min)} a ${dinheiro(max)}`;
}

export function prioridade(a: Pick<Acao, 'impacto' | 'esforco'>) {
  const i = a.impacto ?? 0, e = a.esforco ?? 0;
  if (!i || !e) return 'Sem nota';
  if (i >= 4 && e <= 2) return 'Ganho rápido';
  if (i >= 4) return 'Aposta';
  if (e <= 2) return 'Ajuste';
  return 'Repensar';
}

export const TIPOS = ['Ação pontual', 'Ação estruturante', 'Campanha', 'Conteúdo'];

export const FASE_COR: Record<string, string> = { F1: '#016d3b', F2: '#00c97b', F3: '#ff7c00' };
export const FASE_SOFT: Record<string, string> = { F1: '#cfe3d6', F2: '#c6f5e0', F3: '#ffe2c6' };

export function norm(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function porCodigo(a: { codigo: string | null; ordem: number }, b: { codigo: string | null; ordem: number }) {
  return (a.ordem ?? 0) - (b.ordem ?? 0) || (a.codigo ?? '').localeCompare(b.codigo ?? '');
}
