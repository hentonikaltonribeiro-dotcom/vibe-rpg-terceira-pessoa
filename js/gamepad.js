// =====================================================================
// Lobo Branco — Suporte a Controle / Gamepad (Xbox, PlayStation, XInput)
// Módulo offline independente usando a API nativa navigator.getGamepads().
// Inclui navegação completa em menus/modais, troca automática de dicas
// (teclado ↔ controle) e configurações independentes de vibração/eixo Y.
// =====================================================================
(function (global) {
 'use strict';

 const DEADZONE = 0.16;
 const NAV_DEADZONE = 0.5;
 const TRIGGER_THR = 0.35;
 const CAM_SPEED = 2.4;
 const NAV_REPEAT = 0.22;

 const BOT_KB = 'WASD mover · Shift correr · Espaço pular · E interagir · 1 Bola de Fogo · T habilidades · P atributos · I inventário · B castelo · N noite · Esq/J atacar · Dir/K defender · Esc menu';
 const BOT_GP = 'L-Stick mover · L3 sprint · RT atacar · LT defender · X chute · A pular · B rolar · Y interagir (sino/forja) · RB giro · LB magias · Select Exército · D-Pad menus · Start pausa';

 const MENU_ORDER = [
  'gp-select-modal',
  'hub-menu',
  'mp-modal',
  'wiki-modal',
  'pvp-army-modal',
  'pvp-lobby-modal',
  'pvp-choice-modal',
  'card-modal',
  'forge-modal',
  'barracks-modal',
  'tree',
  'def',
  'inv',
  'up',
  'saves',
  'cfg',
  'pause',
  'end',
  'credits',
  'ov'
 ];

 let activeIndex = null;
 let connectedName = '';
 let prevBtns = [];
 let sprintToggle = false;
 let inputMode = 'kb';
 let moveVec = { x: 0, z: 0, mag: 0 };
 let lastRumble = 0;

 // Estado de navegação nos menus e modificador LB
 let focusedEl = null;
 let lastMenuId = '';
 let navCd = 0;
 let lbUsedCombo = false;

 global._inputMode = 'kb';

 function applyDeadzone(v, dz) {
  const a = Math.abs(v);
  if (a < dz) return 0;
  return Math.sign(v) * ((a - dz) / (1 - dz));
 }

 function getPad() {
  if (!navigator.getGamepads) return null;
  const pads = navigator.getGamepads();
  if (!pads) return null;
  if (activeIndex !== null && pads[activeIndex] && pads[activeIndex].connected) {
   return pads[activeIndex];
  }
  for (let i = 0; i < pads.length; i++) {
   if (pads[i] && pads[i].connected) {
    activeIndex = i;
    return pads[i];
   }
  }
  return null;
 }

 function btnDown(pad, i) {
  const b = pad.buttons && pad.buttons[i];
  if (!b) return false;
  return !!b.pressed || (typeof b.value === 'number' && b.value > TRIGGER_THR);
 }

 function justPressed(pad, i) {
  return btnDown(pad, i) && !prevBtns[i];
 }

 function justReleased(pad, i) {
  return !btnDown(pad, i) && !!prevBtns[i];
 }

 function dispatchSyntheticKey(code, type) {
  try {
   global.dispatchEvent(new KeyboardEvent(type || 'keydown', { code, key: code, bubbles: true }));
  } catch (e) {}
 }

 function rumble(durationMs, weak, strong) {
  if (global.cfg && global.cfg.gpVib === false) return;
  const pad = getPad();
  if (!pad || !pad.vibrationActuator || typeof pad.vibrationActuator.playEffect !== 'function') return;
  const now = performance.now();
  if (now - lastRumble < 70) return;
  lastRumble = now;
  try {
   pad.vibrationActuator.playEffect('dual-rumble', {
    startDelay: 0,
    duration: Math.max(40, Math.min(600, durationMs || 120)),
    weakMagnitude: Math.max(0, Math.min(1, weak === undefined ? 0.35 : weak)),
    strongMagnitude: Math.max(0, Math.min(1, strong === undefined ? 0.55 : strong))
   });
  } catch (e) {}
 }

 function shortName(raw) {
  if (!raw) return 'Controle';
  const clean = String(raw).replace(/\s*\(.*?\)\s*/g, ' ').trim();
  return clean.length > 34 ? clean.slice(0, 32) + '…' : (clean || 'Controle');
 }

 function updateStatusUi(text) {
  const el = global.document && global.document.getElementById('gp-status');
  if (el) el.textContent = text;
 }

 function notify(msg) {
  if (typeof global.showMsg === 'function') global.showMsg(msg);
 }

 function clearFocus() {
  if (focusedEl && focusedEl.classList) {
   focusedEl.classList.remove('gp-focus');
  }
  focusedEl = null;
 }

 function setFocus(el) {
  if (focusedEl === el) return;
  clearFocus();
  if (!el) return;
  focusedEl = el;
  if (el.classList) el.classList.add('gp-focus');
  try {
   el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  } catch (e) {}
 }

 function ensureCursorStyle() {
  const doc = global.document;
  if (!doc || !doc.head || doc.getElementById('gp-cursor-style')) return;
  const st = doc.createElement('style');
  st.id = 'gp-cursor-style';
  st.textContent = 'html.gp-mode, html.gp-mode * { cursor: none !important; }';
  doc.head.appendChild(st);
 }

 function setInputMode(mode) {
  const m = mode === 'gp' ? 'gp' : 'kb';
  if (inputMode === m && global._inputMode === m) return;
  inputMode = m;
  global._inputMode = m;
  if (m === 'kb') clearFocus();
  const doc = global.document;
  if (doc) {
   ensureCursorStyle();
   if (doc.documentElement) doc.documentElement.classList.toggle('gp-mode', m === 'gp');
   if (doc.body) doc.body.classList.toggle('gp-mode', m === 'gp');
   const armyBtn = doc.getElementById('pvp-army-open');
   if (armyBtn) armyBtn.textContent = m === 'gp' ? 'Exército (Select)' : 'Exército (G)';
   const specBtn = doc.getElementById('pvp-spec-next');
   if (specBtn) specBtn.textContent = m === 'gp' ? 'Espectar ▶ (Select)' : 'Espectar ▶ (Tab)';
  }
  if (typeof global.updateSkBar === 'function') global.updateSkBar();
 }

 function isVisible(el) {
  if (!el || el.hidden || el.disabled) return false;
  if (el.offsetParent === null) return false;
  const st = global.getComputedStyle(el);
  return st.display !== 'none' && st.visibility !== 'hidden' && st.opacity !== '0';
 }

 function getActiveMenu() {
  const doc = global.document;
  if (!doc) return null;
  for (const id of MENU_ORDER) {
   const el = doc.getElementById(id);
   if (!el || el.hidden) continue;
   const st = global.getComputedStyle(el);
   if (st.display === 'none' || st.visibility === 'hidden') continue;
   return el;
  }
  return null;
 }

 function getFocusables(container) {
  if (!container) return [];
  const raw = container.querySelectorAll('button, input:not([type="hidden"]), select, [data-sk], [data-act]');
  const out = [];
  for (const el of raw) {
   if (el.closest('[hidden]')) continue;
   if (!isVisible(el)) continue;
   if (!out.includes(el)) out.push(el);
  }
  return out;
 }

 function cycleTabs(container, dir) {
  if (!container) return false;
  const tabs = Array.from(container.querySelectorAll('.cfg-tab, .char-tab, .wiki-tab')).filter(isVisible);
  if (tabs.length < 2) return false;
  let idx = tabs.findIndex(t => t.classList.contains('act') || t.classList.contains('active'));
  if (idx < 0) idx = 0;
  const next = tabs[(idx + dir + tabs.length) % tabs.length];
  if (next) {
   next.click();
   // Move o foco para o primeiro controle visível da nova aba
   setTimeout(() => {
    const list = getFocusables(container);
    if (list.length) setFocus(list[0]);
   }, 20);
   return true;
  }
  return false;
 }

 function adjustRange(el, dir) {
  const step = parseFloat(el.step) || 0.1;
  const min = el.min !== '' ? parseFloat(el.min) : 0;
  const max = el.max !== '' ? parseFloat(el.max) : 100;
  const cur = parseFloat(el.value) || 0;
  const next = Math.max(min, Math.min(max, Math.round((cur + dir * step) * 100) / 100));
  if (next !== cur) {
   el.value = String(next);
   el.dispatchEvent(new Event('input', { bubbles: true }));
   el.dispatchEvent(new Event('change', { bubbles: true }));
  }
 }

 function findSpatialNext(list, cur, dir) {
  if (!cur || !list.length) return list[0] || null;
  const r0 = cur.getBoundingClientRect();
  const cx0 = r0.left + r0.width * 0.5;
  const cy0 = r0.top + r0.height * 0.5;
  let best = null;
  let bestScore = Infinity;
  for (const el of list) {
   if (el === cur) continue;
   const r = el.getBoundingClientRect();
   const cx = r.left + r.width * 0.5;
   const cy = r.top + r.height * 0.5;
   const dx = cx - cx0;
   const dy = cy - cy0;
   let primary = 0;
   let perp = 0;
   if (dir === 'up') {
    if (dy >= -4) continue;
    primary = -dy;
    perp = Math.abs(dx);
   } else if (dir === 'down') {
    if (dy <= 4) continue;
    primary = dy;
    perp = Math.abs(dx);
   } else if (dir === 'left') {
    if (dx >= -4) continue;
    primary = -dx;
    perp = Math.abs(dy);
   } else if (dir === 'right') {
    if (dx <= 4) continue;
    primary = dx;
    perp = Math.abs(dy);
   }
   const score = primary + perp * 2.5;
   if (score < bestScore) {
    bestScore = score;
    best = el;
   }
  }
  if (best) return best;
  // Wrap-around: ao chegar no limite (topo/base/esquerda/direita), salta para o extremo oposto
  let wrap = null;
  let wrapScore = Infinity;
  for (const el of list) {
   if (el === cur) continue;
   const r = el.getBoundingClientRect();
   const cx = r.left + r.width * 0.5;
   const cy = r.top + r.height * 0.5;
   const perp = (dir === 'up' || dir === 'down') ? Math.abs(cx - cx0) : Math.abs(cy - cy0);
   let primary = 0;
   if (dir === 'up') primary = -cy;       // mais de baixo (maior cy)
   else if (dir === 'down') primary = cy; // mais de cima (menor cy)
   else if (dir === 'left') primary = -cx;// mais da direita (maior cx)
   else if (dir === 'right') primary = cx;// mais da esquerda (menor cx)
   const score = primary + perp * 2.5;
   if (score < wrapScore) {
    wrapScore = score;
    wrap = el;
   }
  }
  return wrap;
 }

 let closeActiveSelectPicker = null;

 function openSelectPicker(sel) {
  const doc = global.document;
  if (!doc || !sel || !sel.options || !sel.options.length) return;
  const old = doc.getElementById('gp-select-modal');
  if (old) old.remove();
  const modal = doc.createElement('div');
  modal.id = 'gp-select-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:rgba(5,9,18,.76);backdrop-filter:blur(4px)';
  const box = doc.createElement('div');
  box.style.cssText = 'width:min(360px,90vw);max-height:72vh;overflow-y:auto;padding:16px 18px;border-radius:14px;background:#0f172a;border:1.5px solid rgba(251,191,36,.45);box-shadow:0 20px 55px rgba(0,0,0,.78);font-family:system-ui,sans-serif;display:flex;flex-direction:column;gap:7px';
  const title = doc.createElement('div');
  title.style.cssText = 'font:700 .95rem system-ui,sans-serif;color:#fde68a;text-align:center;margin-bottom:4px';
  const lblEl = sel.closest('label');
  const lblTxt = lblEl && lblEl.querySelector('span') ? lblEl.querySelector('span').textContent.trim() : 'Selecionar opção';
  title.textContent = lblTxt;
  box.appendChild(title);
  const closePicker = () => {
   if (closeActiveSelectPicker === closePicker) closeActiveSelectPicker = null;
   modal.remove();
   lastMenuId = '';
   setTimeout(() => setFocus(sel), 20);
  };
  closeActiveSelectPicker = closePicker;
  modal.onclick = (e) => { if (e.target === modal) closePicker(); };
  let activeBtn = null;
  Array.from(sel.options).forEach((opt, i) => {
   const b = doc.createElement('button');
   b.type = 'button';
   const isCur = i === sel.selectedIndex;
   b.textContent = (isCur ? '✓ ' : '') + opt.textContent;
   b.style.cssText = 'padding:9px 12px;border-radius:8px;border:1px solid ' + (isCur ? '#6bb6ff99' : 'rgba(255,255,255,.14)') + ';background:' + (isCur ? '#3b82f633' : 'rgba(255,255,255,.06)') + ';color:#f8fafc;font:600 .88rem system-ui,sans-serif;text-align:left;cursor:pointer';
   b.onclick = () => {
    sel.selectedIndex = i;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    closePicker();
   };
   box.appendChild(b);
   if (isCur) activeBtn = b;
  });
  const cancelBtn = doc.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.textContent = 'Cancelar';
  cancelBtn.style.cssText = 'margin-top:4px;padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#cbd5e1;font:700 .82rem system-ui,sans-serif;cursor:pointer';
  cancelBtn.onclick = closePicker;
  box.appendChild(cancelBtn);
  modal.appendChild(box);
  doc.body.appendChild(modal);
  lastMenuId = 'gp-select-modal';
  if (activeBtn) setFocus(activeBtn);
 }

 function updateMenuNav(pad, dt, menuEl) {
  const mId = menuEl.id || '';
  const list = getFocusables(menuEl);
  if (mId !== lastMenuId) {
   lastMenuId = mId;
   navCd = 0;
   if (list.length) setFocus(list[0]);
   else clearFocus();
  } else if (focusedEl && !list.includes(focusedEl)) {
   if (list.length) setFocus(list[0]);
   else clearFocus();
  }

  navCd = Math.max(0, navCd - dt);

  // LB (4) / RB (5): trocar abas em Configurações / Personagem / Wiki
  if (justPressed(pad, 4)) cycleTabs(menuEl, -1);
  if (justPressed(pad, 5)) cycleTabs(menuEl, 1);

  // D-Pad ou eixo dominante do analógico esquerdo para navegação 2D espacial real
  const sLx = pad.axes[0] || 0;
  const sLy = pad.axes[1] || 0;
  const stickDomY = Math.abs(sLy) >= Math.abs(sLx);
  const up = btnDown(pad, 12) || (stickDomY && sLy < -NAV_DEADZONE);
  const down = btnDown(pad, 13) || (stickDomY && sLy > NAV_DEADZONE);
  const left = btnDown(pad, 14) || (!stickDomY && sLx < -NAV_DEADZONE);
  const right = btnDown(pad, 15) || (!stickDomY && sLx > NAV_DEADZONE);

  const tapUp = justPressed(pad, 12);
  const tapDown = justPressed(pad, 13);
  const tapLeft = justPressed(pad, 14);
  const tapRight = justPressed(pad, 15);

  if (list.length && (tapUp || tapDown || tapLeft || tapRight || ((up || down || left || right) && navCd <= 0))) {
   navCd = NAV_REPEAT;
   let dir = '';
   if (tapUp || up) dir = 'up';
   else if (tapDown || down) dir = 'down';
   else if (tapLeft || left) dir = 'left';
   else if (tapRight || right) dir = 'right';

   // Se focado em slider, Esquerda/Direita ajusta o valor
   if ((dir === 'left' || dir === 'right') && focusedEl && focusedEl.tagName === 'INPUT' && focusedEl.type === 'range') {
    adjustRange(focusedEl, dir === 'right' ? 1 : -1);
   } else if (dir && focusedEl) {
    const nextEl = findSpatialNext(list, focusedEl, dir);
    if (nextEl) setFocus(nextEl);
   } else if (list.length) {
    setFocus(list[0]);
   }
  }

  // A / X (0): confirmar / abrir lista de opções (<select>) / alternar checkbox
  if (justPressed(pad, 0) && focusedEl) {
   if (focusedEl.tagName === 'SELECT') {
    openSelectPicker(focusedEl);
   } else if (focusedEl.tagName === 'INPUT' && focusedEl.type === 'checkbox') {
    focusedEl.checked = !focusedEl.checked;
    focusedEl.dispatchEvent(new Event('change', { bubbles: true }));
   } else {
    focusedEl.click();
   }
  }

  // B / Círculo (1): voltar / fechar modal (exceto no menu principal)
  if (justPressed(pad, 1) && mId !== 'ov') {
   if (mId === 'gp-select-modal' && closeActiveSelectPicker) {
    closeActiveSelectPicker();
   } else {
    dispatchSyntheticKey('Escape', 'keydown');
   }
  }
 }

 function bindEvents() {
  global.addEventListener('keydown', (e) => {
   if (e && e.isTrusted) setInputMode('kb');
   if (e && (e.code === 'Escape' || e.key === 'Escape') && closeActiveSelectPicker) {
    e.preventDefault();
    e.stopImmediatePropagation();
    closeActiveSelectPicker();
   }
  }, true);
  global.addEventListener('mousedown', (e) => {
   if (e && e.isTrusted) setInputMode('kb');
  }, true);
  global.addEventListener('mousemove', (e) => {
   if (e && e.isTrusted && (Math.abs(e.movementX || 0) > 2 || Math.abs(e.movementY || 0) > 2)) {
    setInputMode('kb');
   }
  }, true);
  global.addEventListener('gamepadconnected', (e) => {
   if (e && e.gamepad) {
    activeIndex = e.gamepad.index;
    connectedName = shortName(e.gamepad.id);
    prevBtns = [];
    const label = `🎮 Joystick conectado: ${connectedName}`;
    updateStatusUi(`Conectado: ${connectedName}`);
    notify(label);
   }
  });
  global.addEventListener('gamepaddisconnected', (e) => {
   if (e && e.gamepad && e.gamepad.index === activeIndex) {
    activeIndex = null;
    connectedName = '';
    prevBtns = [];
    sprintToggle = false;
    lbUsedCombo = false;
    moveVec.x = 0; moveVec.z = 0; moveVec.mag = 0;
    global._gpMove = null;
    clearFocus();
    setInputMode('kb');
    if (global.keys) {
     global.keys.Guard = false;
     global.keys.ShiftLeft = false;
    }
    updateStatusUi('Nenhum joystick conectado');
    notify('🎮 Joystick desconectado');
   }
  });
 }

 function update(dt, hooks) {
  const pad = getPad();
  if (!pad) {
   if (global._gpMove) global._gpMove = null;
   return false;
  }
  if (!connectedName) {
   connectedName = shortName(pad.id);
   updateStatusUi(`Conectado: ${connectedName}`);
  }

  // Detecta qualquer botão ou analógico ativo para alternar dicas automaticamente
  let anyGpInput = false;
  if (pad.buttons) {
   for (let i = 0; i < pad.buttons.length; i++) {
    if (btnDown(pad, i)) { anyGpInput = true; break; }
   }
  }
  if (!anyGpInput && pad.axes) {
   for (let i = 0; i < Math.min(4, pad.axes.length); i++) {
    if (Math.abs(pad.axes[i] || 0) >= DEADZONE) { anyGpInput = true; break; }
   }
  }
  if (anyGpInput) setInputMode('gp');

  const h = hooks || {};
  const isPlaying = !!(h.started && !h.menuOpen && !h.paused);
  const activeMenu = getActiveMenu();
  const inMenu = !isPlaying || !!h.hasModal || !!activeMenu;

  // Start / Options (9): Pausa ou fecha modal aberto
  if (justPressed(pad, 9)) {
   if (closeActiveSelectPicker) {
    closeActiveSelectPicker();
   } else {
    dispatchSyntheticKey('Escape', 'keydown');
   }
  }

  // Select / Share (8): Fecha lista de seleção, alterna espectador ou abre/fecha o Menu Único com todos os menus
  if (justPressed(pad, 8)) {
   if (closeActiveSelectPicker) {
    closeActiveSelectPicker();
   } else if (h.spectator && typeof global.pvpCycleSpectate === 'function') {
    global.pvpCycleSpectate(1);
   } else if (typeof global.toggleHubMenu === 'function') {
    global.toggleHubMenu();
   }
  }

  // Modo menu / modal: navegação completa por D-Pad, analógico, A, B e LB/RB
  if (inMenu) {
   moveVec.x = 0; moveVec.z = 0; moveVec.mag = 0;
   global._gpMove = null;
   if (activeMenu && inputMode === 'gp') {
    updateMenuNav(pad, dt, activeMenu);
   } else if (!activeMenu) {
    lastMenuId = '';
    clearFocus();
   }
   snapshotButtons(pad);
   return true;
  }

  lastMenuId = '';
  clearFocus();

  // Modificador LB / L1 (4): segurar para magias/atalhos extras; toque rápido lança Bola de Fogo
  const lbHeld = !h.spectator && btnDown(pad, 4);
  if (justPressed(pad, 4)) lbUsedCombo = false;

  // Espectador: LB/RB trocam de ilha assistida
  if (h.spectator && typeof global.pvpCycleSpectate === 'function') {
   if (justPressed(pad, 4)) global.pvpCycleSpectate(-1);
   if (justPressed(pad, 5)) global.pvpCycleSpectate(1);
  }

  // Analógico esquerdo: movimento 360° suave (estágios 1 e 2 controlados pela força do stick)
  const lx = applyDeadzone(pad.axes[0] || 0, DEADZONE);
  const ly = applyDeadzone(pad.axes[1] || 0, DEADZONE);
  const mag = Math.min(1, Math.hypot(lx, ly));
  moveVec.x = lx;
  moveVec.z = -ly;
  moveVec.mag = mag;
  global._gpMove = mag > 0 ? { x: lx, z: -ly, mag } : null;

  // L3 (10): segurar para corrida rápida / sprint (Shift)
  if (h.keys && inputMode === 'gp') {
   h.keys.ShiftLeft = btnDown(pad, 10) && mag > 0.25;
  }

  // Analógico direito: câmera (usa cfg.gpSens e cfg.gpInvY independentes do mouse)
  const rx = applyDeadzone(pad.axes[2] || 0, DEADZONE);
  const ry = applyDeadzone(pad.axes[3] || 0, DEADZONE);
  if ((rx !== 0 || ry !== 0) && typeof h.onCamera === 'function') {
   const sens = (global.cfg && typeof global.cfg.gpSens === 'number') ? global.cfg.gpSens : 1;
   const invY = (global.cfg && global.cfg.gpInvY) ? -1 : 1;
   h.onCamera(-rx * CAM_SPEED * sens * dt, ry * CAM_SPEED * 0.72 * sens * invY * dt);
  }

  // A / X (0): Pular (Space) — com LB: Investida Cortante
  if (justPressed(pad, 0)) {
   if (lbHeld) {
    lbUsedCombo = true;
    dispatchSyntheticKey('KeyC', 'keydown');
   } else if (h.isDead && typeof global.restart === 'function') {
    global.restart();
   } else if (h.onJump) {
    h.onJump();
   }
  }

  // B / Círculo (1): Rolar / Esquivar — com LB: Luz Restauradora
  if (justPressed(pad, 1)) {
   if (lbHeld) {
    lbUsedCombo = true;
    dispatchSyntheticKey('KeyH', 'keydown');
   } else if (typeof global.roll === 'function') {
    global.roll();
   }
  }

  // RT / R2 (7): único botão dedicado de Atacar / Combo / Carregar estocada
  if (justPressed(pad, 7) && typeof global.pressAttack === 'function') global.pressAttack();
  if (justReleased(pad, 7) && typeof global.releaseAttack === 'function') global.releaseAttack();

  // X / □ (2): Chute direto — com LB+X: Lança de Gelo
  if (justPressed(pad, 2)) {
   if (lbHeld) {
    lbUsedCombo = true;
    if (typeof global.cast === 'function') global.cast('frost');
   } else if (typeof global.kick === 'function') {
    global.kick();
   }
  }

  // LT / L2 (6): Defender / Aparar (segurar)
  if (h.keys) {
   const guardNow = btnDown(pad, 6);
   const guardPrev = !!prevBtns[6];
   if (guardNow) h.keys.Guard = true;
   else if (guardPrev) h.keys.Guard = false;
  }

  // Y / △ (3): Interagir (E — sino, trono, forja, quartel, mercado) — com LB: Onda de Fogo (sem conflito com KeyG)
  if (justPressed(pad, 3)) {
   if (lbHeld) {
    lbUsedCombo = true;
    if (typeof global.castNova === 'function') global.castNova();
   } else {
    dispatchSyntheticKey('KeyE', 'keydown');
    setTimeout(() => dispatchSyntheticKey('KeyE', 'keyup'), 40);
   }
  }

  // RB / R1 (5): Corte Giratório
  if (!h.spectator && justPressed(pad, 5)) {
   if (typeof global.hasSkill === 'function' && global.hasSkill('spin') && typeof global.spinSlash === 'function') {
    global.spinSlash();
   }
  }

  // Soltar LB sem ter usado combo: lança Bola de Fogo
  if (!h.spectator && justReleased(pad, 4) && !lbUsedCombo) {
   if (typeof global.cast === 'function') global.cast('fireball');
  }

  // R3 (11): Pulso do Cristal (Q)
  if (justPressed(pad, 11) && typeof global.triggerCrystalPulse === 'function') {
   global.triggerCrystalPulse();
  }

  snapshotButtons(pad);
  return true;
 }

 function snapshotButtons(pad) {
  prevBtns = [];
  if (!pad || !pad.buttons) return;
  for (let i = 0; i < pad.buttons.length; i++) {
   prevBtns[i] = btnDown(pad, i);
  }
 }

 bindEvents();

 global.GamepadInput = {
  update,
  rumble,
  setInputMode,
  getInputMode: () => inputMode,
  isConnected: () => !!getPad(),
  getName: () => connectedName,
  getMove: () => moveVec
 };
})(typeof window !== 'undefined' ? window : globalThis);
