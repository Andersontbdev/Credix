-- CREDIX - migracao 002 (rode DEPOIS do schema.sql). Pode rodar mais de uma vez sem erro.
-- Adiciona: painel de licencas, IP registrado pelo servidor, atualizacao de documentos pelo cliente

-- 1) Dados do credor agora incluem o nome da empresa
drop function if exists update_creditor(text, text, text, text);
create or replace function update_creditor(p_name text, p_doc text, p_rg text, p_address text, p_forum text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth_role() <> 'tenant_owner' then raise exception 'Sem permissao'; end if;
  update tenants set name = p_name, creditor_doc = p_doc, creditor_rg = p_rg, creditor_address = p_address, forum = p_forum
   where id = auth_tenant();
end $$;

-- 2) Lista de licencas para o administrador geral (inclui e-mail do responsavel e total de clientes)
create or replace function admin_tenants() returns table(
  id uuid, slug text, name text, status text, plan text, license_expires_at timestamptz,
  max_clients int, created_at timestamptz, client_count bigint, owner_email text)
language plpgsql security definer set search_path = public as $$
begin
  if auth_role() is distinct from 'super_admin' then raise exception 'Sem permissao'; end if;
  return query
    select t.id, t.slug, t.name, t.status, t.plan, t.license_expires_at, t.max_clients, t.created_at,
           (select count(*) from clients c where c.tenant_id = t.id),
           (select u.email::text from profiles p join auth.users u on u.id = p.id
             where p.tenant_id = t.id and p.role = 'tenant_owner' limit 1)
      from tenants t order by t.created_at desc;
end $$;

-- 3) Ao assinar o contrato, o SERVIDOR grava o IP e a hora (o cliente nao consegue falsificar)
create or replace function set_contract_meta() returns trigger
language plpgsql security definer set search_path = public as $$
declare h json;
begin
  begin h := current_setting('request.headers', true)::json; exception when others then h := null; end;
  new.ip := nullif(trim(split_part(coalesce(h->>'x-forwarded-for', ''), ',', 1)), '');
  new.signed_at := now();
  return new;
end $$;
drop trigger if exists contracts_meta on contracts;
create trigger contracts_meta before insert on contracts for each row execute function set_contract_meta();

-- 4) Cliente pode substituir um documento que ja enviou
drop policy if exists doc_client_upd on storage.objects;
create policy doc_client_upd on storage.objects for update to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth_tenant()::text and (storage.foldername(name))[2] = my_client_id()::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth_tenant()::text and (storage.foldername(name))[2] = my_client_id()::text);
