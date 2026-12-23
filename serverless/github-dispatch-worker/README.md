# AppForge GitHub Dispatch Worker

Este Worker recebe apenas os parâmetros públicos do aplicativo e dispara o workflow `Build APK assinado` do repositório privado `Carnoblox/appforge`. O token GitHub fica somente no Secret `GITHUB_TOKEN` do Cloudflare; ele nunca é enviado ao frontend, ao Firebase ou ao APK.

## Configuração

1. Instale o Wrangler ou abra o Cloudflare Dashboard em **Workers & Pages**.
2. Crie um Worker a partir deste diretório.
3. Configure o Secret sem colocá-lo no código:

```bash
npx wrangler secret put GITHUB_TOKEN
```

4. Use um Fine-grained PAT do GitHub com acesso somente ao repositório `Carnoblox/appforge` e permissão **Actions: Read and write**. Não use um token com acesso amplo a todos os repositórios.
5. Publique o Worker:

```bash
npx wrangler deploy
```

6. Configure no build do AppForge a variável pública `VITE_ANDROID_BUILD_API_URL` com a URL HTTPS do Worker. Essa URL pode ser pública; o token não aparece nela.
7. Troque `ALLOWED_ORIGIN` no `wrangler.toml` pela origem HTTPS real do AppForge antes de produção.

O Worker aceita `POST` JSON com `version_name`, `app_name`, `package_name`, `source_url`, `orientation`, `fullscreen`, `cache`, `offline_page` e `primary_color`. Ele retorna `202` quando o GitHub aceita o disparo. O workflow continua usando os quatro Secrets da keystore já configurados no GitHub.
