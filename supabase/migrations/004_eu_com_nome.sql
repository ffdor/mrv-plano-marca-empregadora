-- O cumprimento da tela inicial usa o nome cadastrado na lista de autorizados.
create or replace function public.mrv_eu() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'email', (select email from auth.users where id = auth.uid()),
    'nome', (select u.nome from mrv.usuarios_autorizados u
             where lower(u.email) = lower((select email from auth.users where id = auth.uid())) and mrv._autorizado()),
    'autorizado', mrv._autorizado()
  );
$$;
revoke all on function public.mrv_eu() from public, anon;
grant execute on function public.mrv_eu() to authenticated;
