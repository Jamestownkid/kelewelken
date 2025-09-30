// popup.js - Kelewele popup with game mode

// DOM elements
const popupContainer = document.getElementById('popupContainer');
const flipperBtn = document.getElementById('flipperBtn');
const kenFront = document.getElementById('kenFront');
const kenBack = document.getElementById('kenBack');

const galleryBtn = document.getElementById('galleryBtn');
const editorBtn = document.getElementById('editorBtn');
const kendalBtn = document.getElementById('kendalBtn');
const refreshBtn = document.getElementById('refreshBtn');
const kentasticToggle = document.getElementById('kentasticToggle');

const themePreset = document.getElementById('themePreset');
const primaryColor = document.getElementById('primaryColor');
const secondaryColor = document.getElementById('secondaryColor');
const buttonColor = document.getElementById('buttonColor');
const resetBtn = document.getElementById('resetBtn');
const backupBtn = document.getElementById('backupBtn');

// Game mode elements
const gameModeBtn = document.getElementById('gameModeBtn');
const gameOverlay = document.getElementById('gameOverlay');
const gameClose = document.getElementById('gameClose');
const gameSelector = document.getElementById('gameSelector');
const gameFrame = document.getElementById('gameFrame');

// State
let isFlipped = false;
let colorDebounceTimer = null;

// Initialize popup
async function initPopup() {
  try {
    const result = await chrome.storage.local.get([
      'kelewele_theme',
      'kelewele_primary_color',
      'kelewele_secondary_color',
      'kelewele_button_color',
      'kelewele_ken_enabled'
    ]);

    const theme = result.kelewele_theme || 'kelewele-orange';
    const primary = result.kelewele_primary_color || '#FF6B35';
    const secondary = result.kelewele_secondary_color || '#8B5CF6';
    const buttons = result.kelewele_button_color || '#D946EF';
    
    // Kentastic defaults to TRUE now
    let kenEnabled = result.kelewele_ken_enabled;
    if (kenEnabled === undefined || kenEnabled === null) {
      kenEnabled = true;
      await chrome.storage.local.set({ kelewele_ken_enabled: true });
    }

    applyThemeToUI(primary, secondary, buttons);

    themePreset.value = theme;
    primaryColor.value = primary;
    secondaryColor.value = secondary;
    buttonColor.value = buttons;

    // Set toggle to match storage
    if (kenEnabled) {
      kentasticToggle.classList.add('active');
      kentasticToggle.setAttribute('aria-checked', 'true');
    } else {
      kentasticToggle.classList.remove('active');
      kentasticToggle.setAttribute('aria-checked', 'false');
    }

    // Start mini game
    startNewRound();

  } catch (error) {
    console.error('init failed:', error);
  }
}

function applyThemeToUI(primary, secondary, buttons) {
  document.documentElement.style.setProperty('--kelewele-primary', primary);
  document.documentElement.style.setProperty('--kelewele-secondary', secondary);
  document.documentElement.style.setProperty('--kelewele-buttons', buttons);
}

// F.1 - spin helper
const spin = (el, reverse=false) => { el.classList.remove('spinning','reverse'); void el.offsetWidth; el.classList.add('spinning'); if (reverse) el.classList.add('reverse'); };

function handleFlip() {
  isFlipped = !isFlipped;
  popupContainer.classList.toggle('flipped', isFlipped);

  if (isFlipped) {
    // F.2 - back flip → spin ken2.png
    flipperBtn.classList.remove('spinning');
    flipperBtn.classList.add('spinning-reverse');
    kenBack.src = chrome.runtime.getURL('icons/ken2.png');
    kenBack.style.display = 'block';
    spin(kenBack, true);
    setTimeout(() => {
      kenBack.classList.remove('spinning', 'reverse');
      kenBack.style.display = 'none';
    }, 800);
  } else {
    // F.2 - front flip → spin ken.png
    flipperBtn.classList.remove('spinning-reverse');
    flipperBtn.classList.add('spinning');
    kenFront.src = chrome.runtime.getURL('icons/ken.png');
    kenFront.style.display = 'block';
    spin(kenFront, false);
    setTimeout(() => {
      kenFront.classList.remove('spinning');
      kenFront.style.display = 'none';
    }, 800);
  }

  setTimeout(() => {
    flipperBtn.classList.remove('spinning', 'spinning-reverse');
  }, 800);
}

function handleGalleryClick() {
  chrome.runtime.sendMessage({ type: 'OPEN_GALLERY' });
  window.close();
}

function handleEditorClick() {
  chrome.runtime.sendMessage({ type: 'OPEN_EDITOR' });
  window.close();
}

async function handleRefreshClick() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && tab.url.includes('vsco.co')) {
      await chrome.tabs.reload(tab.id);
      window.close();
    }
  } catch (error) {
    console.error('refresh failed:', error);
  }
}

async function handleKendalClick() {
  try {
    // B.1 - ask the active VSCO tab to show the sticky iframe
    chrome.runtime.sendMessage({ type: 'OPEN_STICKY' }, () => void chrome.runtime.lastError);

    // Original toggle logic preserved
    const result = await chrome.storage.local.get(['kelewele_ken_enabled']);
    const currentState = result.kelewele_ken_enabled;
    const newState = currentState === undefined ? true : !currentState;

    await chrome.storage.local.set({ kelewele_ken_enabled: newState });

    chrome.runtime.sendMessage({
      type: 'KEN_STATE_CHANGED',
      enabled: newState
    });

    kendalBtn.textContent = newState ? 'Kendal ON' : 'Kendal OFF';
    setTimeout(() => {
      kendalBtn.textContent = 'Kendal';
    }, 1000);

  } catch (error) {
    console.error('kendal toggle failed:', error);
  }
}

async function handleKentasticToggle() {
  try {
    const isActive = kentasticToggle.classList.contains('active');
    const newState = !isActive;

    kentasticToggle.classList.toggle('active', newState);
    kentasticToggle.setAttribute('aria-checked', String(newState));

    await chrome.storage.local.set({ kelewele_ken_enabled: newState });

    chrome.runtime.sendMessage({
      type: 'KEN_STATE_CHANGED',
      enabled: newState
    }, () => void chrome.runtime.lastError);

  } catch (error) {
    console.error('kentastic toggle failed:', error);
  }
}

async function handlePresetChange() {
  const selectedTheme = themePreset.value;

  const presets = {
    'kelewele-orange': { primary: '#FF6B35', secondary: '#8B5CF6', buttons: '#D946EF' },
    'coldpalmer-blue': { primary: '#4A90E2', secondary: '#67B8E3', buttons: '#E0F2FE' },
    'swiftie-lavender': { primary: '#B19CD9', secondary: '#DDA0DD', buttons: '#F3E8FF' },
    'kaicenat-fire': { primary: '#FF4500', secondary: '#FF6347', buttons: '#FFE4B5' },
    'charlidamelio-pink': { primary: '#FFB6C1', secondary: '#FFC0CB', buttons: '#FFE4E1' },
    'ishowspeed-electric': { primary: '#9400D3', secondary: '#8A2BE2', buttons: '#E6D5FF' },
    'camillaarujo-gold': { primary: '#FFD700', secondary: '#FFA500', buttons: '#FFF8DC' },
    'vsco-blackwhite': { primary: '#1A1A1A', secondary: '#FFFFFF', buttons: '#D3D3D3' }
  };

  const colors = presets[selectedTheme] || presets['kelewele-orange'];

  primaryColor.value = colors.primary;
  secondaryColor.value = colors.secondary;
  buttonColor.value = colors.buttons;

  applyThemeToUI(colors.primary, colors.secondary, colors.buttons);

  await chrome.storage.local.set({
    kelewele_theme: selectedTheme,
    kelewele_primary_color: colors.primary,
    kelewele_secondary_color: colors.secondary,
    kelewele_button_color: colors.buttons
  });

  chrome.runtime.sendMessage({
    type: 'THEME_CHANGED',
    colors: colors
  });
}

function handleColorChange() {
  clearTimeout(colorDebounceTimer);

  const primary = primaryColor.value;
  const secondary = secondaryColor.value;
  const buttons = buttonColor.value;

  applyThemeToUI(primary, secondary, buttons);

  colorDebounceTimer = setTimeout(async () => {
    try {
      await chrome.storage.local.set({
        kelewele_primary_color: primary,
        kelewele_secondary_color: secondary,
        kelewele_button_color: buttons
      });

      chrome.runtime.sendMessage({
        type: 'THEME_CHANGED',
        colors: { primary, secondary, buttons }
      });

    } catch (error) {
      console.error('color save failed:', error);
    }
  }, 150);
}

async function handleReset() {
  try {
    const defaults = {
      primary: '#FF6B35',
      secondary: '#8B5CF6',
      buttons: '#D946EF'
    };

    primaryColor.value = defaults.primary;
    secondaryColor.value = defaults.secondary;
    buttonColor.value = defaults.buttons;
    themePreset.value = 'kelewele-orange';

    applyThemeToUI(defaults.primary, defaults.secondary, defaults.buttons);

    await chrome.storage.local.set({
      kelewele_theme: 'kelewele-orange',
      kelewele_primary_color: defaults.primary,
      kelewele_secondary_color: defaults.secondary,
      kelewele_button_color: defaults.buttons
    });

    chrome.runtime.sendMessage({
      type: 'THEME_CHANGED',
      colors: defaults
    });

    resetBtn.textContent = 'Done!';
    setTimeout(() => {
      resetBtn.textContent = 'Reset';
    }, 1000);

  } catch (error) {
    console.error('reset failed:', error);
  }
}

async function handleBackup() {
  try {
    const result = await chrome.storage.local.get([
      'kelewele_theme',
      'kelewele_primary_color',
      'kelewele_secondary_color',
      'kelewele_button_color',
      'kelewele_ken_enabled',
      'kelewele_click_mode',
      'kelewele_saved_items'
    ]);

    const backup = {
      version: '1.0.0',
      exportedAt: Date.now(),
      data: result
    };

    const jsonString = JSON.stringify(backup, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `kelewele_backup_${timestamp}.json`;

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();

    URL.revokeObjectURL(url);

    backupBtn.textContent = 'Done!';
    setTimeout(() => {
      backupBtn.textContent = 'Backup';
    }, 1500);

  } catch (error) {
    console.error('backup failed:', error);
    alert('Backup failed');
  }
}

// Game mode functions
function openGameMode() {
  gameOverlay.classList.add('active');
  gameSelector.style.display = 'grid';
  gameFrame.style.display = 'none';
}

function closeGameMode() {
  gameOverlay.classList.remove('active');
  gameFrame.src = '';
}

function loadGame(gameName) {
  gameSelector.style.display = 'none';
  gameFrame.style.display = 'block';
  gameFrame.src = `../games/${gameName}.html`;
  
  // Track game play in storage
  chrome.storage.local.get(['kelewele_game_stats'], (result) => {
    const stats = result.kelewele_game_stats || { totalPlays: 0, manualPicks: 0, games: {} };
    stats.totalPlays++;
    stats.manualPicks++;
    
    if (!stats.games[gameName]) {
      stats.games[gameName] = { plays: 0, lastPlayed: 0 };
    }
    stats.games[gameName].plays++;
    stats.games[gameName].lastPlayed = Date.now();
    
    chrome.storage.local.set({ kelewele_game_stats: stats });
  });
}

// Mini game logic removed - now full game mode

// Event listeners
function setupEventListeners() {
  flipperBtn.addEventListener('click', handleFlip);

  galleryBtn.addEventListener('click', handleGalleryClick);
  editorBtn.addEventListener('click', handleEditorClick);
  refreshBtn.addEventListener('click', handleRefreshClick);
  kendalBtn.addEventListener('click', handleKendalClick);

  kentasticToggle.addEventListener('click', handleKentasticToggle);

  themePreset.addEventListener('change', handlePresetChange);
  primaryColor.addEventListener('input', handleColorChange);
  secondaryColor.addEventListener('input', handleColorChange);
  buttonColor.addEventListener('input', handleColorChange);

  resetBtn.addEventListener('click', handleReset);
  backupBtn.addEventListener('click', handleBackup);

  // Game mode listeners
  gameModeBtn.addEventListener('click', openGameMode);
  gameClose.addEventListener('click', closeGameMode);

  // Game selector clicks
  document.querySelectorAll('.game-option').forEach(option => {
    option.addEventListener('click', () => {
      const gameName = option.getAttribute('data-game');
      loadGame(gameName);
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initPopup();
    setupEventListeners();
  });
} else {
  initPopup();
  setupEventListeners();
}