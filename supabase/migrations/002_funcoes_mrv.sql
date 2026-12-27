-- Funções que o site usa. Todas conferem o usuário antes de ler ou gravar.

create or replace function public.mrv_eu() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'email', (select email from auth.users where id = auth.uid()),
    'autorizado', mrv._autorizado()
  );
$$;

create or replace function public.mrv_dados() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  return jsonb_build_object(
    'textos', coalesce((select jsonb_agg(to_jsonb(t) order by t.ordem) from mrv.textos t), '[]'),
    'fases', coalesce((select jsonb_agg(to_jsonb(f) order by f.ordem) from mrv.fases f), '[]'),
    'kpis', coalesce((select jsonb_agg(to_jsonb(k) order by k.fase_id, k.ordem) from mrv.kpis k), '[]'),
    'pilares', coalesce((select jsonb_agg(to_jsonb(p) order by p.ordem) from mrv.evp_pilares p), '[]'),
    'frentes', coalesce((select jsonb_agg(to_jsonb(d) order by d.ordem) from mrv.dho_frentes d), '[]'),
    'areas', coalesce((select jsonb_agg(a.nome order by a.nome) from mrv.areas a), '[]'),
    'macroacoes', coalesce((select jsonb_agg(to_jsonb(m) order by m.ordem, m.codigo) from mrv.macroacoes m), '[]'),
    'acoes', coalesce((select jsonb_agg(to_jsonb(a) order by a.ordem, a.codigo) from mrv.acoes a), '[]')
  );
end $$;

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
  if r.id is null then
    if coalesce(r.codigo, '') = '' then
      r.codigo := 'A-' || lpad((select count(*) + 1 from mrv.acoes where codigo like 'A-%')::text, 3, '0');
    end if;
    insert into mrv.acoes (codigo, nome, status, macroacao_id, motivo_backlog, fase_id, pilar_evp,
      dho_frente_id, dho_subfrente, dho_projeto, oque, origem, agrupamento, publico, jornada, tipo, escopo,
      dor, notas, porque, onde, quando, quem, como, quanto, orcamento_min, orcamento_max, impacto,
      porque_impacto, esforco, esforco_tempo, esforco_pessoas, esforco_financeiro, responsavel,
      areas_envolvidas, referencias, ordem)
    values (r.codigo, r.nome, coalesce(r.status, 'ativa'), r.macroacao_id, r.motivo_backlog, r.fase_id, r.pilar_evp,
      r.dho_frente_id, r.dho_subfrente, r.dho_projeto, r.oque, r.origem, r.agrupamento, r.publico, r.jornada, r.tipo, r.escopo,
      r.dor, r.notas, r.porque, r.onde, r.quando, r.quem, r.como, r.quanto, r.orcamento_min, r.orcamento_max, r.impacto,
      r.porque_impacto, r.esforco, r.esforco_tempo, r.esforco_pessoas, r.esforco_financeiro, r.responsavel,
      r.areas_envolvidas, r.referencias, coalesce(r.ordem, 999))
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
      areas_envolvidas = r.areas_envolvidas, referencias = r.referencias, atualizado_em = now()
    where id = r.id
    returning id into v_id;
  end if;
  return (select to_jsonb(a) from mrv.acoes a where a.id = v_id);
end $$;

create or replace function public.mrv_excluir_acao(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  delete from mrv.acoes where id = p_id;
end $$;

create or replace function public.mrv_mover_acao(p_id uuid, p_impacto int, p_esforco int) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  update mrv.acoes set impacto = p_impacto, esforco = p_esforco, atualizado_em = now() where id = p_id;
  return (select to_jsonb(a) from mrv.acoes a where a.id = p_id);
end $$;

create or replace function public.mrv_status_acao(p_id uuid, p_status text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  update mrv.acoes set status = p_status, atualizado_em = now() where id = p_id;
  return (select to_jsonb(a) from mrv.acoes a where a.id = p_id);
end $$;

create or replace function public.mrv_salvar_macro(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r mrv.macroacoes;
  v_id uuid;
begin
  perform mrv._exigir();
  r := jsonb_populate_record(null::mrv.macroacoes, p - 'areas_envolvidas' - 'referencias');
  r.areas_envolvidas := mrv._txt_array(p->'areas_envolvidas');
  r.referencias := coalesce(p->'referencias', '[]');
  perform mrv._areas(r.areas_envolvidas || coalesce(array[r.responsavel], '{}'));
  if r.id is null then
    if coalesce(r.codigo, '') = '' then
      r.codigo := 'M' || lpad((select count(*) + 1 from mrv.macroacoes)::text, 2, '0');
    end if;
    insert into mrv.macroacoes (codigo, nome, fase_id, dho_frente_id, dho_subfrente, oque, move, impacto, esforco,
      responsavel, areas_envolvidas, referencias, ordem)
    values (r.codigo, r.nome, r.fase_id, r.dho_frente_id, r.dho_subfrente, r.oque, r.move, r.impacto, r.esforco,
      r.responsavel, r.areas_envolvidas, r.referencias, coalesce(r.ordem, 999))
    returning id into v_id;
  else
    update mrv.macroacoes set codigo = r.codigo, nome = r.nome, fase_id = r.fase_id, dho_frente_id = r.dho_frente_id,
      dho_subfrente = r.dho_subfrente, oque = r.oque, move = r.move, impacto = r.impacto, esforco = r.esforco,
      responsavel = r.responsavel, areas_envolvidas = r.areas_envolvidas, referencias = r.referencias,
      atualizado_em = now()
    where id = r.id
    returning id into v_id;
  end if;
  return (select to_jsonb(m) from mrv.macroacoes m where m.id = v_id);
end $$;

create or replace function public.mrv_excluir_macro(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  delete from mrv.macroacoes where id = p_id;
end $$;

create or replace function public.mrv_mover_macro(p_id uuid, p_impacto int, p_esforco int) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  update mrv.macroacoes set impacto = p_impacto, esforco = p_esforco, atualizado_em = now() where id = p_id;
  return (select to_jsonb(m) from mrv.macroacoes m where m.id = p_id);
end $$;

create or replace function public.mrv_salvar_kpi(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r mrv.kpis;
  v_id uuid;
begin
  perform mrv._exigir();
  r := jsonb_populate_record(null::mrv.kpis, p);
  if r.id is null then
    insert into mrv.kpis (fase_id, indicador, hoje, meta, fonte, ligado_dho, ordem)
    values (r.fase_id, r.indicador, r.hoje, r.meta, r.fonte, coalesce(r.ligado_dho, false),
      coalesce(r.ordem, (select coalesce(max(ordem), 0) + 1 from mrv.kpis where fase_id = r.fase_id)))
    returning id into v_id;
  else
    update mrv.kpis set fase_id = r.fase_id, indicador = r.indicador, hoje = r.hoje, meta = r.meta,
      fonte = r.fonte, ligado_dho = coalesce(r.ligado_dho, false)
    where id = r.id returning id into v_id;
  end if;
  return (select to_jsonb(k) from mrv.kpis k where k.id = v_id);
end $$;

create or replace function public.mrv_excluir_kpi(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  delete from mrv.kpis where id = p_id;
end $$;

create or replace function public.mrv_salvar_fase(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  update mrv.fases set nome = p->>'nome', objetivo = p->>'objetivo', periodo = p->>'periodo'
  where id = p->>'id';
  return (select to_jsonb(f) from mrv.fases f where f.id = p->>'id');
end $$;

create or replace function public.mrv_salvar_texto(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  update mrv.textos set titulo = p->>'titulo', texto = p->>'texto' where chave = p->>'chave';
  return (select to_jsonb(t) from mrv.textos t where t.chave = p->>'chave');
end $$;

create or replace function public.mrv_salvar_pilar(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform mrv._exigir();
  update mrv.evp_pilares set titulo = p->>'titulo', descricao = p->>'descricao' where id = p->>'id';
  return (select to_jsonb(e) from mrv.evp_pilares e where e.id = p->>'id');
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'mrv_eu()', 'mrv_dados()', 'mrv_salvar_acao(jsonb)', 'mrv_excluir_acao(uuid)',
    'mrv_mover_acao(uuid,int,int)', 'mrv_status_acao(uuid,text)', 'mrv_salvar_macro(jsonb)', 'mrv_excluir_macro(uuid)',
    'mrv_mover_macro(uuid,int,int)', 'mrv_salvar_kpi(jsonb)', 'mrv_excluir_kpi(uuid)',
    'mrv_salvar_fase(jsonb)', 'mrv_salvar_texto(jsonb)', 'mrv_salvar_pilar(jsonb)']
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
