-- CREDIX - esquema multiempresa (Supabase / PostgreSQL)
-- Papeis: super_admin (voce), tenant_owner (licenciado), client (cliente do licenciado)
-- Cole tudo no Supabase > SQL Editor > New query > Run

create extension if not exists pgcrypto;

create table tenants(
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null,
  status text not null default 'trial' check (status in ('trial','active','suspended')),
  plan text not null default 'basic',
  license_expires_at timestamptz not null default now() + interval '7 days',
  max_clients int not null default 50,
  creditor_doc text, creditor_rg text, creditor_address text, forum text,
  created_at timestamptz not null default now()
);

create table profiles(
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('super_admin','tenant_owner','client')),
  tenant_id uuid references tenants on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create table clients(
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants on delete cascade,
  user_id uuid unique references auth.users on delete set null,
  name text not null, cpf text, rg text, phone text, address text, notes text,
  invite_code text,
  created_at timestamptz not null default now(),
  unique (tenant_id, cpf)
);

create table loans(
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants on delete cascade,
  client_id uuid not null references clients on delete cascade,
  principal numeric(14,2) not null check (principal > 0),
  rate numeric(8,4) not null,
  term int not null check (term > 0),
  interest_type text not null check (interest_type in ('simple','compound','price')),
  period text not null check (period in ('daily','weekly','biweekly','monthly')),
  start_date date not null,
  late_fee_pct numeric(6,2) not null default 2,
  late_interest_pct numeric(6,2) not null default 1,
  status text not null default 'awaiting_release' check (status in ('awaiting_release','active','paid','cancelled')),
  released_at timestamptz,
  created_at timestamptz not null default now()
);

create table installments(
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references loans on delete cascade,
  tenant_id uuid not null references tenants on delete cascade,
  n int not null, due_date date not null,
  amount numeric(14,2) not null,
  paid_amount numeric(14,2) not null default 0,
  fees_paid numeric(14,2) not null default 0,
  unique (loan_id, n)
);

create table loan_requests(
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants on delete cascade,
  client_id uuid not null references clients on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  installments_wanted int not null check (installments_wanted > 0),
  purpose text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table contracts(
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null unique references loans on delete cascade,
  tenant_id uuid not null references tenants on delete cascade,
  signed_at timestamptz not null default now(),
  signature_path text, selfie_path text,
  lat numeric, lng numeric, accuracy_m numeric,
  ip text, user_agent text, timezone text, doc_hash text
);

create table client_documents(
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients on delete cascade,
  tenant_id uuid not null references tenants on delete cascade,
  kind text not null check (kind in ('id_front','id_back','address_proof','selfie_id')),
  storage_path text not null,
  created_at timestamptz not null default now(),
  unique (client_id, kind)
);

create index on clients(tenant_id);
create index on loans(tenant_id);
create index on loans(client_id);
create index on installments(loan_id);
create index on loan_requests(tenant_id);

-- Funcoes auxiliares (security definer evita recursao nas politicas)
create function auth_role() returns text language sql stable security definer set search_path = public
as $$ select role from profiles where id = auth.uid() $$;

create function auth_tenant() returns uuid language sql stable security definer set search_path = public
as $$ select tenant_id from profiles where id = auth.uid() $$;

create function my_client_id() returns uuid language sql stable security definer set search_path = public
as $$ select id from clients where user_id = auth.uid() $$;

create function is_licensed(t uuid) returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from tenants where id = t and status in ('trial','active') and license_expires_at > now()) $$;

-- Ativa a seguranca por linha em tudo
alter table tenants enable row level security;
alter table profiles enable row level security;
alter table clients enable row level security;
alter table loans enable row level security;
alter table installments enable row level security;
alter table loan_requests enable row level security;
alter table contracts enable row level security;
alter table client_documents enable row level security;

-- Super admin (voce): licencas e perfis
create policy t_super on tenants for all using (auth_role() = 'super_admin') with check (auth_role() = 'super_admin');
create policy t_member on tenants for select using (id = auth_tenant());
create policy p_self on profiles for select using (id = auth.uid());
create policy p_super on profiles for all using (auth_role() = 'super_admin') with check (auth_role() = 'super_admin');
create policy p_owner on profiles for select using (auth_role() = 'tenant_owner' and tenant_id = auth_tenant());

-- Licenciado (tenant_owner): acesso total aos dados da propria empresa, so com licenca valida
do $$ declare t text; begin
  foreach t in array array['clients','loans','installments','loan_requests','contracts','client_documents'] loop
    execute format('create policy %I_staff on %I for all
      using (auth_role() = ''tenant_owner'' and tenant_id = auth_tenant() and is_licensed(tenant_id))
      with check (auth_role() = ''tenant_owner'' and tenant_id = auth_tenant() and is_licensed(tenant_id))', t, t);
  end loop;
end $$;

-- Cliente: ve so o que e dele
create policy clients_self on clients for select using (user_id = auth.uid());
create policy loans_self on loans for select using (client_id = my_client_id());
create policy inst_self on installments for select using (loan_id in (select id from loans where client_id = my_client_id()));
create policy req_self_sel on loan_requests for select using (client_id = my_client_id());
create policy req_self_ins on loan_requests for insert
  with check (client_id = my_client_id() and tenant_id = auth_tenant() and status = 'pending' and is_licensed(tenant_id));
create policy ctr_self_sel on contracts for select using (loan_id in (select id from loans where client_id = my_client_id()));
create policy ctr_self_ins on contracts for insert
  with check (tenant_id = auth_tenant() and loan_id in (select id from loans where client_id = my_client_id() and status = 'awaiting_release'));
create policy doc_self_sel on client_documents for select using (client_id = my_client_id());
create policy doc_self_ins on client_documents for insert with check (client_id = my_client_id() and tenant_id = auth_tenant());
create policy doc_self_upd on client_documents for update using (client_id = my_client_id());

-- Cadastro do licenciado: cria empresa em teste de 7 dias; voce ativa a licenca depois
create function register_tenant(p_name text, p_slug text) returns uuid
language plpgsql security definer set search_path = public as $$
declare tid uuid;
begin
  if auth.uid() is null then raise exception 'Faca login primeiro'; end if;
  if exists (select 1 from profiles where id = auth.uid()) then raise exception 'Conta ja vinculada'; end if;
  insert into tenants(name, slug) values (p_name, lower(p_slug)) returning id into tid;
  insert into profiles(id, role, tenant_id, full_name) values (auth.uid(), 'tenant_owner', tid, p_name);
  return tid;
end $$;

-- Cadastro do cliente: entra pelo link da empresa (slug). Se o licenciado ja cadastrou o CPF, vincula com o codigo de convite
create function register_client(p_slug text, p_name text, p_cpf text, p_phone text, p_code text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare t tenants; cid uuid;
begin
  if auth.uid() is null then raise exception 'Faca login primeiro'; end if;
  if exists (select 1 from profiles where id = auth.uid()) then raise exception 'Conta ja vinculada'; end if;
  select * into t from tenants where slug = lower(p_slug);
  if not found or not is_licensed(t.id) then raise exception 'Empresa indisponivel'; end if;
  select id into cid from clients
    where tenant_id = t.id and cpf = p_cpf and user_id is null and invite_code is not null and invite_code = p_code;
  if cid is not null then
    update clients set user_id = auth.uid() where id = cid;
  else
    if (select count(*) from clients where tenant_id = t.id) >= t.max_clients then raise exception 'Limite de clientes da licenca'; end if;
    insert into clients(tenant_id, user_id, name, cpf, phone) values (t.id, auth.uid(), p_name, p_cpf, p_phone) returning id into cid;
  end if;
  insert into profiles(id, role, tenant_id, full_name) values (auth.uid(), 'client', t.id, p_name);
  return cid;
end $$;

-- Licenciado edita so os dados do credor (nao mexe na licenca)
create function update_creditor(p_doc text, p_rg text, p_address text, p_forum text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth_role() <> 'tenant_owner' then raise exception 'Sem permissao'; end if;
  update tenants set creditor_doc = p_doc, creditor_rg = p_rg, creditor_address = p_address, forum = p_forum where id = auth_tenant();
end $$;

-- Armazenamento privado de documentos: pasta = <tenant_id>/<client_id>/arquivo
insert into storage.buckets(id, name, public) values ('documents', 'documents', false) on conflict do nothing;

create policy doc_staff on storage.objects for all to authenticated
  using (bucket_id = 'documents' and auth_role() = 'tenant_owner' and (storage.foldername(name))[1] = auth_tenant()::text)
  with check (bucket_id = 'documents' and auth_role() = 'tenant_owner' and (storage.foldername(name))[1] = auth_tenant()::text);
create policy doc_client_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth_tenant()::text and (storage.foldername(name))[2] = my_client_id()::text);
create policy doc_client_sel on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth_tenant()::text and (storage.foldername(name))[2] = my_client_id()::text);

-- DEPOIS de criar sua conta em Authentication > Users, rode (troque o e-mail) para virar super admin:
-- insert into profiles(id, role, full_name)
--   select id, 'super_admin', 'Administrador' from auth.users where email = 'SEU_EMAIL@exemplo.com'
--   on conflict (id) do update set role = 'super_admin';
