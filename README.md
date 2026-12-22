# Credix

Sistema de gestão de empréstimos vendido por licença.

- **Administrador geral (você):** cria, ativa, renova e suspende licenças.
- **Licenciado:** cadastra clientes, cria empréstimos, libera, cobra.
- **Cliente:** cria conta pelo link da empresa, envia documentos, assina o contrato, solicita e acompanha empréstimos.

## Arquivos

| Arquivo | Para quê |
|---|---|
| `index.html` | Telas do sistema |
| `credix.js` | Login, licenças e ligação com o Supabase |
| `config.js` | **Você edita:** URL e chave do Supabase |
| `supabase/schema.sql` | Banco de dados (rode primeiro) |
| `supabase/002_upgrade.sql` | Painel de licenças e IP automático (rode depois) |

## Passo 1: Supabase

1. Crie um projeto novo em supabase.com.
2. **SQL Editor > New query:** cole `supabase/schema.sql` e clique **Run**. Depois cole `supabase/002_upgrade.sql` e clique **Run**.
3. **Authentication > Sign In / Providers > Email:** para testar, desligue **Confirm email**. Ligue de novo quando for vender.
4. **Authentication > URL Configuration:** em **Site URL**, cole o endereço do seu GitHub Pages.
5. **Project Settings > API:** copie o **Project URL** e a chave **anon public**.

## Passo 2: config.js

Abra `config.js` e troque os dois textos pelos dados do passo 1. Nunca use a chave `service_role`.

## Passo 3: virar administrador geral

1. **Authentication > Users > Add user > Create new user.** Marque **Auto Confirm User**. Use seu e-mail e uma senha forte.
2. No **SQL Editor**, rode (troque o e-mail):

```sql
insert into profiles(id, role, full_name)
select id, 'super_admin', 'Administrador' from auth.users where email = 'SEU_EMAIL@exemplo.com'
on conflict (id) do update set role = 'super_admin';
```

3. Abra o sistema e entre com esse e-mail. Aparece o painel de licenças.

## Passo 4: GitHub Pages

Suba para o repositório os arquivos `index.html`, `credix.js` e `config.js` (soltos na raiz). A pasta `supabase` também pode ir, para guardar os SQL.

## Passo 5: testar o fluxo completo

1. Na tela de login, **Quero usar o Credix na minha empresa**. Crie a conta com outro e-mail. Entra em teste de 7 dias.
2. Entre como administrador geral. A empresa aparece no painel. Teste **+30 dias** e **Suspender**.
3. Entre como a empresa. Em **Configurações**, copie o link dos clientes e preencha os dados do credor.
4. Cadastre um cliente com CPF. Toque em **Acesso** e copie o código de convite.
5. Abra o link da empresa em outra janela anônima, crie a conta de cliente com o mesmo CPF e o código.
6. Como cliente: envie os documentos e assine o contrato. Como empresa: libere o empréstimo.

## Como funciona a licença

Teste de 7 dias, depois você ativa no painel. Vencida ou suspensa, a empresa e os clientes dela perdem o acesso aos dados, que continuam guardados. O limite de clientes é por empresa.

## Cuidados antes de vender

- **Lei:** juros acima dos limites legais podem configurar usura. Converse com um advogado.
- **LGPD:** o sistema guarda CPF, RG, selfie e localização. Precisa de termos de uso, política de privacidade e consentimento.
- **Contrato:** o texto é um modelo e precisa de revisão jurídica.
- **Repositório:** para vender, use repositório privado e publique na Vercel.

## Se o link abrir direto no sistema, sem pedir login

Isso significa que o GitHub está mostrando a versão antiga (demonstração). A versão certa abre numa tela **Entrar** e tem o botão **Sair** no topo. Confira:

1. O repositório precisa ter na raiz **os 3 arquivos novos**: `index.html`, `credix.js` e `config.js`. O `index.html` antigo precisa ser substituído.
2. Espere 1 a 2 minutos e abra o link com **Ctrl + F5** (no celular, aba anônima).
3. Se continuar igual, apague o `index.html` do repositório e envie de novo o que está neste zip.
