-- CREDIX - 003: permissoes da API + administrador geral (pode rodar mais de uma vez)

-- 1) Permite que usuarios logados usem as tabelas pela API.
--    A seguranca por linha (RLS) continua valendo: cada um so ve o que e dele.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;

-- 2) Vira administrador geral
insert into profiles(id, role, full_name)
select id, 'super_admin', 'Administrador' from auth.users where email = 'anderson.tbdev@gmail.com'
on conflict (id) do update set role = 'super_admin';

-- 3) Conferencia: deve aparecer 1 linha com super_admin
select id, role from profiles;
