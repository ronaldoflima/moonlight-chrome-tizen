# Saída para a Netflix no Tizen

Esta personalização mantém o diálogo de saída do Moonlight. Ao confirmar **Exit**, o aplicativo pede ao Tizen que abra `org.tizen.netflix-app` e aguarda ficar em segundo plano antes de encerrar. Se a abertura falhar ou a tela continuar visível por 12 segundos, o Moonlight mostra um aviso. O Samsung TV Plus permanece disponível.

## Reproduzir o pacote 1.2.2

O código atual do projeto e o arquivo publicado como 1.2.1 têm diferenças. Para reproduzir a variante instalada, baixe [Moonlight.wgt da versão 1.2.1](https://github.com/OneLiberty/moonlight-chrome-tizen/releases/download/v1.2.1/Moonlight.wgt) e use o PowerShell 7 na raiz do repositório.

```powershell
./tools/netflix.ps1 -InputWgt ./Moonlight.wgt -OutputWgt ./Moonlight-Netflix.wgt
```

O script confere o SHA-256 do original e cria um arquivo novo. Ele reaproveita o WebAssembly, aplica a função de saída de `wasm/platform/index.js`, ajusta o manifesto e remove as assinaturas antigas. Use o Apps2Samsung para assinar com seu próprio certificado Partner e instalar como atualização. Mantenha uma cópia do original e evite desinstalar o aplicativo se quiser preservar os dados locais. Atualizações oficiais podem substituir a personalização.

## Validar

Com Node.js 20 ou mais recente, execute `node --test tests/netflix.cjs`. Os testes simulam a API do Tizen. Na TV, confira se cancelar mantém o Moonlight aberto e se confirmar abre a Netflix. O evento de visibilidade indica que o Moonlight saiu do primeiro plano, sem identificar o aplicativo que o substituiu.

A configuração de monitores virtuais e os atalhos de desktop pertencem ao Sunshine no Windows e não fazem parte deste projeto.
