// ─── State ───────────────────────────────────────────────────────────────────
const state = {
  screen:           'partida',
  selectedWeaponId: 'axe',
  buildType:        'attack',
  pickedGods:       [],
  seenOffers:       [],
  seenDoors:        [],
  search:           '',
  runState: {
    mainBoon: false, secondGod: false, duoPlan: false,
    magickPlan: false, survivalPlan: false,
  },
  // Order: weapon → build → doors (paso 3) → gods (paso 4) → rec (paso 5)
  done:     { weapon: false, build: false, doors: false, gods: false },
  chosenDoor: null,   // the single reward actually taken this room
  userOpen: {},
  // Track last confirmed values to avoid wiping run state on re-confirm
  _confirmedWeaponId:  null,
  _confirmedBuildType: null,
};

// ─── Step machine ─────────────────────────────────────────────────────────────
// Doors come before gods: you see available paths first, then receive the boon
const STEP_KEYS = ['weapon', 'build', 'doors', 'gods'];

function currentStep() {
  for (const k of STEP_KEYS) if (!state.done[k]) return k;
  return 'rec';
}

function stepStatus(key) {
  if (key === 'rec') return currentStep() === 'rec' ? 'current' : 'pending';
  if (state.done[key]) return 'done';
  return currentStep() === key ? 'current' : 'pending';
}

function stepIsOpen(key) {
  if (key in state.userOpen) return state.userOpen[key];
  return stepStatus(key) === 'current';
}

function toggleStepOpen(key) {
  if (stepStatus(key) === 'pending') return;
  state.userOpen[key] = !stepIsOpen(key);
  render();
}

// ─── Getters ─────────────────────────────────────────────────────────────────
function getWeapon()    { return weapons.find(w => w.id === state.selectedWeaponId) || weapons[0]; }
function getAspect()    { const w = getWeapon(); return w.aspects.find(a => a.id === state.selectedAspectId) || w.aspects[0]; }
function getBuildInfo() { return getAspect().buildTypes[state.buildType]; }
function syncAspect()   { const w = getWeapon(); if (!w.aspects.find(a => a.id === state.selectedAspectId)) state.selectedAspectId = w.aspects[0].id; }

// ─── Scoring ─────────────────────────────────────────────────────────────────
function godPriorityScore(godKey, buildInfo, aspect) {
  let s = 0;
  if (buildInfo.gods[0] === godKey) s += 100;
  if (buildInfo.gods[1] === godKey) s += 80;
  if (buildInfo.gods[2] === godKey) s += 55;
  if (buildInfo.duo.includes(godKey)) s += 20;
  if (aspect.topGods.includes(godKey)) s += 10;
  if (state.pickedGods.includes(godKey)) s -= 60;
  if (buildInfo.avoid.includes(godKey)) s -= 80;
  const duo = buildInfo.duo.includes(godKey) && state.pickedGods.some(g => buildInfo.duo.includes(g));
  if (duo) s += 55;
  if (state.pickedGods.length >= 2 && !duo && godKey !== buildInfo.gods[0] && godKey !== buildInfo.gods[1]) s -= 20;
  return s;
}

function doorPriorityScore(doorKey, buildInfo, weapon) {
  let s = 0;
  const hasMain   = state.pickedGods.includes(buildInfo.gods[0]);
  const hasSecond = state.pickedGods.includes(buildInfo.gods[1]);
  const gt        = state.pickedGods.length;
  const duoOpen   = !buildInfo.duo.every(g => state.pickedGods.includes(g));
  const na        = hasMain && hasSecond; // nucleus armed = both core gods

  // Martillo: only beats Dios once you already have your main god
  if (doorKey === 'martillo') {
    if (hasMain && hasSecond) s += 100;      // nucleus ready → upgrade it
    else if (hasMain)         s += 88;       // main god set → Martillo now great
    else                      s += 62;       // no main god yet → not the priority
  }

  // Dios: critical while main boon isn't locked in
  if (doorKey === 'dios') {
    if (!hasMain)             s += 96;       // highest priority until main god found
    else if (duoOpen)         s += 60;
    else                      s += 30;
  }

  // Granada: shine when nucleus is armed
  if (doorKey === 'granada')  s += na ? 82 : hasMain ? 54 : gt >= 1 ? 38 : 14;

  // Mana/Selene: scale with cast/omega builds
  if (doorKey === 'mana')    s += (state.buildType === 'omega' || state.buildType === 'cast' || !state.runState.magickPlan) ? 74 : 20;
  if (doorKey === 'selene')  s += (state.buildType === 'omega' || state.buildType === 'cast') ? 80 : 22;

  if (doorKey === 'corazon') s += !state.runState.survivalPlan ? 65 : 25;
  if (doorKey === 'monedas') s += 28;
  if (doorKey === 'caos')    s += hasMain ? 56 : 14;

  // Weapon style bonuses
  if (weapon.coreStyle === 'heavy' && doorKey === 'martillo') s += hasMain ? 14 : 6;
  if (weapon.coreStyle === 'rapid' && doorKey === 'granada')  s += 10;
  if (weapon.coreStyle === 'cast'  && (doorKey === 'mana' || doorKey === 'selene')) s += 12;
  return s;
}

function qualityInfo(score) {
  if (score >= 80) return { label: 'Sólida',     cls: 'ok' };
  if (score >= 60) return { label: 'Encaminada', cls: 'mid' };
  if (score >= 40) return { label: 'Inestable',  cls: 'warn' };
  return                  { label: 'Débil',       cls: 'bad' };
}

function artEmoji(id) {
  return { staff: '🪄', blades: '🗡️', flames: '🔥', axe: '🪓', skull: '💀', coat: '🧥' }[id] || '✨';
}

function compute() {
  syncAspect();
  const weapon    = getWeapon();
  const aspect    = getAspect();
  const buildInfo = getBuildInfo();
  const hasMain    = state.pickedGods.includes(buildInfo.gods[0]);
  const hasSecond  = state.pickedGods.includes(buildInfo.gods[1]);
  const duoComplete = buildInfo.duo.every(g => state.pickedGods.includes(g));

  let score = 20
    + Math.min(buildInfo.gods.filter(g => state.pickedGods.includes(g)).length, 3) * 12
    + Object.values(state.runState).filter(Boolean).length * 6;
  if (hasMain)     score += 25;
  if (hasSecond)   score += 15;
  if (duoComplete) score += 10;
  score = Math.max(0, Math.min(100, score));

  const offeredRanked = state.seenOffers
    .map(k => ({ key: k, score: godPriorityScore(k, buildInfo, aspect) }))
    .sort((a, b) => b.score - a.score);

  const doorsRanked = state.seenDoors
    .map(k => ({ key: k, score: doorPriorityScore(k, buildInfo, weapon) }))
    .sort((a, b) => b.score - a.score);

  const recOffer = offeredRanked[0]?.key || null;
  const recDoor  = doorsRanked[0]?.key  || null;

  let primaryChoice = null;
  if (offeredRanked[0] || doorsRanked[0]) {
    const bg = offeredRanked[0], bd = doorsRanked[0];
    primaryChoice = (bd?.score ?? -999) > (bg?.score ?? -999)
      ? { type: 'puerta', key: bd.key }
      : { type: 'dios',   key: bg.key };
  }

  let recReason = 'Completa los pasos anteriores para ver la recomendación.';
  if (primaryChoice) {
    if (primaryChoice.type === 'puerta') {
      if (primaryChoice.key === 'martillo') recReason = 'Tu build gana más poder inmediato con el Martillo.';
      else if (primaryChoice.key === 'granada') recReason = 'Con el núcleo armado, mejorar una bendición rinde más.';
      else if (primaryChoice.key === 'corazon') recReason = 'Conviene estabilizar la run con más vida.';
      else if (primaryChoice.key === 'mana')    recReason = 'Tu build necesita más magia para rendir bien.';
      else if (primaryChoice.key === 'selene')  recReason = 'Esta run se beneficia mucho de los hexes de Selene.';
      else recReason = `${rewards[primaryChoice.key].name} te aporta más valor en este momento.`;
    } else {
      const k = primaryChoice.key;
      if (buildInfo.duo.includes(k) && state.pickedGods.some(g => buildInfo.duo.includes(g)))
        recReason = 'Este dios te acerca a cerrar una dupla importante.';
      else if (k === buildInfo.gods[0]) recReason = 'Es tu dios principal para la build actual.';
      else if (k === buildInfo.gods[1]) recReason = 'Complementa muy bien el núcleo que ya tienes.';
      else recReason = 'De las opciones vistas, esta encaja mejor con tu plan.';
    }
  }

  const priorityHint = !hasMain
    ? `Busca ${gods[buildInfo.gods[0]].name} como dios principal.`
    : !hasSecond   ? `Ahora busca ${gods[buildInfo.gods[1]].name}.`
    : !duoComplete ? 'Orienta la run a cerrar la dupla o mejorar el arma.'
    : 'Con el núcleo listo, prioriza Martillo, Granada o recursos.';

  const checkGuidance = !state.runState.mainBoon      ? 'Primero asegura una bendición principal.'
    : !state.runState.secondGod    ? 'Ahora falta el dios complementario.'
    : !state.runState.duoPlan      ? 'Ya puedes orientarte hacia una dupla.'
    : !state.runState.magickPlan   ? 'Revisa si tu magia/omega está resuelta.'
    : !state.runState.survivalPlan ? 'Te falta revisar defensa y control.'
    : 'Tu build está bien resuelta.';

  return { weapon, aspect, buildInfo, score, recOffer, recDoor, primaryChoice,
           offeredRanked, doorsRanked, recReason, priorityHint, checkGuidance };
}

// ─── Actions ─────────────────────────────────────────────────────────────────

function selectWeapon(id) {
  const changed = id !== state._confirmedWeaponId;
  state.selectedWeaponId = id;
  state.done.weapon = true;
  // Only wipe run state if the weapon actually changed
  if (changed) {
    state._confirmedWeaponId = id;
    state.done.build = false; state.done.doors = false; state.done.gods = false;
    state.pickedGods = []; state.seenOffers = []; state.seenDoors = [];
    state.runState = { mainBoon: false, secondGod: false, duoPlan: false, magickPlan: false, survivalPlan: false };
    state.userOpen = {};
    syncAspect();
  }
  render();
}

function confirmWeapon() {
  state.done.weapon = true;
  state._confirmedWeaponId = state.selectedWeaponId;
  state.userOpen = {};
  render();
}

function selectBuildType(type) {
  state.buildType = type;
  render();
}

function confirmBuild() {
  if (!state.done.weapon) return;
  const changed = state.buildType !== state._confirmedBuildType;
  state._confirmedBuildType = state.buildType;
  state.done.build = true;
  // Only wipe run state if build type actually changed
  if (changed) {
    state.done.doors = false; state.done.gods = false;
    state.pickedGods = []; state.seenOffers = []; state.seenDoors = [];
    delete state.userOpen.doors;
    delete state.userOpen.gods;
  }
  render();
}

function confirmDoors() {
  const { recDoor } = compute();
  // chosenDoor = top-ranked among marked, or recDoor from all rewards
  state.chosenDoor = recDoor;
  state.done.doors = true;
  delete state.userOpen.doors;

  // Auto-skip gods step if the reward is not a god boon
  const needsGodStep = state.chosenDoor === 'dios';
  if (!needsGodStep) {
    state.done.gods = true;
    delete state.userOpen.gods;
  }
  render();
}

function confirmGods() {
  state.done.gods = true;
  delete state.userOpen.gods;
  render();
}

function togglePickedGod(key) {
  const i = state.pickedGods.indexOf(key);
  if (i >= 0) state.pickedGods.splice(i, 1);
  else state.pickedGods.push(key);
  state.seenOffers = state.seenOffers.filter(g => g !== key);
  render();
}

function toggleOffer(key) {
  const i = state.seenOffers.indexOf(key);
  if (i >= 0) state.seenOffers.splice(i, 1);
  else state.seenOffers.push(key);
  render();
}

function toggleDoor(key) {
  const i = state.seenDoors.indexOf(key);
  if (i >= 0) state.seenDoors.splice(i, 1);
  else state.seenDoors.push(key);
  render();
}

function toggleCheck(key) { state.runState[key] = !state.runState[key]; render(); }

// Batch all mutations — no double render
function confirmChoice() {
  const { primaryChoice } = compute();

  if (primaryChoice?.type === 'dios') {
    if (!state.pickedGods.includes(primaryChoice.key))
      state.pickedGods.push(primaryChoice.key);
  }

  // Reset only the per-room steps, preserve everything else
  state.seenOffers = [];
  state.seenDoors  = [];
  state.chosenDoor = null;
  state.done.doors = false;
  state.done.gods  = false;
  delete state.userOpen.doors;
  delete state.userOpen.gods;

  render();
}

function nextRoom() {
  state.seenOffers = []; state.seenDoors = [];
  state.chosenDoor = null;
  state.done.doors = false; state.done.gods = false;
  delete state.userOpen.doors;
  delete state.userOpen.gods;
  render();
}

function resetRun() {
  state.pickedGods = []; state.seenOffers = []; state.seenDoors = [];
  state.runState = { mainBoon: false, secondGod: false, duoPlan: false, magickPlan: false, survivalPlan: false };
  state.done     = { weapon: false, build: false, doors: false, gods: false };
  state.chosenDoor = null;
  state._confirmedWeaponId  = null;
  state._confirmedBuildType = null;
  state.userOpen = {};
  render();
}

function setScreen(s) { state.screen = s; renderScreens(); }

// ─── DOM helpers ─────────────────────────────────────────────────────────────
function el(id) { return document.getElementById(id); }

function statBar(label, val) {
  return `<div class="stat-item">
    <label><span>${label}</span><span>${val}</span></label>
    <div class="bar-track"><div class="bar-fill" style="width:${val}%"></div></div>
  </div>`;
}

function stepCard({ key, num, title, subtitle, status, meta, body }) {
  const open = stepIsOpen(key);

  // Right side: show real meta when done, badge otherwise
  const right = status === 'done' && meta
    ? `<span class="step-meta">${meta}</span>`
    : status === 'done'
    ? `<span class="step-status-badge badge-done">✓</span>`
    : status === 'current'
    ? `<span class="step-status-badge badge-current">Ahora</span>`
    : '';

  return `
    <div class="step-card ${status} ${open ? 'open' : ''}" id="card-${key}">
      <div class="step-badge">${status === 'done' ? '✓' : num}</div>
      <div class="step-header" ${status !== 'pending' ? `onclick="toggleStepOpen('${key}')"` : ''}>
        <div class="step-header-left">
          <div class="step-title">${title}</div>
          ${subtitle ? `<div class="step-subtitle">${subtitle}</div>` : ''}
        </div>
        <div class="step-header-right">${right}</div>
        <span class="step-chevron">›</span>
      </div>
      <div class="step-body">${body}</div>
    </div>`;
}

// ─── Strip ────────────────────────────────────────────────────────────────────
function renderStrip() {
  const { weapon, score, priorityHint } = compute();
  const q = qualityInfo(score);
  const buildLabel = { attack: 'Ataque', special: 'Especial', cast: 'Cast', omega: 'Omega' }[state.buildType];
  const godsHtml = state.pickedGods.length
    ? state.pickedGods.map(g => `<span class="chip">${gods[g].icon} ${gods[g].name}</span>`).join('')
    : `<span class="chip" style="opacity:.4">Sin dioses aún</span>`;

  el('strip').innerHTML = `
    <div class="strip-row">
      <div class="strip-icon">${artEmoji(weapon.id)}</div>
      <div class="strip-info">
        <div class="strip-title">${weapon.name} · ${buildLabel}</div>
        <div class="strip-hint">${priorityHint}</div>
        <div class="strip-chips">${godsHtml}</div>
      </div>
      <div class="strip-score">
        <div class="score-num c-${q.cls}">${score}</div>
        <div class="score-lbl">${q.label}</div>
      </div>
    </div>`;
}

// ─── Step bodies ──────────────────────────────────────────────────────────────
function bodyWeapon(weapon) {
  const filtered = weapons.filter(w =>
    !state.search || `${w.name} ${w.category} ${w.playstyle}`.toLowerCase().includes(state.search)
  );
  return `
    <input class="search-input" id="weaponSearch" type="text" placeholder="Buscar arma…" value="${state.search}" />
    <div class="weapon-grid">
      ${filtered.map(w => `
        <button class="weapon-card ${w.id === state.selectedWeaponId ? 'active' : ''}" onclick="selectWeapon('${w.id}')">
          <div class="w-icon">${w.icon}</div>
          <div><div class="w-name">${w.name}</div><div class="w-cat">${w.category}</div></div>
          <span class="w-check">✓</span>
        </button>`).join('')}
    </div>
    <div class="divider"></div>
    <div class="stat-grid">${statBar('Velocidad', weapon.speed)}${statBar('Burst', weapon.burst)}${statBar('Control', weapon.control)}${statBar('Comodidad', weapon.comfort)}</div>
    <div class="step-actions">
      <button class="btn btn-green" onclick="confirmWeapon()">Confirmar arma →</button>
    </div>`;
}

function bodyBuild() {
  const labels = { attack: 'Ataque', special: 'Especial', cast: 'Cast', omega: 'Omega' };
  return `
    <div class="body-label">Elige el foco principal de tu run</div>
    <div class="build-grid">
      ${Object.entries(labels).map(([k, l]) =>
        `<button class="build-btn ${state.buildType === k ? 'active' : ''}" onclick="selectBuildType('${k}')">${l}</button>`
      ).join('')}
    </div>
    <div class="step-actions">
      <button class="btn btn-green" onclick="confirmBuild()">Confirmar build →</button>
    </div>`;
}

function bodyDoors(recDoor, buildInfo, weapon) {
  // Rank ALL rewards so user can see the priority even before marking
  const allRanked = rewardKeys
    .map(k => ({ key: k, score: doorPriorityScore(k, buildInfo, weapon) }))
    .sort((a, b) => b.score - a.score);

  const top3 = allRanked.slice(0, 3);
  // Among marked options, which is best?
  const markedWinner = allRanked.find(x => state.seenDoors.includes(x.key));

  const priorityRow = top3.map((x, i) => {
    const seen = state.seenDoors.includes(x.key);
    return `<span class="rec-rank rank-${i+1} ${seen ? 'seen-mark' : ''}">${rewards[x.key].icon} ${rewards[x.key].name}</span>${i < 2 ? '<span class="rec-sep">›</span>' : ''}`;
  }).join('');

  return `
    <div class="inline-rec">
      <span class="inline-rec-label">Prioridad ideal para esta build</span>
      <div class="inline-rec-row">${priorityRow}</div>
      ${markedWinner ? `<div class="inline-rec-winner">De lo que ves disponible, toma: ${rewards[markedWinner.key].icon} ${rewards[markedWinner.key].name}</div>` : ''}
    </div>
    <div class="body-label">Marca las recompensas que ves en los portales disponibles</div>
    <div class="choice-grid">
      ${rewardKeys.map(k => `
        <button
          class="choice-btn ${state.seenDoors.includes(k) ? 'seen' : ''} ${recDoor === k ? 'recommended' : ''}"
          onclick="toggleDoor('${k}')">
          <span class="choice-ico">${rewards[k].icon}</span>
          <span>${rewards[k].name}</span>
        </button>`).join('')}
    </div>
    <div class="step-actions">
      <button class="btn btn-sm btn-secondary" onclick="state.seenDoors=[];render()">Limpiar</button>
      <button class="btn btn-green" onclick="confirmDoors()">
        ${markedWinner ? `Tomar: ${rewards[markedWinner.key].icon} ${rewards[markedWinner.key].name} →` : 'Confirmar →'}
      </button>
    </div>`;
}

function bodyGods(recOffer, buildInfo, aspect) {
  // If the chosen reward wasn't a god boon, this step doesn't apply
  if (state.chosenDoor && state.chosenDoor !== 'dios') {
    const r = rewards[state.chosenDoor];
    return `
      <div class="step-na">
        <div class="step-na-icon">${r ? r.icon : '·'}</div>
        <div>
          <div class="step-na-title">Sin selección de dios</div>
          <div class="step-na-text">Tomaste ${r ? r.name : state.chosenDoor} — en esta estancia no hay bendición de dios que elegir.</div>
        </div>
      </div>`;
  }

  // Otherwise: rank gods for this build
  const allRanked = allGodKeys
    .map(k => ({ key: k, score: godPriorityScore(k, buildInfo, aspect) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const top3 = allRanked.slice(0, 3);
  const markedWinner = allRanked.find(x => state.seenOffers.includes(x.key));

  const priorityRow = top3.map((x, i) => {
    const seen = state.seenOffers.includes(x.key);
    return `<span class="rec-rank rank-${i+1} ${seen ? 'seen-mark' : ''}">${gods[x.key].icon} ${gods[x.key].name}</span>${i < 2 ? '<span class="rec-sep">›</span>' : ''}`;
  }).join('');

  return `
    <div class="inline-rec">
      <span class="inline-rec-label">Prioridad para esta build</span>
      <div class="inline-rec-row">${priorityRow}</div>
      ${markedWinner ? `<div class="inline-rec-winner">De los que te ofrecen, escoge: ${gods[markedWinner.key].icon} ${gods[markedWinner.key].name}</div>` : ''}
    </div>
    <div class="body-label">Marca los dioses que te están ofreciendo bendición</div>
    <div class="choice-grid">
      ${allGodKeys.map(g => `
        <button
          class="choice-btn ${state.seenOffers.includes(g) ? 'seen' : ''} ${recOffer === g ? 'recommended' : ''}"
          onclick="toggleOffer('${g}')">
          <span class="choice-ico">${gods[g].icon}</span>
          <span>${gods[g].name}</span>
        </button>`).join('')}
    </div>
    <div class="step-actions">
      <button class="btn btn-sm btn-secondary" onclick="state.seenOffers=[];render()">Limpiar</button>
      <button class="btn btn-green" onclick="confirmGods()">
        ${markedWinner ? `Escoger: ${gods[markedWinner.key].icon} ${gods[markedWinner.key].name} →` : 'Confirmar →'}
      </button>
    </div>`;
}

// ─── Partida screen ───────────────────────────────────────────────────────────
function renderPartida() {
  const { weapon, aspect, buildInfo, recOffer, recDoor, primaryChoice, recReason, offeredRanked, doorsRanked } = compute();
  const buildLabel = { attack: 'Ataque', special: 'Especial', cast: 'Cast', omega: 'Omega' }[state.buildType];
  const recActive  = !!primaryChoice;

  const godsHtmlGrid = `
    <details class="guide-section run-summary" ${state.pickedGods.length > 0 ? 'open' : ''}>
      <summary>
        <span>Dioses tomados esta run</span>
        ${state.pickedGods.length
          ? `<span class="run-summary-icons">${state.pickedGods.map(g => `<span class="run-god-chip" style="background:${gods[g].color}">${gods[g].icon} ${gods[g].name}</span>`).join('')}</span>`
          : `<span style="font-size:12px;color:var(--muted);font-weight:400;">Ninguno aún · se actualizará al confirmar en el paso 5</span>`
        }
      </summary>
      <div class="guide-body">
        <div class="god-grid">
          ${allGodKeys.map(g => `
            <button
              class="god-card ${state.pickedGods.includes(g) ? 'active' : ''}"
              onclick="togglePickedGod('${g}')"
              style="${state.pickedGods.includes(g) ? `background:${gods[g].color};border-color:transparent;color:#111;` : ''}">
              <div class="god-ico" style="background:${gods[g].color}">${gods[g].icon}</div>
              <div class="god-n" style="${state.pickedGods.includes(g) ? 'color:#111' : ''}">${gods[g].name}</div>
              ${buildInfo.gods.includes(g) ? `<div class="god-plan" style="${state.pickedGods.includes(g) ? 'color:#555' : ''}">Plan</div>` : ''}
            </button>`).join('')}
        </div>
      </div>
    </details>`;

  el('screen-partida').innerHTML = godsHtmlGrid + `
    <div class="steps">
      ${stepCard({
        key: 'weapon', num: 1,
        title: 'Elige tu arma',
        subtitle: null,
        status: stepStatus('weapon'),
        meta: `${artEmoji(weapon.id)} ${weapon.name}`,
        body: bodyWeapon(weapon),
      })}
      ${stepCard({
        key: 'build', num: 2,
        title: 'Tipo de build',
        subtitle: null,
        status: stepStatus('build'),
        meta: buildLabel,
        body: bodyBuild(),
      })}
      ${stepCard({
        key: 'doors', num: 3,
        title: '¿Qué recompensas ves?',
        subtitle: 'Opciones disponibles en el área antes de tu siguiente movimiento',
        status: stepStatus('doors'),
        meta: state.seenDoors.length ? state.seenDoors.map(k => rewards[k].icon).join(' ') : '',
        body: bodyDoors(recDoor, buildInfo, weapon),
      })}
      ${stepCard({
        key: 'gods', num: 4,
        title: '¿Qué dioses te ofrecen?',
        subtitle: state.chosenDoor && state.chosenDoor !== 'dios' ? `Tomaste ${rewards[state.chosenDoor]?.name || ''} — sin bendición de dios` : 'Bendición disponible tras limpiar la sala',
        status: stepStatus('gods'),
        meta: state.done.gods && state.chosenDoor !== 'dios' ? 'No aplica' : state.seenOffers.length ? state.seenOffers.map(g => gods[g].icon).join(' ') : '',
        body: bodyGods(recOffer, buildInfo, aspect),
      })}
    </div>

    <div class="rec-card ${recActive ? '' : 'inactive'}">
      <div class="rec-card-badge">5</div>
      <div class="rec-eyebrow">Paso 5 · Recomendación</div>
      <div class="rec-choice">${
        primaryChoice
          ? (primaryChoice.type === 'dios'
              ? `${gods[primaryChoice.key].icon} ${gods[primaryChoice.key].name}`
              : `${rewards[primaryChoice.key].icon} ${rewards[primaryChoice.key].name}`)
          : 'Completa los pasos 3 y 4'
      }</div>
      <div class="rec-reason">${recReason}</div>
      ${recActive ? `
        <div class="rec-actions">
          <button class="btn btn-sm btn-secondary" onclick="nextRoom()">Saltar</button>
          <button class="btn btn-gold" onclick="confirmChoice()">✓ Confirmar y avanzar</button>
        </div>` : ''}
    </div>

    <!-- Gods summary moved to top — see above -->

    ${offeredRanked.length || doorsRanked.length ? `
      <details class="guide-section">
        <summary>Análisis avanzado</summary>
        <div class="guide-body">
          ${offeredRanked.length ? `<div class="callout callout-soft">Orden dioses: ${offeredRanked.map(x => gods[x.key].name).join(' → ')}</div>` : ''}
          ${doorsRanked.length   ? `<div class="callout callout-soft">Orden puertas: ${doorsRanked.map(x => rewards[x.key].name).join(' → ')}</div>` : ''}
        </div>
      </details>` : ''}

    <div style="display:flex;justify-content:flex-end;margin-top:4px;">
      <button class="btn btn-sm" onclick="resetRun()">Nueva run</button>
    </div>`;

  el('weaponSearch')?.addEventListener('input', e => {
    state.search = e.target.value.toLowerCase().trim();
    renderPartida();
  });
}

// ─── Guía screen ──────────────────────────────────────────────────────────────
function renderGuia() {
  const { checkGuidance } = compute();

  el('screen-guia').innerHTML = `
    <details class="guide-section" open>
      <summary>Cómo usar la app</summary>
      <div class="guide-body">
        <div class="callout callout-info">
          Sigue los 5 pasos numerados en la pestaña <strong>Partida</strong>:<br><br>
          <strong>1.</strong> Elige tu arma y confírmala.<br>
          <strong>2.</strong> Elige el tipo de build y confírmalo.<br>
          <strong>3.</strong> Al moverte en el área, marca las recompensas y puertas que ves disponibles.<br>
          <strong>4.</strong> Al limpiar la sala, marca los dioses que te ofrecen como bendición.<br>
          <strong>5.</strong> La recomendación aparece automáticamente. Confírmala para registrar tu elección y reiniciar para la siguiente estancia.
        </div>
      </div>
    </details>

    <details class="guide-section">
      <summary>Checklist de la run</summary>
      <div class="guide-body">
        <div class="check-list">
          ${[
            ['mainBoon',     'Ya encontré mi bendición principal'],
            ['secondGod',    'Ya tengo mi segundo dios complementario'],
            ['duoPlan',      'Ya sé qué dupla quiero perseguir'],
            ['magickPlan',   'Mi magia / omega está resuelta'],
            ['survivalPlan', 'Tengo control o supervivencia suficiente'],
          ].map(([k, label]) => `
            <label class="check-item ${state.runState[k] ? 'checked' : ''}">
              <input type="checkbox" ${state.runState[k] ? 'checked' : ''} onchange="toggleCheck('${k}')" />
              <span class="check-label">${label}</span>
            </label>`).join('')}
        </div>
        <div class="callout callout-gold mt-10">${checkGuidance}</div>
      </div>
    </details>

    <details class="guide-section">
      <summary>Recompensas: referencia rápida</summary>
      <div class="guide-body">
        <div class="reward-list">
          ${rewardKeys.map(k => `
            <div class="reward-item">
              <div class="r-icon">${rewards[k].icon}</div>
              <div><div class="r-name">${rewards[k].name}</div><div class="r-desc">${rewards[k].desc}</div></div>
            </div>`).join('')}
        </div>
      </div>
    </details>`;
}

// ─── Screens ──────────────────────────────────────────────────────────────────
function renderScreens() {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  el('screen-' + state.screen)?.classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(btn =>
    btn.classList.toggle('active', btn.dataset.screen === state.screen)
  );
}

// ─── Master render ────────────────────────────────────────────────────────────
function render() {
  renderStrip();
  renderPartida();
  renderGuia();
  renderScreens();
}

// ─── Init ─────────────────────────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn =>
  btn.addEventListener('click', () => setScreen(btn.dataset.screen))
);

render();
