// =====================================================================
// Lobo Branco — Wiki & Bestiário Offline (módulo independente)
// Abre pelo Menu Principal, Menu de Pausa ou tecla F1.
// =====================================================================
(function (global) {
 'use strict';

 const CSS = `
  #wiki-modal{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(4,8,16,.82);backdrop-filter:blur(6px);padding:18px;font-family:system-ui,-apple-system,sans-serif;color:#f1f5f9}
  #wiki-modal[hidden]{display:none!important}
  .wk-shell{width:min(920px,96vw);max-height:88vh;display:flex;flex-direction:column;border-radius:16px;background:linear-gradient(180deg,#0f172a,#090f1d);border:1px solid rgba(251,191,36,.32);box-shadow:0 24px 64px rgba(0,0,0,.78);overflow:hidden}
  .wk-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03)}
  .wk-head h2{margin:0;font-size:1.25rem;font-weight:900;background:linear-gradient(180deg,#fef3c7,#fbbf24);-webkit-background-clip:text;background-clip:text;color:transparent}
  .wk-close{border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#f8fafc;border-radius:9px;padding:7px 14px;font:700 13px system-ui,sans-serif;cursor:pointer}
  .wk-close:hover{background:rgba(239,68,68,.35);border-color:rgba(248,113,113,.55)}
  .wk-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:10px 20px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(0,0,0,.18)}
  .wk-tab{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#cbd5e1;border-radius:999px;padding:7px 14px;font:700 13px system-ui,sans-serif;cursor:pointer;transition:.12s}
  .wk-tab:hover{background:rgba(255,255,255,.13);color:#fff}
  .wk-tab.act{background:rgba(251,191,36,.2);border-color:#fbbf24;color:#fef3c7}
  .wk-body{padding:18px 20px;overflow-y:auto;line-height:1.5;font-size:14px}
  .wk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
  .wk-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.11);border-radius:12px;padding:12px 14px}
  .wk-card h4{margin:0 0 6px;font-size:.96rem;color:#fef3c7;display:flex;align-items:center;gap:6px}
  .wk-card p{margin:0;color:#cbd5e1;font-size:.86rem}
  .wk-card small{display:block;margin-top:6px;color:#94a3b8;font-size:.78rem}
  .wk-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.7rem;font-weight:800;margin-left:auto;letter-spacing:.03em}
  .wk-b-norm{background:#334155;color:#e2e8f0}
  .wk-b-elite{background:#1d4ed833;border:1px solid #60a5fa88;color:#93c5fd}
  .wk-b-boss{background:#991b1b55;border:1px solid #f87171aa;color:#fecaca}
  .wk-tbl{width:100%;border-collapse:collapse;font-size:.87rem}
  .wk-tbl th,.wk-tbl td{padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.08);text-align:left}
  .wk-tbl th{color:#fde68a;font-size:.8rem;text-transform:uppercase;letter-spacing:.05em}
  .wk-key{display:inline-block;padding:2px 7px;border-radius:6px;background:#1e293b;border:1px solid rgba(255,255,255,.22);color:#fef3c7;font:700 12px monospace}
  .wk-search{width:100%;margin-bottom:12px;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:#020617;color:#f8fafc;font:500 14px system-ui,sans-serif;outline:none}
  .wk-search:focus{border-color:#fbbf24}
  .wk-note{margin-top:12px;padding:10px 14px;border-radius:10px;background:rgba(56,189,248,.1);border:1px solid rgba(56,189,248,.32);color:#e0f2fe;font-size:.85rem}
  .wk-lead{margin:0 0 12px;color:#e2e8f0}
 `;

 const BESTIARY = [
  { name: 'Goblin', ic: '👺', tier: 'norm', since: 'Noite 1', role: 'Infantaria corpo a corpo', tip: 'Vem em grupo pelo portão. Fácil de interromper com combo rápido (Botão Esquerdo / J) ou Corte Giratório (F).' },
  { name: 'Goblin com Escudo', ic: '🛡️', tier: 'elite', since: 'Noite 2+', role: 'Tanque de linha de frente', tip: 'Segura dano frontal e avança até o portão. Use Chute (V), Investida (C) ou magias (1 / R) para quebrar o ritmo.' },
  { name: 'Goblin Espada Longa', ic: '🗡️', tier: 'elite', since: 'Noite 3+', role: 'Dano pesado corpo a corpo', tip: 'Tem alcance maior e golpe mais forte. Apare (Botão Direito / K) na hora do golpe para abrir contra-ataque.' },
  { name: 'Goblin Duas Espadas', ic: '⚔️', tier: 'elite', since: 'Noite 3+', role: 'Agressor veloz', tip: 'Ataca em sequência rápida. Role (Ctrl) para o lado ou controle a distância com Lança de Gelo (R).' },
  { name: 'Arqueiro', ic: '🏹', tier: 'norm', since: 'Noite 1+', role: 'Atirador à distância', tip: 'Mostra linha de mira e foge quando você chega perto. As flechas podem ser bloqueadas ou aparadas (K / Botão Direito).' },
  { name: 'Mago de Fogo', ic: '🔥', tier: 'elite', since: 'Noite 3+', role: 'Conjurador ofensivo', tip: 'Lança projéteis flamejantes de longe. Priorize abater rápido ou usar a Bola de Fogo / Investida para cortar o alcance.' },
  { name: 'Mago de Gelo', ic: '❄️', tier: 'elite', since: 'Noite 4+', role: 'Conjurador de controle', tip: 'Dispara ataques gélidos que atrapalham a mobilidade. Mantenha estamina para esquivar (Ctrl) ao cruzar o pátio.' },
  { name: 'Aranha Pequena', ic: '🕷️', tier: 'norm', since: 'Noite 2+', role: 'Enxame rápido', tip: 'Rápida e baixa, difícil de ignorar. Fosso de Óleo + Bola de Fogo (1) limpa enxames inteiros no portão.' },
  { name: 'Lobo Pequeno', ic: '🐺', tier: 'norm', since: 'Noite 2+', role: 'Caçador ágil', tip: 'Acompanha noites mais difíceis e cartas de risco. Espetos retráteis e soldados do Quartel seguram bem a entrada.' },
  { name: 'Dragão', ic: '🐉', tier: 'elite', since: 'Noite 5+', role: 'Unidade aérea de cerco', tip: 'Voa e cospe fogo no jogador e no Portão. Use magias (1 / R) e balestras (Nv.1+) para derrubar antes que queime o portão.' },
  { name: 'Lobo Gigante das Sombras', ic: '🌑', tier: 'boss', since: 'Noite 5 (Chefe)', role: 'Chefe ágil com bote e rugido', tip: 'Primeiro chefe! Espera o bote/mordida para aparar ou rolar (Ctrl), mantendo o foco no portão se ele avançar.' },
  { name: 'Aranha Articulada Gigante', ic: '🕸️', tier: 'boss', since: 'Noite 10 (Chefe)', role: 'Chefe resistente de médio alcance', tip: 'Segundo chefe! Traga poções/Luz Restauradora (H), armadilhas ativas no portão e mantenha os soldados do Quartel equipados.' },
  { name: 'Troll Gigante', ic: '👹', tier: 'boss', since: 'Noite 15 (Chefe Final)', role: 'Chefe final de cerco', tip: 'Derrube-o para concluir as 15 noites! Abuse de melhorias da Forja (+0..+10), especialização do Portão e Pulso do Cristal (Q).' }
 ];

 const CONTROLS = [
  ['WASD', 'Mover personagem'],
  ['Shift', 'Correr (gasta estamina)'],
  ['Espaço', 'Pular (10 de estamina)'],
  ['Ctrl', 'Rolar / Esquiva (invulnerabilidade curta)'],
  ['Clique Esq. / J', 'Atacar (combo de 4 golpes)'],
  ['Clique Dir. / K', 'Defender / Aparar (bloqueia e reflete flechas)'],
  ['E', 'Interagir (Trono, Forja, Quartel, Mercado, Sino)'],
  ['1', 'Bola de Fogo (também acende óleo e toca o Sino)'],
  ['R', 'Lança de Gelo'],
  ['F / C / G / H', 'Corte Giratório / Investida / Onda de Fogo / Luz Restauradora'],
  ['Q / X / Z / V', 'Pulso do Cristal / Reparar Portão / Bainha / Chute'],
  ['P / T / I / B', 'Atributos / Habilidades / Inventário / Defesas do Castelo'],
  ['N', 'Iniciar Noite (atalho rápido)'],
  ['F1', 'Abrir / fechar esta Wiki & Bestiário'],
  ['Esc', 'Pausa / fechar janela aberta'],
  ['F9', 'God Mode (teste livre com voo)']
 ];

 let curTab = 'basico';
 let query = '';

 function getFacsHtml() {
  const facs = (typeof PVP_FACTIONS !== 'undefined' && PVP_FACTIONS) ? PVP_FACTIONS : null;
  const order = (typeof PVP_FAC_ORDER !== 'undefined' && Array.isArray(PVP_FAC_ORDER)) ? PVP_FAC_ORDER : [];
  if (!facs || !order.length) {
   return '<p class="wk-lead">As 5 Escolas de Bruxo ficam disponíveis ao iniciar uma partida Solo ou no Lobby PvP.</p>';
  }
  return '<div class="wk-grid">' + order.map(k => {
   const f = facs[k]; if (!f) return '';
   return `<div class="wk-card" style="border-color:${f.col}88">
    <h4 style="color:${f.col}">${f.ic} ${f.name}</h4>
    <p>${f.short || 'Bônus exclusivo de escola, cristal, brasão, bandeiras e tapete real temáticos.'}</p>
    <small>Cor da facção e do cristal sincronizadas no castelo e nas ilhas do PvP.</small>
   </div>`;
  }).join('') + '</div>';
 }

 function renderBody() {
  const body = document.getElementById('wk-body');
  if (!body) return;
  if (curTab === 'basico') {
   body.innerHTML = `
    <p class="wk-lead"><b>Lobo Branco</b> é um RPG de ação e defesa de castelo em terceira pessoa (PvE Solo, Co-op e PvP até 4 jogadores/IAs).</p>
    <div class="wk-grid">
     <div class="wk-card"><h4>🎯 Objetivo</h4><p>Proteja o <b>Portão</b> e o <b>Cristal Mágico</b> no centro do pátio durante as invasões noturnas. Se o Cristal cair, a rodada reinicia.</p></div>
     <div class="wk-card"><h4>☀️ Dia &amp; 🌙 Noite</h4><p>De dia não há limite de tempo: melhore defesas (<b>B</b>), equipe itens (<b>I</b>), forje equipamentos ou sente no Trono (<b>E</b>). Para iniciar a noite, toque o Sino do Portal (<b>E</b> ou ataque / <b>N</b>).</p></div>
     <div class="wk-card"><h4>🚪 Foco no Portão</h4><p>As muralhas são arquitetura física e proteção visual — o dano de cerco, reparos (<b>X</b>) e upgrades ficam concentrados no <b>Portão</b> e nas armadilhas da entrada.</p></div>
     <div class="wk-card"><h4>🪑 Trono Real</h4><p>Você começa e sempre renasce sentado no Trono. Em qualquer ilha (PvE ou PvP), aproxime-se e aperte <b>E</b> para sentar ou levantar.</p></div>
     <div class="wk-card"><h4>⚔️ PvP &amp; 4 Ilhas Reais</h4><p>Cada jogador (ou IA) possui sua própria ilha com a mesma física e castelo. À noite, você escolhe <b>Atacar</b> outra ilha ou <b>Defender</b> a sua; ao morrer ou concluir, volta sentado ao trono no modo espectador.</p></div>
     <div class="wk-card"><h4>🎒 Inventário Inteligente</h4><p>Cada item mostra silhueta SVG por slot, nível, escola e seta de poder (<b>▲</b>/<b>▼</b>). Passar o mouse abre comparação lado a lado com o item equipado.</p></div>
    </div>
    <div class="wk-note"><b>Dica:</b> em partidas solo, seu progresso pode ser salvo manualmente (<b>Esc</b>) ou por auto-save em 3 slots separados.</div>
   `;
  } else if (curTab === 'controles') {
   body.innerHTML = `
    <p class="wk-lead">Controles padrão (podem ser ajustados em <b>Configurações → Controles</b>):</p>
    <table class="wk-tbl"><thead><tr><th>Tecla / Ação</th><th>Função</th></tr></thead><tbody>
    ${CONTROLS.map(([k, d]) => `<tr><td><span class="wk-key">${k}</span></td><td>${d}</td></tr>`).join('')}
    </tbody></table>
   `;
  } else if (curTab === 'castelo') {
   body.innerHTML = `
    <p class="wk-lead">Todas as melhorias estruturais e mecânicas valem tanto para o <b>PvE</b> quanto para <b>todas as facções no PvP</b>.</p>
    <div class="wk-grid">
     <div class="wk-card"><h4>🏰 Nível do Castelo (Castelo Nv.X)</h4><p>É a soma real dos níveis das estruturas e upgrades construídos na ilha (portão, balestras, atirador, forja, mina, quartel e armadilhas). Indica o grau de fortificação do castelo no PvP — <b>não</b> é o nível do personagem.</p></div>
     <div class="wk-card"><h4>🚪 Portão (Nv.1–4)</h4><p>Principal barreira da entrada. No Nv.2+ libera especializações: <b>Espinhos</b> (devolve dano em quem bate) ou <b>Rúnico</b> (reduz dano e carrega o Cristal).</p></div>
     <div class="wk-card"><h4>🏹 Balestras &amp; Atirador</h4><p>Você começa <b>sem balista</b> (<code>def.bal = 0</code>). Construa Nv.1–3 com virotes <b>Perfurante</b>, <b>Fogo</b> ou <b>Gelo</b>. O <b>Atirador Automático</b> (soldado Nv.1 sentado em banco giratório) dispara setas independentes e rajada dupla no Nv.3.</p></div>
     <div class="wk-card"><h4>🔨 Forja (Nv.1–3)</h4><p>Aumenta o dano da espada em +12% por nível, encanta a lâmina (<b>Fogo</b>, <b>Gelo</b> ou <b>Raio</b>) e permite aprimorar itens até <b>+10</b> (<b>E</b> na Forja).</p></div>
     <div class="wk-card"><h4>⛏️ Mina / Mercado (Nv.1–3)</h4><p>Gera ouro extra a cada dia (+35 ouro/nível), mas aumenta levemente o risco da horda noturna.</p></div>
     <div class="wk-card"><h4>🛡️ Quartel (Nv.1–2)</h4><p>Recruta soldados 3D evolutivos que protegem a frente do portão, regeneram de dia e podem receber equipamentos da sua mochila.</p></div>
     <div class="wk-card"><h4>🛢️ Fosso de Óleo &amp; Espetos</h4><p>O óleo desacelera os invasores e pega fogo com a Bola de Fogo (<b>1</b>). Espetos retráteis sobem a cada 4s empurrando e ferindo quem tentar arrombar o portão.</p></div>
    </div>
   `;
  } else if (curTab === 'faccoes') {
   body.innerHTML = `<p class="wk-lead">Cada Escola de Bruxo traz identidade visual única (cor, brasão, bandeiras, estandartes, tapete real, cristal, laser e decoração 3D) além de bônus próprios:</p>${getFacsHtml()}`;
  } else if (curTab === 'bestiario') {
   const q = query.trim().toLowerCase();
   const list = BESTIARY.filter(m => !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q) || m.tip.toLowerCase().includes(q) || m.since.toLowerCase().includes(q));
   body.innerHTML = `
    <input class="wk-search" id="wk-search" type="text" placeholder="Buscar monstro, chefe ou noite..." value="${query.replace(/"/g, '&quot;')}" />
    <div class="wk-grid">
     ${list.map(m => {
      const bCls = m.tier === 'boss' ? 'wk-b-boss' : (m.tier === 'elite' ? 'wk-b-elite' : 'wk-b-norm');
      const bTxt = m.tier === 'boss' ? 'CHEFE' : (m.tier === 'elite' ? 'ELITE' : 'NORMAL');
      return `<div class="wk-card">
       <h4>${m.ic} ${m.name}<span class="wk-badge ${bCls}">${bTxt}</span></h4>
       <p><b>${m.role}</b> — ${m.tip}</p>
       <small>Aparição: ${m.since}</small>
      </div>`;
     }).join('') || '<p class="wk-lead">Nenhum monstro encontrado para essa busca.</p>'}
    </div>
   `;
   const inp = document.getElementById('wk-search');
   if (inp) {
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);
    inp.oninput = () => { query = inp.value; renderBody(); };
   }
  }
 }

 function ensureModal() {
  if (document.getElementById('wiki-modal')) return;
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);

  const el = document.createElement('div');
  el.id = 'wiki-modal';
  el.hidden = true;
  el.innerHTML = `
   <div class="wk-shell" role="dialog" aria-label="Wiki e Bestiário">
    <div class="wk-head">
     <h2>📖 Wiki &amp; Bestiário — Lobo Branco</h2>
     <button type="button" class="wk-close" id="wk-close">Fechar (Esc)</button>
    </div>
    <div class="wk-tabs" id="wk-tabs">
     <button type="button" class="wk-tab act" data-tab="basico">Básico</button>
     <button type="button" class="wk-tab" data-tab="controles">Controles</button>
     <button type="button" class="wk-tab" data-tab="castelo">Castelo &amp; Defesas</button>
     <button type="button" class="wk-tab" data-tab="faccoes">Escolas de Bruxo</button>
     <button type="button" class="wk-tab" data-tab="bestiario">Bestiário</button>
    </div>
    <div class="wk-body" id="wk-body"></div>
   </div>
  `;
  document.body.appendChild(el);
  el.addEventListener('click', e => { if (e.target === el) closeWikiModal(); });
  document.getElementById('wk-close').onclick = closeWikiModal;
  document.getElementById('wk-tabs').addEventListener('click', e => {
   const btn = e.target.closest('[data-tab]');
   if (!btn) return;
   curTab = btn.dataset.tab;
   el.querySelectorAll('.wk-tab').forEach(b => b.classList.toggle('act', b === btn));
   renderBody();
  });
 }

 function openWikiModal(tab) {
  ensureModal();
  if (tab) curTab = tab;
  const el = document.getElementById('wiki-modal');
  if (!el) return;
  el.querySelectorAll('.wk-tab').forEach(b => b.classList.toggle('act', b.dataset.tab === curTab));
  renderBody();
  el.hidden = false;
  if (typeof locked !== 'undefined') try { locked = false; } catch (e) {}
  if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) {}
  if (typeof syncCursor === 'function') try { syncCursor(); } catch (e) {}
 }

 function closeWikiModal() {
  const el = document.getElementById('wiki-modal');
  if (el) el.hidden = true;
  if (typeof syncCursor === 'function') try { syncCursor(); } catch (e) {}
 }

 addEventListener('keydown', e => {
  if (e.code === 'F1' && !e.repeat) {
   e.preventDefault();
   const el = document.getElementById('wiki-modal');
   if (el && !el.hidden) closeWikiModal();
   else openWikiModal();
  } else if (e.code === 'Escape') {
   const el = document.getElementById('wiki-modal');
   if (el && !el.hidden) { e.stopPropagation(); closeWikiModal(); }
  }
 }, true);

 global.openWikiModal = openWikiModal;
 global.closeWikiModal = closeWikiModal;
})(typeof window !== 'undefined' ? window : globalThis);
