// =====================================================================
// Lobo Branco — Island Context & Multi-Island Manager (Fase 1)
// Permite que cada uma das 4 ilhas (PvE e PvP) tenha seu próprio estado,
// física (obst, plats, rails), castelo, defesas, entidades e coordenadas
// locais ↔ globais, sem depender de singletons fixos em (0, 0, 0).
// =====================================================================
(function (global) {
 'use strict';

 function createTransform(originX, originZ, rotY) {
  const ox = +originX || 0;
  const oz = +originZ || 0;
  const ry = +rotY || 0;
  const cosR = Math.cos(ry);
  const sinR = Math.sin(ry);
  return {
   originX: ox,
   originZ: oz,
   rotY: ry,
   cosR,
   sinR,
   // Converte ponto LOCAL da ilha → ponto GLOBAL no mundo Three.js
   localToWorld(lx, lz) {
    return {
     x: ox + lx * cosR + lz * sinR,
     z: oz - lx * sinR + lz * cosR
    };
   },
   // Converte ponto GLOBAL do mundo → ponto LOCAL da ilha
   worldToLocal(wx, wz) {
    const dx = wx - ox;
    const dz = wz - oz;
    return {
     x: dx * cosR - dz * sinR,
     z: dx * sinR + dz * cosR
    };
   },
   // Converte direção/velocidade LOCAL → GLOBAL
   localDirToWorld(dx, dz) {
    return {
     x: dx * cosR + dz * sinR,
     z: -dx * sinR + dz * cosR
    };
   },
   // Converte direção/velocidade GLOBAL → LOCAL
   worldDirToLocal(dx, dz) {
    return {
     x: dx * cosR - dz * sinR,
     z: dx * sinR + dz * cosR
    };
   },
   localYawToWorld(ly) { return ly + ry; },
   worldYawToLocal(wy) { return wy - ry; }
  };
 }

 function createDefaultDef() {
  return {
   wall: 1,
   gate: 1,
   bal: 0,
   gun: 0,
   forge: 0,
   mine: 0,
   guard: 0,
   oil: 0,
   spikes: 0,
   gateSpec: '',
   balSpec: '',
   forgeElem: 'none'
  };
 }

 function createIslandInstance(opts) {
  const cfg = opts || {};
  const tf = createTransform(cfg.originX || 0, cfg.originZ || 0, cfg.rotY || 0);
  const radius = typeof cfg.radius === 'number' ? cfg.radius : 56;
  return {
   id: String(cfg.id || 'home'),
   ownerId: String(cfg.ownerId || cfg.id || 'local'),
   isHome: !!cfg.isHome,
   factionId: String(cfg.factionId || 'lobo'),
   radius,
   // Transformação espacial (origin + rotY)
   originX: tf.originX,
   originZ: tf.originZ,
   rotY: tf.rotY,
   cosR: tf.cosR,
   sinR: tf.sinR,
   localToWorld: tf.localToWorld,
   worldToLocal: tf.worldToLocal,
   localDirToWorld: tf.localDirToWorld,
   worldDirToLocal: tf.worldDirToLocal,
   localYawToWorld: tf.localYawToWorld,
   worldYawToLocal: tf.worldYawToLocal,
   // Física isolada por ilha (colisores em coordenadas LOCAIS da ilha)
   physics: {
    obst: Array.isArray(cfg.obst) ? cfg.obst : [],
    plats: Array.isArray(cfg.plats) ? cfg.plats : [],
    rails: Array.isArray(cfg.rails) ? cfg.rails : [],
    gatePlat: cfg.gatePlat || null,
    crystalObst: cfg.crystalObst || null,
    altarObst: cfg.altarObst || null
   },
   // Estado do castelo/defesas (foco total no portão e cristal)
   castle: {
    def: cfg.def || createDefaultDef(),
    gateHp: typeof cfg.gateHp === 'number' ? cfg.gateHp : 200,
    gateMax: typeof cfg.gateMax === 'number' ? cfg.gateMax : 200,
    crystalHp: typeof cfg.crystalHp === 'number' ? cfg.crystalHp : 300,
    crystalMax: typeof cfg.crystalMax === 'number' ? cfg.crystalMax : 300,
    gateOpen: true,
    oilBurnT: 0,
    spikeT: 0
   },
   // Entidades vivas desta ilha (separadas por ilha para rodar todas em paralelo)
   entities: {
    enemies: Array.isArray(cfg.enemies) ? cfg.enemies : [],
    arrows: Array.isArray(cfg.arrows) ? cfg.arrows : [],
    espells: Array.isArray(cfg.espells) ? cfg.espells : [],
    bolts: Array.isArray(cfg.bolts) ? cfg.bolts : [],
    waves: Array.isArray(cfg.waves) ? cfg.waves : [],
    ballistas: Array.isArray(cfg.ballistas) ? cfg.ballistas : [],
    allyGuards: Array.isArray(cfg.allyGuards) ? cfg.allyGuards : [],
    ownerHero: null,
    aiHero: null
   },
   // Estado do ciclo de combate desta ilha (Fase 1 da simulação simultânea)
   combat: {
    active: false,
    nightDone: false,
    result: '',
    focused: !!cfg.isHome
   },
   // Estações interativas locais da ilha (Forja, Quartel, Mercado, Sino)
   stations: cfg.stations || {
    forge: { x: -12, z: (typeof cfg.cz === 'number' ? cfg.cz : -50) + 2, r: 4.6 },
    mine: { x: 12, z: (typeof cfg.cz === 'number' ? cfg.cz : -50) + 2, r: 4.6 },
    barracks: { x: -11, z: (typeof cfg.cz === 'number' ? cfg.cz : -50) - 8, r: 4.8 },
    bell: { x: typeof cfg.bellX === 'number' ? cfg.bellX : 9.2, z: typeof cfg.bellZ === 'number' ? cfg.bellZ : 31.8, r: 6.2 }
   },
   // Cooldowns independentes das 2 balestras desta ilha (para disparo real nas 4 ilhas)
   ballistaState: Array.isArray(cfg.ballistaState) ? cfg.ballistaState : [
    { cd: 0.4, gunCd: 0.2 },
    { cd: 0.9, gunCd: 0.5 }
   ],
   // Referências Three.js específicas da ilha
   gfx: {
    rootGrp: cfg.rootGrp || null,
    gateGrp: cfg.gateGrp || null,
    crystalGrp: cfg.crystalGrp || null,
    wallUpg: Array.isArray(cfg.wallUpg) ? cfg.wallUpg : [],
    gateUpg: Array.isArray(cfg.gateUpg) ? cfg.gateUpg : [],
    forgeGrp: cfg.forgeGrp || null,
    mineGrp: cfg.mineGrp || null,
    barracksGrp: cfg.barracksGrp || null,
    oilPool: cfg.oilPool || null,
    spikeTrap: cfg.spikeTrap || null,
    decoGrp: null,
    beam: null,
    clothMats: null
   },
   // Atualiza origem/rotação se a ilha for reposicionada
   setTransform(ox, oz, ry) {
    const ntf = createTransform(ox, oz, ry);
    this.originX = ntf.originX;
    this.originZ = ntf.originZ;
    this.rotY = ntf.rotY;
    this.cosR = ntf.cosR;
    this.sinR = ntf.sinR;
    this.localToWorld = ntf.localToWorld;
    this.worldToLocal = ntf.worldToLocal;
    this.localDirToWorld = ntf.localDirToWorld;
    this.worldDirToLocal = ntf.worldDirToLocal;
    this.localYawToWorld = ntf.localYawToWorld;
    this.worldYawToLocal = ntf.worldYawToLocal;
   },
   distSqToWorld(wx, wz) {
    const dx = wx - this.originX;
    const dz = wz - this.originZ;
    return dx * dx + dz * dz;
   },
   containsWorldPoint(wx, wz, extraRadius) {
    const r = this.radius + (+extraRadius || 0);
    return this.distSqToWorld(wx, wz) <= r * r;
   }
  };
 }

 const registry = new Map();
 let homeIsland = null;

 const Islands = {
  create: createIslandInstance,
  createTransform,
  register(inst) {
   if (!inst || !inst.id) return null;
   registry.set(inst.id, inst);
   if (inst.isHome || !homeIsland) homeIsland = inst;
   return inst;
  },
  unregister(id) {
   if (homeIsland && homeIsland.id === id) homeIsland = null;
   return registry.delete(id);
  },
  get(id) {
   return registry.get(String(id)) || null;
  },
  all() {
   return Array.from(registry.values());
  },
  clearRemote() {
   for (const [k, v] of Array.from(registry.entries())) {
    if (!v.isHome) registry.delete(k);
   }
  },
  getHome() {
   return homeIsland;
  },
  setHome(inst) {
   if (inst) {
    inst.isHome = true;
    registry.set(inst.id, inst);
    homeIsland = inst;
   }
   return homeIsland;
  },
  // Conecta a ilha principal (0,0,0) aos arrays globais existentes por referência
  // (zero quebra de compatibilidade durante a migração modular)
  bindHomeLegacy(refs) {
   const r = refs || {};
   const inst = createIslandInstance({
    id: 'home',
    ownerId: r.ownerId || 'local',
    isHome: true,
    factionId: r.factionId || 'lobo',
    originX: 0,
    originZ: 0,
    rotY: 0,
    obst: r.obst,
    plats: r.plats,
    rails: r.rails,
    gatePlat: r.gatePlat,
    crystalObst: r.crystalObst,
    altarObst: r.altarObst,
    def: r.def,
    gateHp: r.gateHp,
    gateMax: r.gateMax,
    crystalHp: r.crystalHp,
    crystalMax: r.crystalMax,
    enemies: r.enemies,
    arrows: r.arrows,
    espells: r.espells,
    bolts: r.bolts,
    waves: r.waves,
    ballistas: r.ballistas,
    allyGuards: r.allyGuards,
    gateGrp: r.gateGrp,
    crystalGrp: r.crystalGrp,
    wallUpg: r.wallUpg,
    gateUpg: r.gateUpg,
    forgeGrp: r.forgeGrp,
    mineGrp: r.mineGrp,
    barracksGrp: r.barracksGrp,
    oilPool: r.oilPool,
    spikeTrap: r.spikeTrap,
    cz: r.cz,
    bellX: r.bellX,
    bellZ: r.bellZ,
    stations: r.stations
   });
   return this.setHome(inst);
  },
  // Verifica se actorId é o anfitrião/dono da ilha (a ilha home sempre pertence ao jogador local)
  isOwner(inst, actorId) {
   if (!inst) return false;
   if (inst.isHome) return true;
   if (actorId === undefined || actorId === null || actorId === '') return false;
   return String(inst.ownerId) === String(actorId);
  },
  // Distância Euclidiana entre um ponto global (wx, wz) e uma coordenada local (lx, lz) da ilha
  localDist(inst, wx, wz, lx, lz) {
   if (!inst) return Infinity;
   const lc = inst.worldToLocal(wx, wz);
   return Math.hypot(lc.x - lx, lc.z - lz);
  },
  // Detecta se (wx, wz) está próximo de Forja, Quartel ou Mercado em uma ilha (restrito ao dono quando actorId é informado)
  findStationAt(wx, wz, actorId) {
   const isl = this.findClosest(wx, wz);
   if (!isl || !isl.stations) return null;
   if (actorId !== undefined && actorId !== null && !this.isOwner(isl, actorId)) return null;
   const st = isl.stations;
   const d = (isl.castle && isl.castle.def) || {};
   const lc = isl.worldToLocal(wx, wz);
   if (st.forge && (d.forge | 0) >= 1 && Math.hypot(lc.x - st.forge.x, lc.z - st.forge.z) <= (st.forge.r || 4.6)) {
    return { island: isl, key: 'forge', def: d };
   }
   if (st.barracks && (d.guard | 0) >= 1 && Math.hypot(lc.x - st.barracks.x, lc.z - st.barracks.z) <= (st.barracks.r || 4.8)) {
    return { island: isl, key: 'barracks', def: d };
   }
   if (st.mine && (d.mine | 0) >= 1 && Math.hypot(lc.x - st.mine.x, lc.z - st.mine.z) <= (st.mine.r || 4.6)) {
    return { island: isl, key: 'mine', def: d };
   }
   return null;
  },
  // Detecta se (wx, wz) está próximo do Sino do Portal (restrito ao dono quando actorId é informado)
  isNearBell(wx, wz, maxRadius, actorId) {
   const isl = this.findClosest(wx, wz);
   if (!isl || !isl.stations || !isl.stations.bell) return null;
   if (actorId !== undefined && actorId !== null && !this.isOwner(isl, actorId)) return null;
   const b = isl.stations.bell;
   const r = typeof maxRadius === 'number' ? maxRadius : (b.r || 6.2);
   const lc = isl.worldToLocal(wx, wz);
   const dist = Math.hypot(lc.x - b.x, lc.z - b.z);
   if (dist <= r) {
    return { island: isl, dist, worldPos: isl.localToWorld(b.x, b.z) };
   }
   return null;
  },
  // Retorna a ilha mais próxima de uma posição (wx, wz) no mundo
  findClosest(wx, wz) {
   let best = homeIsland;
   let bestD2 = best ? best.distSqToWorld(wx, wz) : Infinity;
   for (const inst of registry.values()) {
    const d2 = inst.distSqToWorld(wx, wz);
    if (d2 < bestD2) {
     bestD2 = d2;
     best = inst;
    }
   }
   return best;
  },
  // Retorna a ilha cuja física real está ativa para o ponto (wx, wz)
  islandAt(wx, wz, extraRadius) {
   let best = null;
   let bestD2 = Infinity;
   for (const inst of registry.values()) {
    if (inst.containsWorldPoint(wx, wz, extraRadius)) {
     const d2 = inst.distSqToWorld(wx, wz);
     if (d2 < bestD2) {
      bestD2 = d2;
      best = inst;
     }
    }
   }
   return best;
  },
  // Localiza a ilha pertencente a um ownerId (jogador local, peer ou bot)
  byOwner(ownerId) {
   if (ownerId === undefined || ownerId === null || ownerId === '') return null;
   const key = String(ownerId);
   for (const inst of registry.values()) {
    if (String(inst.ownerId) === key) return inst;
   }
   return null;
  },
  // Define qual ilha está no foco da câmera (LOD de partículas/barras DOM/áudio)
  setFocused(id) {
   const target = id ? String(id) : (homeIsland ? homeIsland.id : '');
   for (const inst of registry.values()) {
    if (!inst.combat) inst.combat = { active: false, nightDone: false, result: '', focused: false };
    inst.combat.focused = (inst.id === target || String(inst.ownerId) === target);
   }
   return this.getFocused();
  },
  getFocused() {
   for (const inst of registry.values()) {
    if (inst.combat && inst.combat.focused) return inst;
   }
   return homeIsland;
  },
  // Limpa entidades de combate de uma ilha sem afetar as demais
  clearCombatEntities(inst) {
   if (!inst || !inst.entities) return;
   const ent = inst.entities;
   const removeList = (arr) => {
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
     const obj = item && (item.g || item.m || item.mesh);
     if (obj && obj.parent) {
      try { obj.parent.remove(obj); } catch (e) {}
     }
     if (item && item.bar && item.bar.parentNode) {
      try { item.bar.parentNode.removeChild(item.bar); } catch (e) {}
     }
    }
    arr.length = 0;
   };
   removeList(ent.enemies);
   removeList(ent.arrows);
   removeList(ent.espells);
   removeList(ent.bolts);
   removeList(ent.waves);
   if (ent.aiHero && ent.aiHero.g && ent.aiHero.g.parent) {
    try { ent.aiHero.g.parent.remove(ent.aiHero.g); } catch (e) {}
   }
   ent.aiHero = null;
   if (inst.combat) {
    inst.combat.active = false;
    inst.combat.nightDone = false;
    inst.combat.result = '';
   }
  }
 };

 global.Islands = Islands;
 global.createIslandInstance = createIslandInstance;
})(typeof window !== 'undefined' ? window : globalThis);
