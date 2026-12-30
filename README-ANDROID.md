# Credix para Android — build automático de APK

Este pacote transforma o frontend web atual do Credix em um aplicativo Android instalável, usando Capacitor. O GitHub Actions compila o APK automaticamente; não é necessário instalar Android Studio no computador para obter o primeiro APK.

## O que está configurado

- Application ID: `com.torrescreditsolutions.credix` (não altere depois de distribuir a primeira versão).
- Nome do aplicativo: Credix.
- Interface web empacotada localmente no aplicativo.
- Integração existente com Supabase mantida via `config.js`.
- Build automático ao enviar alterações relevantes para `main` ou `master`, ou manualmente pelo GitHub Actions.
- APK de teste assinado com a chave debug criada pelo Gradle no runner do GitHub.

## Como gerar o APK no GitHub

1. Crie um repositório no GitHub, por exemplo `credix-android`.
2. Envie **todo o conteúdo desta pasta** para a raiz do repositório (incluindo `.github/workflows/android-apk.yml`).
3. Abra a aba **Actions** do repositório.
4. Se necessário, habilite workflows e selecione **Build Credix Android APK** → **Run workflow**.
5. Aguarde o job ficar verde.
6. Abra a execução concluída. Na seção **Artifacts**, baixe `Credix-Android-APK`.
7. Extraia o ZIP baixado pelo GitHub. Dentro estará `Credix-Android-debug.apk`.
8. Envie o APK ao aparelho Android. O usuário poderá autorizar a instalação para a origem usada (por exemplo, Chrome ou WhatsApp) nas configurações do Android.

## Atenção sobre assinatura e atualizações

O APK gerado nesta primeira configuração é um **debug APK**. Ele serve para testes e instalação direta, mas a chave debug do GitHub Actions pode mudar entre execuções. Portanto, não distribua builds sucessivos esperando que o Android os instale como atualização por cima da versão anterior.

Antes de uma distribuição ampla, configure uma chave de assinatura de release (keystore) e os GitHub Actions Secrets correspondentes. Guarde a keystore e a senha em local seguro, com backup. Todas as versões futuras precisam ser assinadas com a mesma chave e manter o mesmo `applicationId` para atualizar o app sem desinstalar.

## Observações técnicas

- O aplicativo continua usando o Supabase remoto e precisa de internet para autenticação e dados.
- A versão Android empacota a interface localmente; não é apenas um atalho do navegador.
- Câmera e seleção de arquivos dependem dos diálogos de arquivo/câmera do Android e das permissões do aparelho. Teste em aparelhos reais.
- Links externos, autenticação por e-mail e redirecionamentos do Supabase devem ser testados no Android antes da distribuição.
- O pacote não publica na Play Store; ele gera um APK para distribuição direta.
- Não contém chave `service_role` do Supabase.

## Arquivos principais

- `index.html`, `credix.js`, `config.js`: aplicação web atual.
- `capacitor.config.ts`: identidade e configuração nativa.
- `scripts/prepare-web.mjs`: prepara a pasta `www` usada pelo Capacitor.
- `.github/workflows/android-apk.yml`: pipeline de compilação e publicação do APK como artefato.
