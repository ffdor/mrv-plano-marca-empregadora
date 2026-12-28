import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from './supabase';
import type { Acao, Dados, Fase, Kpi, Macro, Pilar, Texto } from './types';

interface Store {
  dados: Dados | null;
  erro: string | null;
  carregando: boolean;
  recarregar: () => Promise<void>;
  salvarAcao: (a: Partial<Acao>) => Promise<Acao>;
  excluirAcao: (id: string) => Promise<void>;
  moverAcao: (id: string, impacto: number, esforco: number) => Promise<void>;
  statusAcao: (id: string, status: Acao['status']) => Promise<void>;
  datasAcao: (id: string, inicio: string, fim: string) => Promise<void>;
  salvarMacro: (m: Partial<Macro>) => Promise<Macro>;
  excluirMacro: (id: string) => Promise<void>;
  salvarKpi: (k: Partial<Kpi>) => Promise<Kpi>;
  excluirKpi: (id: string) => Promise<void>;
  salvarFase: (f: Fase) => Promise<void>;
  salvarTexto: (t: Texto) => Promise<void>;
  salvarPilar: (p: Pilar) => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

function upsert<T extends { id: string }>(list: T[], item: T) {
  const i = list.findIndex((x) => x.id === item.id);
  if (i < 0) return [...list, item];
  const copy = list.slice();
  copy[i] = item;
  return copy;
}

function novasAreas(atual: string[], extra: (string | null | undefined)[]) {
  const s = new Set(atual);
  extra.forEach((x) => x && x.trim() && s.add(x.trim()));
  return [...s].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function DadosProvider({ children }: { children: ReactNode }) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    try {
      setDados(await rpc<Dados>('mrv_dados'));
      setErro(null);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { recarregar(); }, [recarregar]);

  const set = (fn: (d: Dados) => Dados) => setDados((d) => (d ? fn(d) : d));

  const store = useMemo<Store>(() => ({
    dados, erro, carregando, recarregar,
    async salvarAcao(a) {
      const r = await rpc<Acao>('mrv_salvar_acao', { p: a });
      set((d) => ({ ...d, acoes: upsert(d.acoes, r), areas: novasAreas(d.areas, [...r.areas_envolvidas, r.responsavel]) }));
      return r;
    },
    async excluirAcao(id) {
      await rpc('mrv_excluir_acao', { p_id: id });
      set((d) => ({ ...d, acoes: d.acoes.filter((a) => a.id !== id) }));
    },
    async moverAcao(id, impacto, esforco) {
      set((d) => ({ ...d, acoes: d.acoes.map((a) => (a.id === id ? { ...a, impacto, esforco } : a)) }));
      const r = await rpc<Acao>('mrv_mover_acao', { p_id: id, p_impacto: impacto, p_esforco: esforco });
      set((d) => ({ ...d, acoes: upsert(d.acoes, r) }));
    },
    async statusAcao(id, status) {
      set((d) => ({ ...d, acoes: d.acoes.map((a) => (a.id === id ? { ...a, status } : a)) }));
      const r = await rpc<Acao>('mrv_status_acao', { p_id: id, p_status: status });
      set((d) => ({ ...d, acoes: upsert(d.acoes, r) }));
    },
    async datasAcao(id, inicio, fim) {
      set((d) => ({ ...d, acoes: d.acoes.map((a) => (a.id === id ? { ...a, inicio, fim } : a)) }));
      const r = await rpc<Acao>('mrv_datas_acao', { p_id: id, p_inicio: inicio, p_fim: fim });
      set((d) => ({ ...d, acoes: upsert(d.acoes, r) }));
    },
    async salvarMacro(m) {
      const r = await rpc<Macro>('mrv_salvar_macro', { p: m });
      set((d) => ({ ...d, macroacoes: upsert(d.macroacoes, r), areas: novasAreas(d.areas, [...r.areas_envolvidas, r.responsavel]) }));
      return r;
    },
    async excluirMacro(id) {
      await rpc('mrv_excluir_macro', { p_id: id });
      set((d) => ({
        ...d,
        macroacoes: d.macroacoes.filter((m) => m.id !== id),
        acoes: d.acoes.map((a) => (a.macroacao_id === id ? { ...a, macroacao_id: null } : a)),
      }));
    },
    async salvarKpi(k) {
      const r = await rpc<Kpi>('mrv_salvar_kpi', { p: k });
      set((d) => ({ ...d, kpis: upsert(d.kpis, r) }));
      return r;
    },
    async excluirKpi(id) {
      await rpc('mrv_excluir_kpi', { p_id: id });
      set((d) => ({ ...d, kpis: d.kpis.filter((k) => k.id !== id) }));
    },
    async salvarFase(f) {
      const r = await rpc<Fase>('mrv_salvar_fase', { p: f });
      set((d) => ({ ...d, fases: upsert(d.fases, r) }));
    },
    async salvarTexto(t) {
      const r = await rpc<Texto>('mrv_salvar_texto', { p: t });
      set((d) => ({ ...d, textos: d.textos.map((x) => (x.chave === r.chave ? r : x)) }));
    },
    async salvarPilar(p) {
      const r = await rpc<Pilar>('mrv_salvar_pilar', { p });
      set((d) => ({ ...d, pilares: upsert(d.pilares, r) }));
    },
  }), [dados, erro, carregando, recarregar]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useDados() {
  const s = useContext(Ctx);
  if (!s) throw new Error('DadosProvider ausente');
  return s;
}
