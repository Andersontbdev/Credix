-- CREDIX - 004: planos, preco por empresa e identidade visual (pode rodar mais de uma vez)

alter table tenants add column if not exists price_month numeric(10,2) not null default 0;
alter table tenants add column if not exists app_name text;
alter table tenants add column if not exists logo_path text;
alter table tenants add column if not exists contact_phone text;
alter table tenants add column if not exists notes text;
alter table profiles add column if not exists avatar_path text;

-- Planos (so o administrador geral enxerga e edita)
create table if not exists plans(
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  price_month numeric(10,2) not null default 0,
  max_clients int not null default 50,
  description text,
  created_at timestamptz not null default now()
);
alter table plans enable row level security;
drop policy if exists plans_super on plans;
create policy plans_super on plans for all using (auth_role() = 'super_admin') with check (auth_role() = 'super_admin');
grant select, insert, update, delete on plans to authenticated;
insert into plans(name, price_month, max_clients, description) values
  ('Básico', 49.90, 50, 'Até 50 clientes'),
  ('Pro', 99.90, 200, 'Até 200 clientes'),
  ('Premium', 199.90, 1000, 'Até 1.000 clientes')
on conflict (name) do nothing;

-- Pasta publica para logos e fotos (nao guarda documentos de clientes)
insert into storage.buckets(id, name, public) values ('branding', 'branding', true)
on conflict (id) do update set public = true;
drop policy if exists brand_owner on storage.objects;
create policy brand_owner on storage.objects for all to authenticated
  using (bucket_id = 'branding' and auth_role() = 'tenant_owner' and (storage.foldername(name))[1] = auth_tenant()::text)
  with check (bucket_id = 'branding' and auth_role() = 'tenant_owner' and (storage.foldername(name))[1] = auth_tenant()::text);
drop policy if exists brand_admin on storage.objects;
create policy brand_admin on storage.objects for all to authenticated
  using (bucket_id = 'branding' and auth_role() = 'super_admin' and (storage.foldername(name))[1] = 'admin')
  with check (bucket_id = 'branding' and auth_role() = 'super_admin' and (storage.foldername(name))[1] = 'admin');

-- Licenciado altera so o nome do app e a logo (nao mexe em licenca nem preco)
create or replace function update_branding(p_app_name text, p_logo_path text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth_role() <> 'tenant_owner' then raise exception 'Sem permissao'; end if;
  update tenants set app_name = nullif(trim(p_app_name), ''), logo_path = coalesce(p_logo_path, logo_path)
   where id = auth_tenant();
end $$;

-- Tela de login do cliente mostra o nome e a logo da empresa (sem expor mais nada)
create or replace function public_brand(p_slug text) returns table(name text, app_name text, logo_path text)
language sql stable security definer set search_path = public as $$
  select t.name, t.app_name, t.logo_path from tenants t where t.slug = lower(p_slug)
$$;
grant execute on function public_brand(text) to anon, authenticated;

-- Lista do administrador geral, agora com preco, nome do app, logo, telefone e observacoes
drop function if exists admin_tenants();
create function admin_tenants() returns table(
  id uuid, slug text, name text, status text, plan text, license_expires_at timestamptz,
  max_clients int, created_at timestamptz, client_count bigint, owner_email text,
  price_month numeric, app_name text, logo_path text, contact_phone text, notes text)
language plpgsql security definer set search_path = public as $$
begin
  if auth_role() is distinct from 'super_admin' then raise exception 'Sem permissao'; end if;
  return query
    select t.id, t.slug, t.name, t.status, t.plan, t.license_expires_at, t.max_clients, t.created_at,
           (select count(*) from clients c where c.tenant_id = t.id),
           (select u.email::text from profiles p join auth.users u on u.id = p.id
             where p.tenant_id = t.id and p.role = 'tenant_owner' limit 1),
           t.price_month::numeric, t.app_name, t.logo_path, t.contact_phone, t.notes
      from tenants t order by t.created_at desc;
end $$;
grant execute on function admin_tenants() to authenticated;
grant execute on function update_branding(text, text) to authenticated;

-- Chave Pix do lojista (vai na mensagem de cobranca)
alter table tenants add column if not exists pix_key text;
alter table tenants add column if not exists pix_name text;
create or replace function update_pix(p_key text, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth_role() <> 'tenant_owner' then raise exception 'Sem permissao'; end if;
  update tenants set pix_key = nullif(trim(p_key), ''), pix_name = nullif(trim(p_name), '') where id = auth_tenant();
end $$;
grant execute on function update_pix(text, text) to authenticated;
