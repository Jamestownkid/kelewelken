// gameManager.js - Handles game selection logic and auto-play
// Tracks user play history and decides when to auto-select games

const GAMES = ['one', 'two', 'three', 'four', 'five'];
const MANUAL_PICK_THRESHOLD = 3;
const AUTO_START_THRESHOLD = 10;

// Get game stats from storage
async function getGameStats() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['kelewele_game_stats'], (result) => {
      const defaultStats = {
        totalPlays: 0,
        manualPicks: 0,
        lastAutoGame: null,
        games: {}
      };
      resolve(result.kelewele_game_stats || defaultStats);
    });
  });
}

// Save game stats to storage
async function saveGameStats(stats) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ kelewele_game_stats: stats }, resolve);
  });
}

// Check if we should auto-select a game
async function shouldAutoSelect() {
  const stats = await getGameStats();
  
  // First 3 picks are always manual
  if (stats.manualPicks < MANUAL_PICK_THRESHOLD) {
    return false;
  }
  
  // After 10 total plays, start auto-selecting
  if (stats.totalPlays >= AUTO_START_THRESHOLD) {
    // Auto-select every other game after threshold
    return stats.totalPlays % 2 === 0;
  }
  
  return false;
}

// Get random game with weighted selection
// Games played less recently have higher chance
async function getRandomGame() {
  const stats = await getGameStats();
  const now = Date.now();
  
  // Calculate weights based on recency
  const weights = GAMES.map(gameName => {
    const gameData = stats.games[gameName] || { plays: 0, lastPlayed: 0 };
    const timeSincePlay = now - gameData.lastPlayed;
    const hoursSince = timeSincePlay / (1000 * 60 * 60);
    
    // Games not played recently get higher weight
    // Games never played get highest weight
    if (gameData.plays === 0) return 10;
    return Math.max(1, hoursSince / 24); // Weight increases with days
  });
  
  // Weighted random selection
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let random = Math.random() * totalWeight;
  
  for (let i = 0; i < GAMES.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      return GAMES[i];
    }
  }
  
  // Fallback to truly random if math fails
  return GAMES[Math.floor(Math.random() * GAMES.length)];
}

// Record a game play
async function recordGamePlay(gameName, isManual = true) {
  const stats = await getGameStats();
  
  stats.totalPlays++;
  if (isManual) {
    stats.manualPicks++;
  }
  
  if (!stats.games[gameName]) {
    stats.games[gameName] = { plays: 0, lastPlayed: 0, highScore: 0 };
  }
  
  stats.games[gameName].plays++;
  stats.games[gameName].lastPlayed = Date.now();
  stats.lastAutoGame = isManual ? null : gameName;
  
  await saveGameStats(stats);
  return stats;
}

// Get game that should be loaded
async function getGameToLoad() {
  const autoSelect = await shouldAutoSelect();
  
  if (autoSelect) {
    const gameName = await getRandomGame();
    await recordGamePlay(gameName, false);
    return { game: gameName, auto: true };
  }
  
  return { game: null, auto: false };
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getGameStats,
    saveGameStats,
    shouldAutoSelect,
    getRandomGame,
    recordGamePlay,
    getGameToLoad,
    GAMES
  };
}