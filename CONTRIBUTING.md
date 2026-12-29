# Como contribuir

Este projeto é feito em conjunto por pessoas e por IAs (Claude, GPT e Grok). Estas regras mantêm tudo organizado e permitem comparar o trabalho de cada um.

## Regras gerais

1. **Uma branch por ideia ou por IA.** Nunca altere a `main` diretamente. Exemplos: `teste-claude`, `teste-gpt`, `teste-grok`, `magias`, `inimigos-novos`.
2. **Parta sempre da `main` atualizada** e mude uma coisa de cada vez.
3. **Não quebre o que já existe.** Antes de enviar, rode a lista de testes rápidos abaixo.
4. **Mantenha o código legível.** Nomes claros em português, comentários curtos explicando o porquê, e números de equilíbrio (dano, vida, tempos) em constantes fáceis de achar.
5. **Tudo é original.** Personagens, nomes, modelos, mapas e sons devem ser criados para este jogo. Não copie personagens, visuais ou fases de outros jogos.
6. **Os modelos 3D são feitos por código** (sem arquivos externos), para o jogo continuar em um só `index.html`. Se um dia mudar isso, combine antes.
7. **Mensagens de commit** curtas e no formato: `área: o que mudou` (ex.: `inimigos: arqueiro com flechas`).

## Fluxo de trabalho

```
git checkout main
git pull
git checkout -b nome-da-branch
# ...mudanças...
git add .
git commit -m "área: o que mudou"
git push -u origin nome-da-branch
```

Depois abra um **Pull Request** no GitHub descrevendo: o que mudou, como testar e se algo do jogo existente foi alterado.

## Testes rápidos (obrigatórios antes de enviar)

- [ ] A página abre e o console do navegador (F12) não mostra erros.
- [ ] Andar, correr, pular e rolar funcionam e gastam a estamina certa (pulo 10, rolar 25, correr só no chão).
- [ ] O combo de 3 golpes acerta goblins e bonecos de treino.
- [ ] Defender bloqueia golpes pela frente e o aparo (primeiros 0,25 s) atordoa o inimigo.
- [ ] Subir de nível, gastar pontos no painel (U ou Tab) e recarregar a página mantém o progresso.
- [ ] Morrer mostra a tela "Você caiu" e R reinicia sem travar.
- [ ] Esc solta o mouse e pausa o jogo, e clicar volta.

## Teste comparativo entre IAs

Para comparar o trabalho de cada IA de forma justa:

1. Todas partem do mesmo `index.html` da `main`.
2. Todas recebem **exatamente o mesmo prompt**, sem dicas diferentes.
3. Cada uma trabalha na própria branch (`teste-claude`, `teste-gpt`, `teste-grok`).
4. Quem joga dá nota de 0 a 5 em cada critério.

### Prompt sugerido (inimigo arqueiro)

> Este é um RPG 3D em terceira pessoa em um único `index.html` com three.js. Adicione um **inimigo arqueiro** que fica a distância, foge se o jogador chegar perto e atira flechas. A flecha causa 12 de dano, pode ser **bloqueada e aparada** pelo jogador e dá 40 XP ao morrer. Ele precisa de um modelo 3D próprio feito por código, animação de arco, barra de vida e um aviso visual antes de atirar. Não quebre nenhuma mecânica existente. Entregue o arquivo completo.

### Tabela de notas (0 a 5)

| Critério | Claude | GPT | Grok |
|---|---|---|---|
| Abre e roda sem erro no console | | | |
| Não quebrou o que já existia | | | |
| O arqueiro age direito: mira, foge, atira | | | |
| Bloqueio e aparo funcionam com a flecha | | | |
| Visual e animação do modelo | | | |
| Equilíbrio, nem trivial nem injusto | | | |
| Código organizado e fácil de entender | | | |
| Correções pedidas até funcionar | | | |
| **Total** | | | |

Guarde as tabelas preenchidas em `testes/` (por exemplo `testes/2026-12-arqueiro.md`) para acompanhar a evolução.

## Revisão

- O Pull Request só entra na `main` depois de passar nos testes rápidos.
- Se duas branches mexerem no mesmo trecho, escolham juntos qual ideia fica ou combinem as duas em uma nova branch.
- Em caso de dúvida sobre equilíbrio do jogo, vale a opinião de quem jogou.

## Como identificar quem mexeu em quê

Toda mudança precisa deixar cinco marcas. Assim dá para saber sempre quem fez o quê, mesmo depois de semanas.

1. **Etiqueta no commit.** A mensagem começa com `[gemini]`, `[claude]`, `[gpt]`, `[grok]` ou `[henton]`.
   ```
   git commit -m "[claude] inimigos: arqueiro com flechas" -m "Co-authored-by: Claude <noreply@anthropic.com>"
   ```
2. **Branch com o nome da IA** quando for teste comparativo (`teste-gemini`, `teste-claude`, `teste-gpt`, `teste-grok`).
3. **Linha no `CHANGELOG.md`** com data, quem, branch, versão do `.exe` e o que mudou.
4. **Etiqueta de versão no jogo.** Uma frase pequena no canto da tela, como `v0.01 · [gemini] atributos P e inventario I · 2026-12-22`, para saber qual versão você está jogando. Quem alterar o jogo atualiza essa frase (procure por `id="ver"` no `index.html`).
5. **Versionamento obrigatório do `.exe`.** Começando em `0.01`, toda nova atualização que gerar um `.exe` deve incrementar o número (`0.01` → `0.02` → `0.03`...) e atualizar o nome do arquivo gerado:
   - No `package.json`: `"version"` em SemVer (`"0.0.1"`, `"0.0.2"`, `"0.0.3"`...) e `"build.portable.artifactName"` (`"Andarilho 3D v0.01.exe"`, `"Andarilho 3D v0.02.exe"`...).
   - No `index.html`: incluir `v0.XX` no `id="ver"`.
   - No `CHANGELOG.md`: citar a versão correspondente (`v0.01`, `v0.02`, ...).

Consultar o histórico:
```
git log --oneline --grep="^\[claude\]"     # só o que o Claude fez
git log --oneline --grep="^\[gpt\]"        # só o que o GPT fez
git log --oneline --format="%h %s" -20      # os últimos 20 commits com a etiqueta
```

## Regra de entrega para as IAs

Toda IA que alterar o jogo deve entregar, **sempre**:
1. O **arquivo `index.html` completo** (para baixar, ou em um único bloco de código sem trechos omitidos como `...`).
2. Um **resumo curto** do que mudou, com a lista de funções alteradas.
3. A **versão do `.exe` incrementada** (`package.json`, `id="ver"` e nome do arquivo `Andarilho 3D v0.XX.exe`).
4. A linha pronta para o `CHANGELOG.md` e a mensagem de commit já com a etiqueta.

Se uma IA só consegue mostrar trechos, peça o arquivo completo em um único bloco de código e confira o que mudou com `git diff` antes de fazer o commit.

## Instalador permanente, auto-update e regra de Release (somente `main`)

A partir da **`v0.13`**, o jogo usa **instalador Windows (`nsis`)** com **`electron-updater`** e **GitHub Releases** (repositório público).

- **Nas branches das IAs (`teste-gemini`, `teste-gpt`, `teste-claude`, `teste-grok`):**
  - Teste sempre localmente no VS Code com `npm start` (não sobrescreve o jogo instalado no PC e não dispara atualização automática).
  - **Não** altere `appId` nem `productName` para tentar sobrescrever o instalador oficial sem combinar antes.
  - **Não** crie tags `v*` nem publique Releases em branches de teste.
- **Publicação oficial (somente após validar e fazer merge na `main`):**
  1. Atualize `"version"` no `package.json` (ex.: `0.13.0` → `0.14.0`), `id="ver"` no `index.html` e o `CHANGELOG.md`.
  2. Com a `main` atualizada, crie e envie a tag correspondente:
     ```bash
     git checkout main
     git pull
     git tag v0.14.0
     git push origin v0.14.0
     ```
  3. O workflow `.github/workflows/release.yml` valida automaticamente se o commit pertence à `main`, compila o instalador `Lobo-Branco-Setup-${version}.exe` (mais `.blockmap` e `latest.yml`) e publica na aba **Releases**.
  4. Quem já tem o jogo instalado recebe a atualização automaticamente pelo botão **Verificar atualização** (menu `Esc`) ou pelo aviso na tela (**Atualizar e reiniciar**), mantendo todos os saves intactos (`andarilho_*`, `altarDestroyed`).

## Nota técnica atual (para todas as IAs)

- **Nome/Identidade:** o jogo se chama **Lobo Branco** (`appId`: `com.lobobranco.app`, `productName`: `Lobo Branco`, `artifactName`: `Lobo-Branco-Setup-${version}.exe`). **Não** altere `localStorage` keys (`andarilho_*`, `altarDestroyed`) nem `window.andarilhoApp`.
- **100% offline / assets locais:** mantenha `three.min.js`, `GLTFLoader.js`, `libs/`, `models/` e `assets/` locais. Novos modelos 3D usam **Tripo Studio** (não Blender) e podem receber transferência de rig via `scripts/transfer-rig.js`.
- **Controles:** `E` é **exclusivo para interações** (Trono, Forja, Quartel, Mercado, Sino), com prompt flutuante `#interact-prompt` atualizado por frame (`updateInteractPrompt()`). A **Bola de Fogo** usa **`1`** (`Digit1`, migrada automaticamente no `loadCfg()` caso o `localStorage` ainda tenha `KeyE`).
- **Co-op (PeerJS):** Host autoritativo para `night`, `horde` (`E.mpId`), `world` e `defSync`; cliente envia `reqNight`, `defSync` e `hit` (`mpId`), recebendo `kill` individual (ouro/XP próprios por abate).
