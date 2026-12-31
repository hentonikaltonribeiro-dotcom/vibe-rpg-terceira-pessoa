# Arquitetura Multi-Ilha Simultânea — Lobo Branco

Este documento registra a implementação modular das 4 ilhas simultâneas em **Lobo Branco** (`js/island-context.js` + `index.html`), permitindo que o combate aconteça em paralelo com estado isolado por ilha, modelos 3D completos no modo espectador, controle de foco/LOD e sincronização P2P.

## Visão geral

| Fase | Status | O que foi implementado |
|---|---|---|
| **Fase 1** | Concluída | `js/island-context.js` com `entities.aiHero`, `combat: { active, nightDone, result, focused }`, `Islands.byOwner()`, `Islands.setFocused()`, `Islands.getFocused()` e `Islands.clearCombatEntities()`. |
| **Fase 2** | Concluída | `updateBolts(dt, ctx)`, `updateSpells(dt, ctx)`, `updateArrows(dt, ctx)` e `updateEnemy(E, dt, ctx)` parametrizados para aceitar o contexto da ilha (`ctx`), mantendo compatibilidade total com `Islands.bindHomeLegacy()`. |
| **Fase 3** | Concluída | Modelos 3D reais (`mpSpawnEnemyByType`, `attachGuardAsset` e `makeRemoteHero` com `hero.glb`) usados em `pvpMakeSimUnitMesh` / `pvpStartIslandSims`, com sincronização contínua de `gateHp`, `crystalHp` e `combat` em `Islands.byOwner(oid)`. |
| **Fase 4** | Concluída | Controle de foco da câmera via `pvpSyncFocusedIsland()` (chamado em `pvpCycleSpectate()` e `pvpMarkMyNightDone()`), suprimindo partículas/efeitos fora do foco (`_focused`) e preparando LOD por ilha. |
| **Fase 5** | Concluída | Broadcast autoritativo do Host (`pvpIslandSnap` a cada ~0,35s) e handler no cliente para manter `gateHp`, `crystalHp`, contagem `atk`/`def`, `done` e `res` sincronizados entre jogadores humanos. |
| **Fase 6** | Concluída | Câmera do espectador apontando diretamente para o portão/pátio real da ilha via `ig.localToWorld(0, 0, cz + hs * 0.7)`, ângulo frontal suave (`ArrowLeft`/`ArrowRight` livre) e documentação completa. |

## API de `js/island-context.js`

- `createIslandInstance(opts)` — cria uma ilha com transformação espacial (`originX`, `originZ`, `rotY`, `localToWorld`, `worldToLocal`), física local (`obst`, `plats`, `rails`), estado do castelo (`def`, `gateHp`, `crystalHp`, `gateOpen`), listas de entidades (`enemies`, `arrows`, `espells`, `bolts`, `waves`, `ballistas`, `allyGuards`, `ownerHero`, `aiHero`) e ciclo de combate (`combat: { active, nightDone, result, focused }`).
- `Islands.bindHomeLegacy(refs)` — conecta a ilha principal `(0, 0, 0)` por referência aos arrays globais existentes, garantindo zero quebra no PvE e na ilha local.
- `Islands.byOwner(ownerId)` — retorna a ilha pertencente ao jogador local, peer ou bot.
- `Islands.setFocused(id)` / `Islands.getFocused()` — marca e consulta qual ilha está no foco da câmera (sua ilha ou a ilha assistida no modo espectador).
- `Islands.clearCombatEntities(inst)` — remove malhas e barras DOM de uma ilha sem afetar as demais.

## Sincronização P2P (`pvpIslandSnap`)

Enviada pelo Host durante a noite PvP (a cada ~0,35s) para todos os clientes conectados:

```json
{
  "t": "pvpIslandSnap",
  "day": 1,
  "snaps": [
    {
      "id": "bot_1",
      "gateHp": 180,
      "crystalHp": 300,
      "atk": 4,
      "def": 3,
      "done": false,
      "res": ""
    }
  ]
}
```

O cliente atualiza tanto `pvp.islandSims.get(s.id)` quanto `Islands.byOwner(s.id)` e reflete os valores imediatamente no HUD do espectador.

## Modo espectador e nível do castelo

- **Cálculo de nível (`pvpIslandLevel(d)`):** todo castelo sem melhorias inicia em **Nv.1** (`1 + Math.max(0, (d.gate|0) - 1) + bal + gun + forge + mine + guard + oil + spikes`), ignorando `wall` (muralha não possui mais upgrade).
- **Exibição do próprio nível:** visível no `#dayhud` (`🏰 Castelo · Nv.X`), no título do modal `B` (`#def-title`) e na barra superior do PvP (`#pvp-hud`).
- **Câmera do espectador:** foca automaticamente em uma batalha ativa (`sim && !sim.done`) e permite alternar entre ilhas (`pvp-spec-prev` / `pvp-spec-next`) e girar o ângulo com `ArrowLeft` / `ArrowRight`.
