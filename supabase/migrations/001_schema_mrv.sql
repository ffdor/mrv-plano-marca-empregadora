-- MRV · Plano de marca empregadora
-- Schema próprio no projeto Compadre Clientes. Tabelas fechadas (RLS sem políticas);
-- o site acessa tudo por funções mrv_* no public, que conferem o usuário.

create schema if not exists mrv;
revoke all on schema mrv from public, anon, authenticated;

create table mrv.usuarios_autorizados (
  email text primary key,
  nome text,
  criado_em timestamptz not null default now()
);

create table mrv.textos (
  chave text primary key,
  titulo text,
  texto text,
  ordem int not null default 0
);

create table mrv.fases (
  id text primary key,                 -- F1, F2, F3
  nome text not null,
  objetivo text,
  periodo text,
  cor text,
  ordem int not null default 0
);

create table mrv.kpis (
  id uuid primary key default gen_random_uuid(),
  fase_id text not null references mrv.fases(id) on delete cascade,
  indicador text not null,
  hoje text,
  meta text,
  fonte text,
  ligado_dho boolean not null default false,
  ordem int not null default 0
);

create table mrv.evp_pilares (
  id text primary key,                 -- P1..P4
  titulo text not null,
  descricao text,
  ordem int not null default 0
);

create table mrv.dho_frentes (
  id text primary key,                 -- D1..D4
  nome text not null,
  descricao text,
  ordem int not null default 0
);

create table mrv.areas (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique
);

create table mrv.macroacoes (
  id uuid primary key default gen_random_uuid(),
  codigo text unique,
  nome text not null,
  fase_id text references mrv.fases(id),
  dho_frente_id text references mrv.dho_frentes(id),
  dho_subfrente text,
  oque text,
  move text,
  impacto smallint check (impacto between 1 and 5),
  esforco smallint check (esforco between 1 and 5),
  responsavel text,
  areas_envolvidas text[] not null default '{}',
  referencias jsonb not null default '[]',
  ordem int not null default 0,
  atualizado_em timestamptz not null default now()
);

create table mrv.acoes (
  id uuid primary key default gen_random_uuid(),
  codigo text unique,
  nome text not null,
  status text not null default 'ativa' check (status in ('ativa','backlog','juntada')),
  macroacao_id uuid references mrv.macroacoes(id) on delete set null,
  motivo_backlog text,
  fase_id text references mrv.fases(id),
  pilar_evp text references mrv.evp_pilares(id),
  dho_frente_id text references mrv.dho_frentes(id),
  dho_subfrente text,
  dho_projeto text,
  oque text,
  origem text,
  agrupamento text,
  publico text,
  jornada text,
  tipo text,
  escopo text,
  dor text,
  notas text,
  porque text,
  onde text,
  quando text,
  quem text,
  como text,
  quanto text,
  orcamento_min numeric,
  orcamento_max numeric,
  impacto smallint check (impacto between 1 and 5),
  porque_impacto text,
  esforco smallint check (esforco between 1 and 5),
  esforco_tempo smallint check (esforco_tempo between 1 and 5),
  esforco_pessoas smallint check (esforco_pessoas between 1 and 5),
  esforco_financeiro smallint check (esforco_financeiro between 1 and 5),
  responsavel text,
  areas_envolvidas text[] not null default '{}',
  referencias jsonb not null default '[]',
  ordem int not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on mrv.acoes (macroacao_id);
create index on mrv.acoes (status);
create index on mrv.acoes (fase_id);
create index on mrv.acoes (pilar_evp);
create index on mrv.acoes (dho_frente_id);
create index on mrv.macroacoes (fase_id);
create index on mrv.macroacoes (dho_frente_id);
create index on mrv.kpis (fase_id);

alter table mrv.usuarios_autorizados enable row level security;
alter table mrv.textos enable row level security;
alter table mrv.fases enable row level security;
alter table mrv.kpis enable row level security;
alter table mrv.evp_pilares enable row level security;
alter table mrv.dho_frentes enable row level security;
alter table mrv.areas enable row level security;
alter table mrv.macroacoes enable row level security;
alter table mrv.acoes enable row level security;

revoke all on all tables in schema mrv from public, anon, authenticated;

-- Quem pode usar o app: e-mail confirmado e na lista de autorizados
create or replace function mrv._autorizado() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    join mrv.usuarios_autorizados a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;
revoke all on function mrv._autorizado() from public, anon, authenticated;

create or replace function mrv._exigir() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not mrv._autorizado() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
end $$;
revoke all on function mrv._exigir() from public, anon, authenticated;

create or replace function mrv._areas(nomes text[]) returns void
language sql security definer set search_path = '' as $$
  insert into mrv.areas (nome)
  select distinct trim(n) from unnest(coalesce(nomes, '{}')) n where trim(n) <> ''
  on conflict (nome) do nothing;
$$;
revoke all on function mrv._areas(text[]) from public, anon, authenticated;

create or replace function mrv._txt_array(j jsonb) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array(select jsonb_array_elements_text(coalesce(j, '[]'::jsonb))), '{}'::text[]);
$$;
revoke all on function mrv._txt_array(jsonb) from public, anon, authenticated;

-- Os e-mails autorizados são cadastrados direto no banco (não ficam no repositório):
-- insert into mrv.usuarios_autorizados (email, nome) values ('nome@dominio', 'Nome');
