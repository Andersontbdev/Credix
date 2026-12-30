# Credix — pacote de atualização visual e fluxo de assinatura

## Arquivos

- `index.html` — interface premium responsiva, tema grafite/preto com dourado champagne.
- `credix.js` — integração Supabase e fluxo do cliente simplificado.
- `006_assinatura_e_onboarding.sql` — migração aditiva para guardar o conteúdo exato do contrato e metadados do signatário.
- `config.js`, `manifest.webmanifest`, `sw.js` e ícones — manter os arquivos atuais.

## O que mudou

1. Interface com identidade premium, melhor hierarquia, cards, tabelas, formulários e adaptação mobile.
2. Onboarding do cliente reduzido a documento com foto e selfie segurando o documento. Comprovante de endereço continua disponível para solicitação adicional, mas não bloqueia o fluxo padrão.
3. Assinatura exige confirmação explícita de leitura e concordância.
4. Novos contratos gravam snapshot do texto apresentado, versão do modelo e identificação da conta autenticada.
5. PDF e consulta do contrato assinado usam o snapshot armazenado, evitando reconstruir um contrato antigo com dados atuais.
6. Migração impede alteração posterior dos principais campos probatórios do snapshot.

## Implantação

1. Faça backup do projeto Supabase e do repositório antes de publicar.
2. Substitua o `index.html` e o `credix.js` pelos arquivos deste pacote.
3. No Supabase SQL Editor, execute `006_assinatura_e_onboarding.sql` uma vez, depois das migrações anteriores.
4. Preserve `config.js` com o Project URL e a chave `anon`/publishable. Nunca coloque `service_role` no frontend.
5. Publique os arquivos no mesmo diretório da aplicação e faça recarga forçada (Ctrl+F5). O service worker foi versionado para `credix-v2`, e os ícones WebP do pacote foram alinhados ao manifesto.
6. Teste com contas separadas de administrador geral, empresa e cliente, incluindo envio de fotos, assinatura, consulta e PDF.

## Pontos que ainda exigem configuração/teste no ambiente real

- A confirmação de e-mail é controlada pelo Supabase Auth. O frontend não deve contornar essa verificação; escolha a política de confirmação e os redirect URLs no painel Supabase.
- O fluxo de assinatura eletrônica e o modelo de contrato precisam de revisão jurídica antes de uso comercial. A assinatura desenhada e os registros técnicos são evidências, mas não equivalem automaticamente a uma assinatura qualificada ICP-Brasil.
- Defina aviso de privacidade, base legal, retenção e descarte de CPF, documento, selfie e localização conforme LGPD. Solicite localização apenas quando necessária e com informação clara.
- Revise as taxas, encargos, cobranças e contratos com advogado para garantir conformidade com as regras aplicáveis à modalidade e à atividade de crédito. O Credix deve ser usado somente para operações lícitas e transparentes.
- Faça testes de autorização RLS e Storage com usuários de empresas diferentes. Não use contas reais ou documentos reais durante testes iniciais.

## Limitação importante

Esta atualização não foi publicada no Supabase nem no GitHub/Vercel e não altera o banco remoto automaticamente. O SQL precisa ser executado no projeto correto e os arquivos precisam ser implantados no host. O comportamento real de Auth, RLS, Storage, câmera e assinatura deve ser validado no ambiente de homologação antes de produção.
