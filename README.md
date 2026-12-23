# AppForge

AppForge é um configurador visual para transformar um site ou arquivos de projeto em uma especificação de aplicativo.

## Arquitetura independente

O frontend continua estático e não depende de servidor próprio ou de uma plataforma de hospedagem específica. O Firebase foi integrado como uma dependência opcional do aplicativo. A inicialização do SDK usa apenas a configuração pública do app Web; nenhuma chave privada, service account ou credencial administrativa está no código.

Sem usuário autenticado, o AppForge continua usando o `localStorage` do navegador e restaura o último rascunho ao reabrir. Ao salvar com uma conta autenticada, o projeto é criado ou atualizado no Firestore e aparece em `/dashboard`; o painel permite buscar, abrir, duplicar e excluir os projetos da própria conta. A seleção de arquivos e branding é preservada na sessão e, com login, enviada ao Firebase Storage junto dos metadados privados. As funções do Firebase só fazem requisições quando forem chamadas por uma funcionalidade autenticada. O acesso em nuvem depende de habilitar Authentication e publicar regras de segurança no Firebase Console.

## Rodar localmente

```bash
pnpm install
pnpm dev
```

Para gerar os arquivos estáticos:

```bash
pnpm build
pnpm preview
```

O diretório `dist/` contém a versão que pode ser hospedada em qualquer servidor estático, CDN ou serviço de sua escolha.

## Aplicativo Android

O AppForge também possui um projeto Android nativo baseado em Capacitor, com o mesmo frontend React e a mesma integração Firebase. A identidade Android é `br.com.devsouza.appforge`; o projeto fica em `android/` e pode ser aberto no Android Studio.

```bash
pnpm android:sync   # compila o frontend e sincroniza os assets no Android
pnpm android:open   # abre o projeto no Android Studio
pnpm android:run    # instala/executa em um dispositivo ou emulador configurado
```

Para gerar um APK ou AAB de release, use o Android Studio ou o Gradle em uma máquina com Android SDK configurado. O repositório não inclui keystore nem credenciais de assinatura. O login, Firestore, Storage e a geração ZIP continuam sendo executados pelo aplicativo usando o Firebase configurado no frontend.

### Build assinado pelo GitHub Actions

O workflow `Build APK assinado` em `.github/workflows/build-apk.yml` prepara um APK de produção do AppForge no GitHub Actions. Ele exige estes Secrets no repositório, que ficam fora do Firebase: `ANDROID_KEYSTORE_BASE64`, `ANDROID_STORE_PASSWORD`, `ANDROID_KEY_ALIAS` e `ANDROID_KEY_PASSWORD`. A keystore é decodificada apenas durante o job e apagada junto com o ambiente temporário. O workflow publica o APK como artefato por 14 dias.

Esse workflow compila o aplicativo configurado com nome, pacote, URL, versão, orientação e opções de experiência. A entrada por arquivos importados, ícone e splash ainda não é enviada ao APK.

Na interface, **Gerar APK** envia a configuração ao Worker serverless (a variável pública `VITE_ANDROID_BUILD_API_URL` pode substituir a URL padrão). O Worker injeta o token GitHub apenas no servidor e dispara o workflow. Se a chamada automática falhar, o AppForge exibe o erro retornado e oferece abrir o workflow manualmente com um JSON dos valores atuais. O código e as instruções do Worker estão em `serverless/github-dispatch-worker/`.

### Site no GitHub Pages

O workflow independente `Deploy AppForge to GitHub Pages` (`.github/workflows/deploy-pages.yml`) compila o frontend para o subcaminho `/appforge/`, publica o artefato estático e cria um fallback `404.html` para as rotas da SPA. Ele não altera nem substitui `Build APK assinado`. Em uma conta pessoal, Pages a partir de um repositório privado exige GitHub Pro; o site publicado continua público. Para login Firebase, adicione `carnoblox.github.io` aos domínios autorizados do Firebase Authentication.

## Estrutura Firebase preparada

- `client/src/lib/firebase.ts`: inicialização do app, Auth, Firestore e Storage.
- `client/src/lib/firebaseRepository.ts`: criar, buscar, listar, atualizar e excluir projetos, além de enviar assets por usuário.
- `client/src/pages/Dashboard.tsx`: painel autenticado de gerenciamento dos aplicativos salvos.
- `client/src/lib/projectTypes.ts`: formato compartilhado da configuração do aplicativo.
- O botão **Gerar aplicativo** cria um pacote ZIP local com manifesto, wrapper HTML, arquivos selecionados e service worker/offline quando configurados; a geração não depende de backend.
- A prévia pode ser expandida e possui navegação demonstrável derivada da configuração, sem afirmar que conteúdo fictício veio da URL.
- Coleção sugerida: `users/{uid}/projects/{projectId}`.
- Caminho sugerido para arquivos: `users/{uid}/assets/{assetId}-{fileName}`.

Antes de ativar sincronização, habilite um provedor em Authentication e publique regras que exijam `request.auth.uid == userId` tanto no Firestore quanto no Storage. A configuração pública do Firebase não substitui essas regras.
