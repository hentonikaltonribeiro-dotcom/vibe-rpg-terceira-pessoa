# Lobo Branco (ex-Andarilho 3D)

RPG de ação e defesa de castelo em terceira pessoa feito com **Three.js r128** + **Electron 35.7.5**, 100% offline (bibliotecas e modelos `.glb` locais).

## Como rodar no VS Code

Com o Node.js instalado, abra o terminal integrado na pasta do projeto:

```powershell
npm install
npm start       # testa em janela própria (Electron)
npm run build   # gera o instalador .exe na pasta dist/
```

## Controles principais

| Ação | Controle |
|---|---|
| Mover | `WASD` |
| Correr | `Shift` (gasta estamina no chão) |
| Pular | `Espaço` (10 de estamina) |
| Rolar / Esquiva | `Ctrl` |
| Atacar (combo de 4) | Botão esquerdo ou `J` |
| Defender / Aparar | Botão direito ou `K` |
| **Interagir** (Trono, Forja, Quartel, Mercado, Sino) | **`E`** (mostra indicador `[E]` na tela) |
| **Bola de Fogo** | **`1`** (também aciona o Sino à distância!) |
| Lança de Gelo | `R` |
| Corte Giratório | `F` |
| Investida | `C` |
| Onda de Fogo | `G` |
| Luz Restauradora | `H` |
| Pulso do Cristal / Reparo rápido / Bainha / Chute | `Q` / `X` / `Z` / `V` |
| Atributos / Habilidades / Inventário / Defesas | `P` / `T` / `I` / `B` |
| Iniciar Noite (atalho rápido) | `N` (ou tocar o Sino com `E` / qualquer ataque) |
| Câmera / Zoom / Menu | Mouse / Roda do mouse / `Esc` |

## Estado atual (pós-`v0.19.0`, em teste)

- **Identidade:** renomeado de *Andarilho 3D* para **Lobo Branco** (`assets/lobo-branco.ico` / `.png`, instalador `Lobo-Branco-Setup-${version}.exe`). Chaves antigas de `localStorage` (`andarilho_*`, `altarDestroyed`) são preservadas para manter os saves.
- **Multiplayer Co-op (WebRTC / PeerJS, até 4 jogadores):** modelo 3D remoto (`./models/hero.glb` + `AnimationMixer`), horda/castelo/defesas/abates compartilhados e ouro/XP individuais por abate.
- **Quartel & Soldados evolutivos:** modelos `models/assets/guard_t1.glb` e `guard_t2.glb` (rig transferido via `scripts/transfer-rig.js`), posicionados fora do portão, com vida própria, barra flutuante, queda/respawn (12s), regeneração diurna, ataque orgânico com lança e monstros próximos mirando neles.
- **Forja, Mercado & Bandeiras:** melhoria de itens `+0..+10` (`#forge-modal`), equipamento de soldados (`#barracks-modal`) e bandeiras animadas (`bldFlags`).
- **Sino & Portal:** colisão física (`altarObst`), acionamento por `E` ou qualquer ataque (`triggerBellByAttack`), efeito de invocação da horda (`spawnPortalSurge`) e **Dragão remodelado** (`makeDragon`).
- **Combate & VFX:** raycaster alinhado ao `#dot`, impactos elementais de gelo/fogo/dragão (`spawnMagicImpact`) e espada do herói alinhada à bainha esculpida do `hero.glb`.

## Estrutura

```text
index.html                  o jogo inteiro (HTML, CSS e JavaScript em um arquivo)
main.js / preload.js        processo Electron e auto-update (electron-updater)
three.min.js / GLTFLoader.js libraries Three.js r128 locais (offline)
libs/                       FastNoiseLite, MeshoptDecoder, Jolt Physics, Recast Navigation, PeerJS
models/                     modelos 3D locais (.glb do Tripo Studio) e assets/guard_t1..t2.glb
scripts/transfer-rig.js     transferência de rig/animações Mixamo entre GLBs
assets/                     ícones (lobo-branco.ico / lobo-branco.png)
.github/workflows/release.yml build e publicação do instalador Lobo-Branco-Setup-*.exe
package.json                versão, scripts e configuração do electron-builder
CHANGELOG.md                histórico detalhado por IA e versão
CONTRIBUTING.md             regras de colaboração entre pessoas e IAs
```
