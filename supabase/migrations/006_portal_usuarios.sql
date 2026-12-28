-- Portal de clientes (clientes.compadre.cc): quem são os usuários, que entregas existem
-- e quem acessa o quê. Vale para todos os clientes do projeto Compadre Clientes.
create schema if not exists portal;

create table if not exists portal.entregas (
  id text primary key,                 -- ex.: mrv-plano
  cliente text not null,               -- ex.: MRV
  nome text not null,                  -- ex.: Plano de ação de marca empregadora
  caminho text not null,               -- ex.: /mrv/plano-de-marca-empregadora/
  ativa boolean not null default true,
  ordem int not null default 0,
  criado_em timestamptz not null default now()
);

create table if not exists portal.usuarios (
  email text primary key check (email = lower(trim(email))),
  nome text not null,
  empresa text,
  cargo text,
  admin boolean not null default false,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists portal.acessos (
  email text not null references portal.usuarios(email) on update cascade on delete cascade,
  entrega_id text not null references portal.entregas(id) on update cascade on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (email, entrega_id)
);

alter table portal.entregas enable row level security;
alter table portal.usuarios enable row level security;
alter table portal.acessos enable row level security;
revoke all on all tables in schema portal from public, anon, authenticated;
revoke all on schema portal from public, anon, authenticated;

-- E-mail confirmado de quem está logado.
create or replace function portal._email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(email) from auth.users where id = auth.uid() and email_confirmed_at is not null;
$$;

create or replace function portal._eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from portal.usuarios u where u.email = portal._email() and u.admin and u.ativo);
$$;

-- Quem está logado pode abrir esta entrega? Administradores abrem todas.
create or replace function portal.tem_acesso(p_entrega text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from portal.usuarios u
    where u.email = portal._email() and u.ativo
      and (u.admin or exists (select 1 from portal.acessos a where a.email = u.email and a.entrega_id = p_entrega))
  );
$$;

create or replace function portal._exigir_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not portal._eh_admin() then raise exception 'acesso negado' using errcode = '42501'; end if;
end $$;

revoke all on function portal._email() from public, anon, authenticated;
revoke all on function portal._eh_admin() from public, anon, authenticated;
revoke all on function portal.tem_acesso(text) from public, anon, authenticated;
revoke all on function portal._exigir_admin() from public, anon, authenticated;

-- ===== Funções chamadas pelo site =====

create or replace function public.portal_sou_admin() returns boolean
language sql stable security definer set search_path = '' as $$ select portal._eh_admin(); $$;

-- Quem sou eu e o que posso abrir.
create or replace function public.portal_eu() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'email', portal._email(),
    'nome', (select nome from portal.usuarios where email = portal._email() and ativo),
    'admin', portal._eh_admin(),
    'entregas', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'cliente', e.cliente, 'nome', e.nome, 'caminho', e.caminho) order by e.ordem, e.cliente)
      from portal.entregas e where e.ativa and portal.tem_acesso(e.id)
    ), '[]'::jsonb)
  );
$$;

-- Tudo que a tela de usuários mostra. Só administradores.
create or replace function public.portal_admin_dados() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform portal._exigir_admin();
  return jsonb_build_object(
    'entregas', coalesce((select jsonb_agg(to_jsonb(e) order by e.ordem, e.cliente) from portal.entregas e), '[]'::jsonb),
    'usuarios', coalesce((
      select jsonb_agg(jsonb_build_object(
        'email', u.email, 'nome', u.nome, 'empresa', u.empresa, 'cargo', u.cargo,
        'admin', u.admin, 'ativo', u.ativo, 'criado_em', u.criado_em,
        'acessos', coalesce((select jsonb_agg(a.entrega_id order by a.entrega_id) from portal.acessos a where a.email = u.email), '[]'::jsonb),
        'login', (select jsonb_build_object(
            'confirmado', au.email_confirmed_at is not null,
            'tem_senha', coalesce(au.encrypted_password, '') <> '',
            'ultimo_acesso', au.last_sign_in_at)
          from auth.users au where lower(au.email) = u.email)
      ) order by u.admin desc, u.nome)
      from portal.usuarios u
    ), '[]'::jsonb)
  );
end $$;

-- Cria ou edita um usuário e os acessos dele. Só administradores.
-- p: {email, nome, empresa, cargo, ativo, acessos: [ids], novo: bool}
create or replace function public.portal_salvar_usuario(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(p->>'email'));
  v_admin boolean;
begin
  perform portal._exigir_admin();
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'E-mail inválido.' using errcode = '22023';
  end if;
  if coalesce(trim(p->>'nome'), '') = '' then
    raise exception 'Falta o nome.' using errcode = '22023';
  end if;
  select admin into v_admin from portal.usuarios where email = v_email;
  if coalesce((p->>'novo')::boolean, false) and v_admin is not null then
    raise exception 'Já existe um usuário com este e-mail.' using errcode = '23505';
  end if;

  insert into portal.usuarios (email, nome, empresa, cargo, ativo)
  values (v_email, trim(p->>'nome'), nullif(trim(p->>'empresa'), ''), nullif(trim(p->>'cargo'), ''), coalesce((p->>'ativo')::boolean, true))
  on conflict (email) do update set
    nome = excluded.nome, empresa = excluded.empresa, cargo = excluded.cargo,
    -- administrador não pode ser desativado por aqui
    ativo = case when portal.usuarios.admin then true else excluded.ativo end,
    atualizado_em = now();

  delete from portal.acessos where email = v_email;
  insert into portal.acessos (email, entrega_id)
  select v_email, x from jsonb_array_elements_text(coalesce(p->'acessos', '[]'::jsonb)) x
  where exists (select 1 from portal.entregas e where e.id = x)
  on conflict do nothing;

  return (select to_jsonb(u) from portal.usuarios u where u.email = v_email);
end $$;

revoke all on function public.portal_sou_admin() from public, anon;
revoke all on function public.portal_eu() from public, anon;
revoke all on function public.portal_admin_dados() from public, anon;
revoke all on function public.portal_salvar_usuario(jsonb) from public, anon;
grant execute on function public.portal_sou_admin() to authenticated;
grant execute on function public.portal_eu() to authenticated;
grant execute on function public.portal_admin_dados() to authenticated;
grant execute on function public.portal_salvar_usuario(jsonb) to authenticated;

-- ===== Funções só para a função de servidor (service_role) =====

-- Situação de um e-mail: está no cadastro? é administrador? já tem login?
create or replace function public.portal_svc_situacao(p_email text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'cadastrado', exists (select 1 from portal.usuarios where email = lower(trim(p_email))),
    'admin', coalesce((select admin from portal.usuarios where email = lower(trim(p_email))), false),
    'login_id', (select id from auth.users where lower(email) = lower(trim(p_email)) limit 1)
  );
$$;

create or replace function public.portal_svc_remover(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from portal.usuarios where email = lower(trim(p_email)) and admin) then
    raise exception 'Administradores não podem ser removidos.' using errcode = '42501';
  end if;
  delete from portal.usuarios where email = lower(trim(p_email));
end $$;

revoke all on function public.portal_svc_situacao(text) from public, anon, authenticated;
revoke all on function public.portal_svc_remover(text) from public, anon, authenticated;
grant execute on function public.portal_svc_situacao(text) to service_role;
grant execute on function public.portal_svc_remover(text) to service_role;

-- ===== Dados iniciais =====
insert into portal.entregas (id, cliente, nome, caminho, ordem) values
  ('mrv-plano', 'MRV', 'Plano de ação de marca empregadora', '/mrv/plano-de-marca-empregadora/', 1)
on conflict (id) do nothing;

insert into portal.usuarios (email, nome, empresa, admin) values
  ('joao@compadre.cc', 'João Raia', 'Compadre', true),
  ('fernando@compadre.cc', 'Fernando Drummond', 'Compadre', true)
on conflict (email) do update set admin = true, ativo = true;

-- Quem já estava liberado na ferramenta da MRV entra no cadastro novo.
insert into portal.usuarios (email, nome)
select lower(email), coalesce(nome, split_part(email, '@', 1)) from mrv.usuarios_autorizados
on conflict (email) do nothing;
insert into portal.acessos (email, entrega_id)
select lower(email), 'mrv-plano' from mrv.usuarios_autorizados
on conflict do nothing;

-- ===== A ferramenta da MRV passa a consultar o cadastro do portal =====
create or replace function mrv._autorizado() returns boolean
language sql stable security definer set search_path = '' as $$
  select portal.tem_acesso('mrv-plano');
$$;
revoke all on function mrv._autorizado() from public, anon, authenticated;

create or replace function public.mrv_eu() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'email', (select email from auth.users where id = auth.uid()),
    'nome', (select u.nome from portal.usuarios u where u.email = portal._email() and mrv._autorizado()),
    'autorizado', mrv._autorizado(),
    'admin', portal._eh_admin()
  );
$$;

comment on table mrv.usuarios_autorizados is 'Antiga lista de acesso. Desde 28/12/2026 quem manda é portal.usuarios e portal.acessos (entrega mrv-plano).';
