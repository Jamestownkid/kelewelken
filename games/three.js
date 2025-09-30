// Reflex Trainer Game
const gameArea = document.getElementById('gameArea');
const startBtn = document.getElementById('startBtn');
const scoreEl = document.getElementById('score');
const timeEl = document.getElementById('time');
const comboEl = document.getElementById('combo');
const gameOverEl = document.getElementById('gameOver');
const finalScoreEl = document.getElementById('finalScore');
const maxComboEl = document.getElementById('maxCombo');
const restartBtn = document.getElementById('restartBtn');

let score = 0;
let combo = 0;
let maxCombo = 0;
let timeLeft = 30;
let gameActive = false;
let targetInterval = null;
let timerInterval = null;

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', reset);

function startGame() {
  startBtn.style.display = 'none';
  
  let count = 3;
  const countEl = document.createElement('div');
  countEl.className = 'countdown';
  gameArea.appendChild(countEl);
  
  const countInterval = setInterval(() => {
    countEl.textContent = count;
    count--;
    
    if (count < 0) {
      clearInterval(countInterval);
      countEl.remove();
      startGameplay();
    }
  }, 1000);
}

function startGameplay() {
  gameActive = true;
  score = 0;
  combo = 0;
  maxCombo = 0;
  timeLeft = 30;
  
  updateUI();
  spawnTarget();
  
  timerInterval = setInterval(() => {
    timeLeft--;
    timeEl.textContent = timeLeft;
    
    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
  
  targetInterval = setInterval(spawnTarget, 1200);
}

function spawnTarget() {
  if (!gameActive) return;
  
  const existing = gameArea.querySelectorAll('.target');
  if (existing.length >= 3) return;
  
  const target = document.createElement('div');
  target.className = 'target';
  
  const maxX = gameArea.offsetWidth - 50;
  const maxY = gameArea.offsetHeight - 50;
  
  target.style.left = Math.random() * maxX + 'px';
  target.style.top = Math.random() * maxY + 'px';
  
  target.addEventListener('click', () => hitTarget(target));
  
  gameArea.appendChild(target);
  
  setTimeout(() => {
    if (target.parentNode) {
      target.remove();
      combo = 0;
      comboEl.textContent = combo;
    }
  }, 2000);
}

function hitTarget(target) {
  if (!gameActive) return;
  
  target.remove();
  
  combo++;
  const points = 10 * combo;
  score += points;
  
  if (combo > maxCombo) maxCombo = combo;
  
  updateUI();
}

function updateUI() {
  scoreEl.textContent = score;
  comboEl.textContent = combo;
}

function endGame() {
  gameActive = false;
  clearInterval(timerInterval);
  clearInterval(targetInterval);
  
  gameArea.querySelectorAll('.target').forEach(t => t.remove());
  
  finalScoreEl.textContent = score;
  maxComboEl.textContent = maxCombo;
  
  if (score > 500) {
    gameOverEl.querySelector('h2').textContent = 'Amazing!';
    gameOverEl.querySelector('p').innerHTML = `Score: ${score}<br>Max Combo: ${maxCombo}<br><small>Screenshot and email to sparklylabz.com for free VSCO!</small>`;
  }
  
  gameOverEl.style.display = 'block';
}

function reset() {
  gameOverEl.style.display = 'none';
  startBtn.style.display = 'block';
  score = 0;
  combo = 0;
  maxCombo = 0;
  timeLeft = 30;
  updateUI();
  timeEl.textContent = timeLeft;
}