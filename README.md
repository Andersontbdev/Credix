# Credix

Sistema de gestão de empréstimos, vendido por licença. Três tipos de acesso:

- **Administrador geral (você):** cria, ativa, renova e suspende licenças.
- **Licenciado:** quem comprou a licença. Cadastra clientes, cria empréstimos, libera, cobra.
- **Cliente:** cria conta pelo link do licenciado, envia documentos, assina o contrato, solicita e acompanha empréstimos.

## O que tem nesta pasta

| Arquivo | Para quê |
|---|---|
| `index.html` | O aplicativo (versão de demonstração, dados no navegador) |
| `supabase/schema.sql` | Banco de dados completo com segurança por empresa |

## Status

- **Pronto:** banco de dados multiempresa, regras de segurança, armazenamento privado de documentos, controle de licença.
- **Próxima etapa:** ligar o aplicativo ao banco (login, painel do administrador geral, cadastro de licenciado e de cliente). **Hoje o `index.html` ainda guarda tudo no navegador. Não use com clientes reais até essa etapa ficar pronta.**

## Passo 1: Supabase (banco de dados)

1. Entre em supabase.com e crie um projeto novo. Anote a senha do banco.
2. Menu **SQL Editor** > **New query**. Cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Menu **Authentication** > **Users** > **Add user**. Crie sua conta com seu e-mail e senha.
4. Volte ao **SQL Editor** e rode o bloco comentado no fim do `schema.sql` (tire os `--` e troque o e-mail pelo seu). Isso transforma você em administrador geral.
5. Menu **Project Settings** > **API**. Guarde o **Project URL** e a chave **anon public**.
   - A chave `anon` pode ir no aplicativo.
   - **Nunca** coloque a chave `service_role` no GitHub nem no aplicativo.

## Passo 2: GitHub (guardar o código)

1. Entre em github.com e clique em **New repository**.
2. Nome: `credix`. Marque **Private**. Clique em **Create repository**.
3. Clique em **uploading an existing file**, arraste o conteúdo desta pasta e clique em **Commit changes**.

## Passo 3: Vercel (colocar no ar)

1. Entre em vercel.com com sua conta do GitHub.
2. **Add New** > **Project** > escolha o repositório `credix` > **Deploy**.
3. A Vercel dá um endereço público. Depois você liga seu domínio próprio.

## Como funciona a venda de licenças

1. O licenciado cria a conta e entra em **teste de 7 dias**.
2. Ele paga (por enquanto Pix ou boleto fora do sistema).
3. Você abre a tabela `tenants` no Supabase e muda `status` para `active` e `license_expires_at` para a nova data. No painel do administrador geral (próxima etapa) isso vira um botão.
4. Licença vencida ou suspensa: o licenciado e os clientes dele perdem o acesso aos dados automaticamente. Os dados ficam guardados.
5. Cada licenciado tem um link próprio de cadastro de clientes, baseado no `slug` da empresa dele.
6. O limite de clientes de cada plano fica em `max_clients`.

## Cuidados antes de vender

- **Lei:** juros acima dos limites legais podem configurar usura. Deixe a taxa configurável e converse com um advogado.
- **LGPD:** o sistema guarda CPF, RG, selfie e localização. Precisa de termos de uso, política de privacidade e consentimento do cliente.
- **Contrato:** o texto é um modelo. Um advogado deve revisar.
- **Cobrança automática** (Pix, cartão, boleto recorrente) pode ser ligada depois com Asaas, Mercado Pago ou Stripe.
