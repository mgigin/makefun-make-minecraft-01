// Fliprock Isles - Freebuff build 2026-11-28
// The heads-up display and its screens, kept in the page's own DOM: shard count, hearts, gravity
// state, the block hotbar, toasts, and the win, loss and pause overlays.
import { BLOCKS, HOTBAR, MAX_HEARTS } from './config.js';

function formatTime(seconds) {
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function createHud() {
  const hud = document.getElementById('hud');
  const shardCount = document.getElementById('shard-count');
  const shardBadge = document.getElementById('shard-badge');
  const heartsEl = document.getElementById('hearts');
  const gravityChip = document.getElementById('gravity-chip');
  const gravityValue = document.getElementById('gravity-value');
  const hotbarEl = document.getElementById('hotbar');
  const toastEl = document.getElementById('toast');
  const damage = document.getElementById('damage-flash');
  const endScreen = document.getElementById('end-screen');
  const endKicker = document.getElementById('end-kicker');
  const endTitle = document.getElementById('end-title');
  const endCopy = document.getElementById('end-copy');
  const endStats = document.getElementById('end-stats');
  const endButton = document.getElementById('end-button');
  const heartNodes = [];
  const slots = [];

  for (let i = 0; i < MAX_HEARTS; i += 1) {
    const heart = document.createElement('span');
    heart.className = 'heart';
    heart.textContent = '♥';
    heartsEl.append(heart);
    heartNodes.push(heart);
  }

  HOTBAR.forEach((type, index) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.innerHTML = `
      <span class="key">${index + 1}</span>
      <span class="swatch" style="background:${BLOCKS[type].swatch}"></span>
      <span class="name">${BLOCKS[type].name}</span>
      <span class="count">0</span>`;
    hotbarEl.append(slot);
    slots.push(slot);
  });

  function setShards(count, total, quiet = false) {
    shardCount.textContent = `${count} / ${total}`;
    if (!quiet) {
      shardBadge.classList.remove('pulse');
      void shardBadge.offsetWidth;
      shardBadge.classList.add('pulse');
    }
  }

  function setHearts(count) {
    heartNodes.forEach((heart, index) => heart.classList.toggle('full', index < count));
  }

  function setGravity(g) {
    gravityValue.textContent = g > 0 ? 'GRAVITY DOWN' : 'GRAVITY INVERTED';
    gravityChip.classList.toggle('inverted', g < 0);
  }

  function setHotbar(inventory, selected) {
    HOTBAR.forEach((type, index) => {
      slots[index].querySelector('.count').textContent = String(inventory[type] ?? 0);
      slots[index].classList.toggle('selected', index === selected);
    });
  }

  function toast(text, tone = 'plain') {
    toastEl.textContent = text;
    toastEl.dataset.tone = tone;
    toastEl.classList.remove('show');
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
  }

  function flashDamage() {
    damage.classList.remove('hit');
    void damage.offsetWidth;
    damage.classList.add('hit');
  }

  function setVisible(visible) {
    hud.classList.toggle('hidden', !visible);
  }

  function showEnd(win, stats) {
    endKicker.textContent = win ? 'ALL TWELVE SHARDS GATHERED' : 'THE ISLES FALL SILENT';
    endTitle.textContent = win ? 'THE SKY IS LIT' : 'CLAIMED BY THE VOID';
    endCopy.textContent = win
      ? 'The shards wake in your pack and the two isles answer with light. For a moment the void below is only a colour.'
      : 'You slipped past the last ledge and the dark closed over you. The isles keep their shards. They will wait.';
    endStats.innerHTML = `
      <div><span>Sky Shards</span><strong>${stats.shards} / ${stats.total}</strong></div>
      <div><span>Hearts left</span><strong>${stats.hearts} / ${MAX_HEARTS}</strong></div>
      <div><span>Time</span><strong>${formatTime(stats.time)}</strong></div>
      <div><span>Gravity flips</span><strong>${stats.flips}</strong></div>
      <div><span>Blocks mined</span><strong>${stats.mined}</strong></div>
      <div><span>Blocks placed</span><strong>${stats.placed}</strong></div>`;
    endButton.textContent = win ? 'DESCEND AGAIN' : 'TRY AGAIN';
    endScreen.classList.remove('hidden');
  }

  function hideEnd() {
    endScreen.classList.add('hidden');
  }

  return {
    setShards, setHearts, setGravity, setHotbar, toast, flashDamage, setVisible, showEnd, hideEnd,
    elements: { endButton },
  };
}
