-- Linha do tempo: mês de início e de fim de cada ação, e se ela segue como rotina depois disso.
alter table mrv.acoes add column if not exists inicio date;
alter table mrv.acoes add column if not exists fim date;
alter table mrv.acoes add column if not exists continua boolean not null default false;

create or replace function public.mrv_salvar_acao(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r mrv.acoes;
  v_id uuid;
begin
  perform mrv._exigir();
  r := jsonb_populate_record(null::mrv.acoes, p - 'areas_envolvidas' - 'referencias');
  r.areas_envolvidas := mrv._txt_array(p->'areas_envolvidas');
  r.referencias := coalesce(p->'referencias', '[]');
  perform mrv._areas(r.areas_envolvidas || coalesce(array[r.responsavel], '{}'));
  if r.fim is not null and r.inicio is not null and r.fim < r.inicio then r.fim := r.inicio; end if;
  if r.id is null then
    if coalesce(r.codigo, '') = '' then r.codigo := mrv._prox_codigo('A', 2, 'acoes'); end if;
    insert into mrv.acoes (codigo, nome, status, macroacao_id, motivo_backlog, fase_id, pilar_evp,
      dho_frente_id, dho_subfrente, dho_projeto, oque, origem, agrupamento, publico, jornada, tipo, escopo,
      dor, notas, porque, onde, quando, quem, como, quanto, orcamento_min, orcamento_max, impacto,
      porque_impacto, esforco, esforco_tempo, esforco_pessoas, esforco_financeiro, responsavel,
      areas_envolvidas, referencias, ordem, inicio, fim, continua)
    values (r.codigo, r.nome, coalesce(r.status, 'ativa'), r.macroacao_id, r.motivo_backlog, r.fase_id, r.pilar_evp,
      r.dho_frente_id, r.dho_subfrente, r.dho_projeto, r.oque, r.origem, r.agrupamento, r.publico, r.jornada, r.tipo, r.escopo,
      r.dor, r.notas, r.porque, r.onde, r.quando, r.quem, r.como, r.quanto, r.orcamento_min, r.orcamento_max, r.impacto,
      r.porque_impacto, r.esforco, r.esforco_tempo, r.esforco_pessoas, r.esforco_financeiro, r.responsavel,
      r.areas_envolvidas, r.referencias, coalesce(r.ordem, coalesce(substring(r.codigo from '^A(\d+)$')::int, 999)),
      r.inicio, r.fim, coalesce(r.continua, false))
    returning id into v_id;
  else
    update mrv.acoes set
      codigo = r.codigo, nome = r.nome, status = coalesce(r.status, 'ativa'), macroacao_id = r.macroacao_id,
      motivo_backlog = r.motivo_backlog, fase_id = r.fase_id, pilar_evp = r.pilar_evp,
      dho_frente_id = r.dho_frente_id, dho_subfrente = r.dho_subfrente, dho_projeto = r.dho_projeto,
      oque = r.oque, origem = r.origem, agrupamento = r.agrupamento, publico = r.publico, jornada = r.jornada,
      tipo = r.tipo, escopo = r.escopo, dor = r.dor, notas = r.notas, porque = r.porque, onde = r.onde,
      quando = r.quando, quem = r.quem, como = r.como, quanto = r.quanto, orcamento_min = r.orcamento_min,
      orcamento_max = r.orcamento_max, impacto = r.impacto, porque_impacto = r.porque_impacto,
      esforco = r.esforco, esforco_tempo = r.esforco_tempo, esforco_pessoas = r.esforco_pessoas,
      esforco_financeiro = r.esforco_financeiro, responsavel = r.responsavel,
      areas_envolvidas = r.areas_envolvidas, referencias = r.referencias,
      inicio = r.inicio, fim = r.fim, continua = coalesce(r.continua, false), atualizado_em = now()
    where id = r.id
    returning id into v_id;
  end if;
  return (select to_jsonb(a) from mrv.acoes a where a.id = v_id);
end $$;

-- Arrastar uma barra na linha do tempo.
create or replace function public.mrv_datas_acao(p_id uuid, p_inicio date, p_fim date) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  update mrv.acoes set inicio = p_inicio, fim = greatest(p_fim, p_inicio), atualizado_em = now() where id = p_id;
  return (select to_jsonb(a) from mrv.acoes a where a.id = p_id);
end $$;

revoke all on function public.mrv_datas_acao(uuid, date, date) from public, anon;
grant execute on function public.mrv_datas_acao(uuid, date, date) to authenticated;
