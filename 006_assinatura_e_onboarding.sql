-- CREDIX 006 — snapshot do contrato e evidências da assinatura
-- Executar DEPOIS de schema.sql e das migrações 002 a 005.
-- Migração aditiva: não apaga nem reescreve contratos já existentes.

alter table public.contracts
  add column if not exists contract_text text,
  add column if not exists contract_version text,
  add column if not exists signer_user_id uuid references auth.users(id) on delete set null,
  add column if not exists signer_name text;

comment on column public.contracts.contract_text is
  'Conteúdo exato apresentado ao signatário no momento da assinatura; snapshot histórico.';
comment on column public.contracts.contract_version is
  'Versão do modelo de contrato usada na assinatura.';
comment on column public.contracts.signer_user_id is
  'Conta autenticada que confirmou a assinatura.';
comment on column public.contracts.signer_name is
  'Nome do signatário apresentado no momento da assinatura.';

-- Não permitir que uma sessão autenticada altere o conteúdo probatório depois da assinatura.
create or replace function public.prevent_contract_evidence_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.contract_text is not null and (
       new.contract_text is distinct from old.contract_text
    or new.contract_version is distinct from old.contract_version
    or new.signer_user_id is distinct from old.signer_user_id
    or new.signer_name is distinct from old.signer_name
    or new.signature_path is distinct from old.signature_path
    or new.doc_hash is distinct from old.doc_hash
    or new.signed_at is distinct from old.signed_at
  ) then
    raise exception 'As evidências de assinatura são imutáveis.';
  end if;
  return new;
end;
$$;

drop trigger if exists contracts_evidence_immutable on public.contracts;
create trigger contracts_evidence_immutable
before update on public.contracts
for each row execute function public.prevent_contract_evidence_change();

-- Os contratos anteriores permanecem acessíveis; os novos passam a registrar snapshot/versionamento.
