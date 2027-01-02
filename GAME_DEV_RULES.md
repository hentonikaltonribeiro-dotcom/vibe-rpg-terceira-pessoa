# GAME_DEV_RULES — Lobo Branco

Guia técnico enxuto para qualquer desenvolvedor ou IA (`[gemini]`, `[claude]`, `[gpt]`, `[henton]`) manter consistência, performance e estabilidade no **Lobo Branco** (ex-Andarilho 3D).

## 1. Stack e Restrições Obrigatórias
- **Engine 3D:** Three.js **r128** (NÃO usar APIs exclusivas de versões r155+/r186 como `SRGBColorSpace` ou intensidades PBR modernas sem adaptação).
- **Desktop:** Electron **35.7.5** + `electron-builder` + `electron-updater`.
- **100% Offline:** todos os scripts, fontes, bibliotecas (`libs/`), modelos (`.glb`) e áudios devem ser locais (exceto sinalização/TURN multiplayer).
- **Zero exposição de segredos:** nunca commitar tokens do GitHub (`GH_TOKEN`).
- **Idioma da UI:** Português (BR). Usar **"Joystick"** (não "Gamepad") em textos voltados ao jogador.

## 2. Iluminação, Materiais e Sombras (Three.js r128)
- **Cor e Tone Mapping:**
  - `renderer.outputEncoding = T.sRGBEncoding;`
  - `renderer.toneMapping = T.ACESFilmicToneMapping;`
  - `renderer.toneMappingExposure = 0.92;`
- **Contraste (Key-to-Fill ~2,3:1):**
  - `sun` (`DirectionalLight`, quente `0xfff1d6`): `1.18` de dia / `0.48` à noite (`updateDayNight`).
  - `hemi` (`HemisphereLight`, céu `0xdbeafe`, solo `0x4d4637`): `0.52` de dia / `0.24` à noite.
  - `rimLight` (`DirectionalLight`, sem sombra, `0xcbd5e1`): `0.34` de dia / `0.28` à noite, oposta ao sol, para destacar silhuetas à noite sem custo extra de shadow map.
- **Sombras:**
  - `renderer.shadowMap.type = T.PCFSoftShadowMap;`
  - `sun.shadow.bias = -0.0004;`, `normalBias = 0.032;`, `radius = 2.0;`
  - Área ortográfica: `left/bottom: -36`, `right/top: 36`, `near: 1`, `far: 100`.
- **Performance:** manter apenas **1 luz com `castShadow = true`** (`sun`). `PointLight` com sombra renderiza cubemap 6× e derruba FPS.

## 3. Game Feel e Combate
- **Hitstop:** `pl.hitstop = Math.max(pl.hitstop || 0, heavy ? 0.062 : 0.036)` em acertos de espada (PvE e PvP).
- **Screen-shake:** calibrar por peso (`0.22` crítico PvE, `0.20` crítico PvP, `0.13` pesado/combo/estocada, `0.06` leve).
- **Áudio (`playHitSound`):** manter variação aleatória de pitch (`0.90 + Math.random() * 0.22`) para evitar repetição em combos rápidos.
- **PvP entre ilhas:** sempre usar coordenadas transformadas de mundo (`r.g.position`), **não** coordenadas locais da ilha (`r.tx/r.ty/r.tz`), em detecção de colisão, `pop()` e VFX.

## 4. Multiplayer, TURN e PvP
- **PeerJS + TURN:** usar `mpBuildPeerCfg()` com `MP_DEFAULT_ICE_SERVERS` e `MP_BUILTIN_TURN_SERVERS` (Metered Open Relay em `80`/`443` UDP/TCP/TLS para atravessar NAT simétrico/CGNAT).
- **Lobby PvP:**
  - Cópia de código sempre via `copyTextReliable()` (com fallback `execCommand('copy')` para `file://` no Electron).
  - Não-hosts usam botão **Pronto** (`pvpReady`); Host inicia para todos via `pvpStartGame` + `pvpLaunchMatchLocal()`.
- **Isolamento de estado PvP:** `mpApplyWorld()` deve **ignorar** `mp.mode === 'pvp'` para não sobrescrever `phase`, `day`, castelo, portão, cristal ou `def` de outras ilhas.
- **Sino / Início da noite:**
  - `_mpHumanIds()` no Host deve considerar apenas peers **conectados** (`mp.conns.has(pid)`) e nunca bots/desconectados.
  - Em `conn.on('close')`, limpar `window.bellReadySet` e reavaliar `_bellCheckStart()`.
- **Pacotes de dano PvP (`hitPl`):** o Host deve processar (se for o alvo) ou repassar `d` ao cliente alvo (`mp.conns.get(d.to)`).

## 5. Joystick (`js/gamepad.js`) e UI
- Ocultar cursor do mouse (`html.gp-mode`) enquanto o Joystick estiver ativo; restaurar ao mover o mouse (> 2px) ou pressionar tecla/clique.
- Manter navegação espacial 2D com wrap-around (`findSpatialNext()`).
- Garantir que `B`/`Start`/`Select`/`Esc` fechem apenas o modal do topo (ex.: `#gp-select-modal`), sem fechar o menu de configurações atrás.

## 6. Checklist Antes de Commit / Release
1. **Sintaxe JS de `index.html`:**
   ```bash
   node -e "const fs=require('fs'),vm=require('vm');const h=fs.readFileSync('index.html','utf8');const m=[...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].filter(x=>!x[0].includes('src='));m.forEach((x,i)=>{new vm.Script(x[1],{filename:'inline_'+i+'.js'})});console.log('SYNTAX_OK scripts:',m.length)"
   ```
2. **Versão sincronizada nos 3 lugares (OBRIGATÓRIO para `electron-updater`):**
   - `package.json` (`"version": "X.Y.Z"`)
   - `index.html` (`<div id="ver">vX.Y.Z ...</div>`)
   - `CHANGELOG.md` (nova linha no topo da tabela)
3. **Smoke test manual rápido:**
   - Menu abre sem erros no console e resolução selecionada aplica corretamente.
   - Iluminação dia/noite legível (silhuetas visíveis à noite, sem estouro de branco de dia).
   - PvP: abrir lobby, copiar código, jogador não-host marca Pronto, Host inicia para todos.
   - PvP: tocar o sino em ambos os lados inicia a contagem de 5s e abre escolha Atacar/Defender.
   - PvP: golpear jogador remoto aplica dano, `hitstop`, som e *shake*.
4. **Fluxo Git oficial:**
   - Commit descritivo na `teste-gemini`.
   - Merge `--no-ff` na `main` (`Release vX.Y.Z`).
   - Tag anotada `vX.Y.Z` na `main` (dispara `.github/workflows/release.yml` para gerar `.exe`, `.blockmap` e `latest.yml`).
   - **Sempre realinhar** `teste-gemini` com `main` (`git checkout teste-gemini && git merge main`).
   - Push via terminal do VS Code: `git push origin main teste-gemini --tags`.
