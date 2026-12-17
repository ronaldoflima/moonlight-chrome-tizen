# Moonlight para Samsung Tizen · 1.2.3

**Versão modificada por [ronaldoflima](https://github.com/ronaldoflima) em 17 de dezembro de 2026.** Este fork de [OneLiberty/moonlight-chrome-tizen](https://github.com/OneLiberty/moonlight-chrome-tizen) é distribuído sob a [GNU GPL v3](LICENSE), sem garantia. Os créditos originais estão preservados abaixo.

## Controle da TV

| Comando | Durante a transmissão |
| --- | --- |
| Voltar, toque curto | Desconecta a TV e mostra a lista de aplicativos. O jogo continua no PC. |
| Play/Pause | Abre ou fecha o painel de atalhos. A transmissão continua. |
| Setas e OK no painel | Selecionam e executam a ação. Voltar fecha só o painel. |
| Botão vermelho | Desconecta a transmissão. |

O painel permite enviar Esc, Alt + Tab, Win + D e Win + F11 (alternar o modo Xbox em versões compatíveis do Windows). Ele mostra resolução, FPS e bitrate solicitados. São configurações da sessão, sem medição da rede.

Na lista de aplicativos, pressione Voltar para escolher outro PC. Na lista de PCs, Voltar abre a confirmação normal de saída. O Tizen pode forçar o encerramento quando se mantém Voltar pressionado. O aplicativo não escolhe o que a TV abre depois.

## Ajustes e recuperação

- Selecione português do Brasil, inglês ou espanhol na barra superior. A escolha de idioma recarrega o aplicativo. Algumas mensagens do módulo nativo permanecem em inglês.
- **Cabo** aplica o bitrate sugerido e desliga a sincronização de áudio e a regularização dos quadros. **Wi-Fi** liga ambas e usa cerca de 60% do bitrate sugerido. Em 1080p60 são 20 e 12 Mbps, respectivamente. **Manual** mantém os valores atuais para edição.
- Se a transmissão não se estabelecer em 30 segundos após o início do carregamento, o cliente tenta desconectar e retorna à seleção. Mudar para outro aplicativo da TV também pede a desconexão. Para retomar, selecione de novo a sessão no PC.

## Gerar a versão deste fork

Baixe o [Moonlight.wgt original 1.2.1](https://github.com/OneLiberty/moonlight-chrome-tizen/releases/download/v1.2.1/Moonlight.wgt). Na raiz deste repositório, com Node.js 20+ e PowerShell 7, execute

```powershell
node --test tests/remote.cjs
./tools/package.ps1 -InputWgt ./Moonlight.wgt -OutputWgt ./Moonlight-1.2.3.wgt
```

O script verifica o SHA-256, preserva o WebAssembly e os metadados de modo de jogo do pacote original e substitui a interface. O resultado precisa ser assinado para a sua TV. No Apps2Samsung, escolha o arquivo local e o mesmo certificado Partner da instalação anterior. A atualização usa o mesmo identificador. A opção de Wake-on-LAN só aparece quando o módulo nativo fornece essa função.

Os testes simulam o Tizen. Para validar na TV, teste abrir uma sessão, abrir e fechar o painel, voltar à lista, retomar a sessão e sair normalmente. Confira também a troca de idioma e os perfis após reiniciar.

## Créditos das melhorias

- Diego Galante, [idiomas](https://github.com/DiegoGalante/moonlight-chrome-tizen/commit/eaaf69ec403898d9af068c3c4a1c3400d9c11da0) e [perfis](https://github.com/DiegoGalante/moonlight-chrome-tizen/commit/fb577247ae5f11d43b3bd0094368842eae3ef22f), adaptados neste fork. A [recuperação de falhas](https://github.com/DiegoGalante/moonlight-chrome-tizen/commit/7b76a3c1e8a6afde9dd0b16fa807cdc574b37e64) inspirou o tratamento de conexão.
- [Brightcraft, Moonlight Tizen 2.0.0](https://github.com/brightcraft/moonlight-tizen/releases/tag/v2.0.0), referência para o painel Play/Pause.

## Documentação original do OneLiberty

Os links de download e as imagens Docker abaixo se referem ao projeto original. Para gerar a variante deste fork, siga os passos acima.

<p align=left>
	<a href="https://discord.gg/zHafSd3bTw">
		<img src="https://discordapp.com/api/guilds/1196915612522393651/widget.png?style=banner2" alt="Discord Banner 2"/> 
	</a>
</p>

## **About**

[Moonlight for Tizen](https://moonlight-stream.org) is an open-source client for NVIDIA GameStream and [Sunshine](https://github.com/LizardByte/Sunshine). It enables streaming games from a powerful desktop to Samsung Smart TVs running Tizen OS 5.5 or higher. For more details, setup guides, or troubleshooting, visit the [Moonlight wiki](https://github.com/moonlight-stream/moonlight-docs/wiki).

### Note

As a non-developer with limited coding knowledge, I do my best to maintain the repository and address issues. If you encounter problems, please report them in the issue section. While I can't guarantee a solution, I will certainly investigate.

## **Getting Started**

To install Moonlight on your Samsung Smart TV, start by ensuring your setup meets the [Prerequisites](https://github.com/OneLiberty/moonlight-chrome-tizen#prerequisites) and follow the [Installation](https://github.com/OneLiberty/moonlight-chrome-tizen#installation) guide.

Make sure to enable **Enable Developer Mode on Samsung Smart TV**:

- Navigate to `Apps` panel, enter `12345` on the remote, turn on `Developer mode`, input your PC's IP, and restart the TV (by long pressing the power button).

## **Installation**

### **Using Samsung-Jellyfin-Installer (Recommended)**

The easiest way to install Moonlight on your Samsung TV is with the [Samsung-Jellyfin-Installer](https://github.com/Jellyfin2Samsung/Samsung-Jellyfin-Installer):

1. **Install the Installer:** Download and open the Samsung-Jellyfin-Installer on your PC.
2. **Sign in:** Most TVs require a Samsung account to install apps. If needed, [create one here](https://account.samsung.com/).
3. **Find Moonlight:** In the installer, go to **Release → Tizen Community**, then select **Moonlight.wgt** (or **Moonlight-NoGame.wgt** for [MrPhaze62](https://github.com/MrPhaze62)'s version).
4. **Connect your TV:** Your TV should appear in the installer. Select it and click **Download and Install**. Log in with your Samsung account if prompted.

> **Tip:** You can also use the **Custom WGT File** option to install a `.wgt` file from your computer if needed.

After installation, Moonlight will appear under `Recent Apps` on your Samsung Smart TV.

#

### **Using Docker (Advanced)**

#### **Prerequisites**

You'll need:

- Windows Subsystem for Linux (WSL 2) — [Installation Guide](https://learn.microsoft.com/en-us/windows/wsl/install-manual)
- Docker Desktop — [Installation Guide](https://docs.docker.com/desktop/)
  Ensure Docker Desktop is running and close any resource-intensive applications.

#### **Installation**

1. **Launch Docker Image**:
   - Run in Windows PowerShell:
     ```
     docker run -it --rm ghcr.io/oneliberty/moonlight-chrome-tizen:samsung_wasm
     ```
2. **Install the Application**:
   - Connect and install via Smart Development Bridge:
     ```
     sdb connect <YOUR_TV_IP>
     tizen install -n Moonlight.wgt
     exit
     ```
   - Replace `YOUR_TV_IP` with your TV's IP.

   > **Note**: If you have multiple TVs connected to SDB, you need to specify the target TV. Use the `-t <device_id>` option, where `<device_id>` is the ID shown in the last column of the output from the `sdb devices` command.

Moonlight should now be available under `Recent Apps` on your Samsung Smart TV.

#

### **Updating**

To update Moonlight:

1. Delete the existing app from your TV.
2. Follow the installation instructions to install the latest version.

## **Changelogs**

View changes and updates in the [CHANGELOG](https://github.com/oneliberty/moonlight-chrome-tizen/blob/samsung_wasm/CHANGELOG.md).

## **Contributing**

Contributions are welcome! Fork the repo, create pull requests, or open issues. If you find the project useful, consider giving it a star!

## **Credits**

- Moonlight for Chrome OS is developed and maintained by [Moonlight Developers](https://github.com/moonlight-stream/moonlight-chrome)
- Moonlight for Tizen is based on Chrome OS version which was then adapted and powered by [Samsung Developers](https://github.com/SamsungDForum/moonlight-chrome)
- Dockerfile have been readapted by [pablojrl123](https://github.com/pablojrl123/moonlight-tizen-docker)
- Thanks to [henry2fa](https://github.com/henryfa2) for the discord and more.
