export type Status = 'ativa' | 'backlog' | 'juntada';

export interface Referencia { label: string; url: string; como?: string }

export interface Texto { chave: string; titulo: string | null; texto: string | null; ordem: number }
export interface Fase { id: string; nome: string; objetivo: string | null; periodo: string | null; cor: string | null; ordem: number }
export interface Kpi { id: string; fase_id: string; indicador: string; hoje: string | null; meta: string | null; fonte: string | null; ligado_dho: boolean; ordem: number }
export interface Pilar { id: string; titulo: string; descricao: string | null; ordem: number }
export interface Frente { id: string; nome: string; descricao: string | null; ordem: number }

export interface Macro {
  id: string;
  codigo: string | null;
  nome: string;
  fase_id: string | null;
  dho_frente_id: string | null;
  dho_subfrente: string | null;
  oque: string | null;
  move: string | null;
  impacto: number | null;
  esforco: number | null;
  responsavel: string | null;
  areas_envolvidas: string[];
  referencias: Referencia[];
  ordem: number;
}

export interface Acao {
  id: string;
  codigo: string | null;
  nome: string;
  status: Status;
  macroacao_id: string | null;
  motivo_backlog: string | null;
  fase_id: string | null;
  pilar_evp: string | null;
  dho_frente_id: string | null;
  dho_subfrente: string | null;
  dho_projeto: string | null;
  oque: string | null;
  origem: string | null;
  agrupamento: string | null;
  publico: string | null;
  jornada: string | null;
  tipo: string | null;
  escopo: string | null;
  dor: string | null;
  notas: string | null;
  porque: string | null;
  onde: string | null;
  quando: string | null;
  inicio: string | null;
  fim: string | null;
  continua: boolean;
  quem: string | null;
  como: string | null;
  quanto: string | null;
  orcamento_min: number | null;
  orcamento_max: number | null;
  impacto: number | null;
  porque_impacto: string | null;
  esforco: number | null;
  esforco_tempo: number | null;
  esforco_pessoas: number | null;
  esforco_financeiro: number | null;
  responsavel: string | null;
  areas_envolvidas: string[];
  referencias: Referencia[];
  ordem: number;
  atualizado_em?: string;
}

export interface Dados {
  textos: Texto[];
  fases: Fase[];
  kpis: Kpi[];
  pilares: Pilar[];
  frentes: Frente[];
  areas: string[];
  macroacoes: Macro[];
  acoes: Acao[];
}
