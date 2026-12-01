# Atlas para Android

Aplicativo React Native com Expo SDK 54. O APK abaixo requer Android 7 (API 24) ou mais recente e um processador ARM64 ou x86-64. O app usa a API dedicada do Atlas por HTTPS e guarda o token no Android Keystore via Expo SecureStore. O Android carrega os mesmos componentes, estilos e assets da interface web em um componente DOM do Expo. A sessão, o compartilhamento de convites e as requisições à API são integrados ao runtime nativo. Tanto o APK quanto o modo Expo Go carregam o código da branch.

## Fluxo de teste

1. Crie uma conta de treinador no app e gere um convite. Compartilhe pelo menu nativo do Android.
2. No app do aluno, abra o link `atlas://convite` em um APK ou cliente de desenvolvimento que registre esse esquema. Uma conta nova é vinculada no cadastro. Para uma conta existente, entre e confirme o aceite.
3. No perfil de aluno, salve os dias disponíveis. No perfil de treinador, atualize seus alunos e monte o treino. Adicione as prescrições, os dias disponíveis e os exercícios.
4. No aluno, atualize os treinos, abra uma prescrição e inicie a execução. Registre cada série e conclua a prescrição. Para interromper, use **Pausar e voltar** e retome depois.
5. Em **Conta**, alterne entre perfis já associados à conta ou saia do app.

O botão **Compartilhar convite** abre o menu de compartilhamento do Android com o link oficial. O fluxo também pode ser aberto no APK de teste por meio do comando de link nativo abaixo.

## Gerar o APK

Requer Node 20.19.4 ou posterior, JDK 17, Android SDK 36, Build Tools 35.0.0 e 36.0.0, NDK 27.1.12297006 e CMake 3.22.1. Configure `JAVA_HOME` e `ANDROID_HOME`.
O Gradle precisa alcançar o Maven Central, o repositório Google e `repo.reactnative.dev`, para onde o Maven redireciona os binários do React Native e do Hermes.

Comandos a partir de `atlas-front/mobile`:

```bash
npm ci
npm test
npm run prebuild:android -- --clean --no-install
(cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64)
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

O APK leva o bundle JavaScript e executa sem Metro. A compilação acima usa a assinatura de desenvolvimento do template Expo, adequada a testes. A distribuição exigirá chaves próprias, revisão de permissões e um processo de release.

## Testar com banco local

Suba o backend deste workspace com PostgreSQL local na porta 3000. De `atlas-front/mobile`, rode `node scripts/smoke-local.mjs` para testar a API com contas descartáveis. O script acessa apenas o backend local.

Para um APK destinado ao emulador Android, exporte `EXPO_PUBLIC_ATLAS_API_URL=http://10.0.2.2:3000/atlas-api` antes do prebuild e mantenha a variável durante o Gradle. Gere novamente o projeto Android com `--clean` ao alternar de alvo. O prebuild habilita HTTP somente nessa variante local e a configuração padrão usa a API HTTPS oficial.

Para validar a abertura do convite no emulador, substitua `CODIGO` pelo token do link de teste:

```bash
adb shell am start -a android.intent.action.VIEW -d 'atlas://convite?invite=CODIGO' com.atlas.treinos
```

O Android e o navegador usam a mesma navegação e os mesmos fluxos da interface compartilhada.

## Abrir pelo Expo Go no emulador

Com o emulador aberto e o Expo Go compatível com o SDK 54 instalado, rode na raiz do repositório:

```powershell
npm --prefix mobile ci
npm --prefix mobile run android:go -- --port 8086
```

Em outro terminal, encaminhe a porta e abra o bundle da branch no Expo Go:

```powershell
adb reverse tcp:8086 tcp:8086
adb shell am start -a android.intent.action.VIEW -d 'exp://127.0.0.1:8086' -p host.exp.exponent
```

Com o Metro aberto, alterações em `src/` e `mobile/src/` atualizam a interface no emulador ao salvar. Alterações de dependências ou de configuração nativa podem exigir reiniciar o Metro ou reconstruir o cliente. Para testar a abertura de `atlas://convite` pelo Android, use o APK ou o cliente de desenvolvimento.

## Desenvolvimento no Windows com Fast Refresh

Instale o Node, um JDK 17 e o Android Studio com Platform-Tools, Android Emulator e os componentes do SDK citados acima. Crie ou mantenha pelo menos um AVD no Device Manager. Na raiz de `atlas-front`, rode:

```powershell
npm --prefix mobile ci
npm run android:dev -- --list-avds
npm run android:dev -- --avd "NOME_EXATO_DO_AVD"
```

Sem `--avd`, o comando reaproveita o emulador aberto ou oferece as opções instaladas. Use o identificador exibido por `--list-avds` para escolher entre o Pixel 10 Pro e o Medium Phone API 35. Para fixar a seleção na sessão PowerShell, defina `$env:ATLAS_ANDROID_AVD` antes de executar o comando.

O SDK é procurado em `--sdk`, `ANDROID_HOME`, `ANDROID_SDK_ROOT`, `mobile/android/local.properties`, `LOCALAPPDATA` e no diretório do perfil do Windows. Quando `LOCALAPPDATA` aponta para uma sandbox, use `--sdk "C:\Users\SEU_USUARIO\AppData\Local\Android\Sdk"` ou configure `ANDROID_HOME`.

Na primeira execução, o comando gera e instala um APK **debug com Expo Development Client**, espera o Android ficar pronto e abre o Atlas via Metro. Nas execuções seguintes, ele reaproveita o cliente debug compatível com o projeto e o AVD. Mantenha o terminal aberto para usar Fast Refresh ao editar JS e JSX. No primeiro uso, o Expo pode mostrar a introdução do menu de desenvolvimento. Toque em **Continue** e volte ao Atlas. Use `Ctrl+C` para encerrar o Metro. Se a porta 8081 estiver ocupada, libere-a ou escolha outra com `--port`.

Mudanças no lockfile, nas configurações do app, nos ícones ou no projeto Android gerado levam a uma nova instalação. Para forçar esse processo, use `npm run android:dev -- --rebuild`. Se um plugin removido exigir regenerar o Android do zero, preserve suas alterações nativas locais antes de rodar `npm --prefix mobile run prebuild:android -- --clean`. O APK release distribuído para testes é um pacote independente do cliente de desenvolvimento.
