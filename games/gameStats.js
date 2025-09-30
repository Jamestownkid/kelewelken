// gameStats.js - Tracks scores, achievements, and game analytics

// Save a game score
async function saveGameScore(gameName, score) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['kelewele_game_stats'], (result) => {
        const stats = result.kelewele_game_stats || { games: {} };
        
        if (!stats.games[gameName]) {
          stats.games[gameName] = {
            plays: 0,
            lastPlayed: 0,
            highScore: 0,
            totalScore: 0,
            averageScore: 0,
            scores: []
          };
        }
        
        const gameData = stats.games[gameName];
        
        // Update high score
        if (score > gameData.highScore) {
          gameData.highScore = score;
        }
        
        // Update total and average
        gameData.totalScore += score;
        gameData.averageScore = Math.floor(gameData.totalScore / gameData.plays);
        
        // Store recent scores (keep last 10)
        gameData.scores.push({
          score: score,
          timestamp: Date.now()
        });
        
        if (gameData.scores.length > 10) {
          gameData.scores.shift();
        }
        
        chrome.storage.local.set({ kelewele_game_stats: stats }, () => {
          resolve(gameData);
        });
      });
    });
  }
  
  // Get stats for a specific game
  async function getGameStats(gameName) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['kelewele_game_stats'], (result) => {
        const stats = result.kelewele_game_stats || { games: {} };
        const gameData = stats.games[gameName] || {
          plays: 0,
          lastPlayed: 0,
          highScore: 0,
          totalScore: 0,
          averageScore: 0,
          scores: []
        };
        resolve(gameData);
      });
    });
  }
  
  // Get all game stats
  async function getAllStats() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['kelewele_game_stats'], (result) => {
        resolve(result.kelewele_game_stats || { totalPlays: 0, games: {} });
      });
    });
  }
  
  // Get leaderboard data
  async function getLeaderboard() {
    const stats = await getAllStats();
    const games = Object.entries(stats.games || {});
    
    return games.map(([name, data]) => ({
      game: name,
      highScore: data.highScore || 0,
      plays: data.plays || 0,
      avgScore: data.averageScore || 0
    })).sort((a, b) => b.highScore - a.highScore);
  }
  
  // Check for achievements
  async function checkAchievements(gameName, score) {
    const achievements = [];
    const gameData = await getGameStats(gameName);
    const allStats = await getAllStats();
    
    // First game played
    if (allStats.totalPlays === 1) {
      achievements.push({
        name: 'First Steps',
        description: 'Played your first game!',
        icon: '🎮'
      });
    }
    
    // New high score
    if (score > gameData.highScore) {
      achievements.push({
        name: 'New Record!',
        description: `Set a new high score in ${gameName}`,
        icon: '🏆'
      });
    }
    
    // Play milestone
    if (allStats.totalPlays === 10) {
      achievements.push({
        name: 'Getting Good',
        description: 'Played 10 games total',
        icon: '⭐'
      });
    }
    
    if (allStats.totalPlays === 50) {
      achievements.push({
        name: 'Dedicated Player',
        description: 'Played 50 games total',
        icon: '🌟'
      });
    }
    
    // Perfect score achievements (game-specific)
    if (gameName === 'one' && score >= 2048) {
      achievements.push({
        name: 'Merge Master',
        description: 'Reached 2048 in Bubble Merge!',
        icon: '💎'
      });
    }
    
    if (gameName === 'three' && score >= 500) {
      achievements.push({
        name: 'Lightning Reflexes',
        description: 'Scored 500+ in Reflex Trainer',
        icon: '⚡'
      });
    }
    
    return achievements;
  }
  
  // Reset all stats
  async function resetAllStats() {
    return new Promise((resolve) => {
      chrome.storage.local.set({ 
        kelewele_game_stats: {
          totalPlays: 0,
          manualPicks: 0,
          lastAutoGame: null,
          games: {}
        }
      }, resolve);
    });
  }
  
  // Export stats as JSON
  async function exportStats() {
    const stats = await getAllStats();
    return {
      exported: Date.now(),
      version: '1.0.0',
      stats: stats
    };
  }
  
  // Import stats from JSON
  async function importStats(data) {
    return new Promise((resolve, reject) => {
      if (!data.stats || !data.version) {
        reject(new Error('Invalid stats data'));
        return;
      }
      
      chrome.storage.local.set({ 
        kelewele_game_stats: data.stats 
      }, resolve);
    });
  }
  
  // Export functions
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      saveGameScore,
      getGameStats,
      getAllStats,
      getLeaderboard,
      checkAchievements,
      resetAllStats,
      exportStats,
      importStats
    };
  }