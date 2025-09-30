// Gravity Jumper - Doodle Jump style
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const startScreen = document.getElementById('startScreen');
const startBtn = document.getElementById('startBtn');
const gameOverEl = document.getElementById('gameOver');
const finalScoreEl = document.getElementById('finalScore');
const restartBtn = document.getElementById('restartBtn');
const endMessageEl = document.getElementById('endMessage');

const player = {
  x: 180,
  y: 400,
  width: 40,
  height: 40,
  velocityX: 0,
  velocityY: 0,
  jumping: false
};

const platforms = [];
const GRAVITY = 0.5;
const JUMP_POWER = -12;
const MOVE_SPEED = 5;
let score = 0;
let highScore = 0;
let gameActive = false;

startBtn.addEventListener('click', () => {
  startScreen.style.display = 'none';
  init();
});

restartBtn.addEventListener('click', () => {
  gameOverEl.style.display = 'none';
  init();
});

function init() {
  player.x = 180;
  player.y = 400;
  player.velocityX = 0;
  player.velocityY = 0;
  score = 0;
  platforms.length = 0;
  
  for (let i = 0; i < 8; i++) {
    platforms.push({
      x: Math.random() * (canvas.width - 80),
      y: i * 60 + 100,
      width: 80,
      height: 12
    });
  }
  
  gameActive = true;
  gameLoop();
}

function gameLoop() {
  if (!gameActive) return;
  
  update();
  render();
  requestAnimationFrame(gameLoop);
}

function update() {
  player.velocityY += GRAVITY;
  player.x += player.velocityX;
  player.y += player.velocityY;
  
  if (player.x < 0) player.x = canvas.width;
  if (player.x > canvas.width) player.x = 0;
  
  if (player.velocityY > 0) {
    platforms.forEach(platform => {
      if (player.x + player.width > platform.x &&
          player.x < platform.x + platform.width &&
          player.y + player.height > platform.y &&
          player.y + player.height < platform.y + platform.height + 10 &&
          player.velocityY > 0) {
        player.velocityY = JUMP_POWER;
        score += 10;
        scoreEl.textContent = Math.floor(score);
      }
    });
  }
  
  if (player.velocityY < 0 && player.y < canvas.height / 2) {
    const offset = Math.abs(player.velocityY);
    player.y += offset;
    
    platforms.forEach(platform => {
      platform.y += offset;
    });
    
    platforms.forEach((platform, index) => {
      if (platform.y > canvas.height) {
        platforms.splice(index, 1);
        platforms.push({
          x: Math.random() * (canvas.width - 80),
          y: -20,
          width: 80,
          height: 12
        });
      }
    });
  }
  
  if (player.y > canvas.height) {
    gameActive = false;
    endGame();
  }
  
  player.velocityX *= 0.9;
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#87CEEB');
  gradient.addColorStop(1, '#4682B4');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  platforms.forEach(platform => {
    ctx.fillStyle = '#2ECC71';
    ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
    ctx.strokeStyle = '#27AE60';
    ctx.lineWidth = 2;
    ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);
  });
  
  ctx.fillStyle = '#FF6B6B';
  ctx.beginPath();
  ctx.arc(player.x + player.width/2, player.y + player.height/2, player.width/2, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(player.x + 15, player.y + 15, 4, 0, Math.PI * 2);
  ctx.arc(player.x + 25, player.y + 15, 4, 0, Math.PI * 2);
  ctx.fill();
}

function endGame() {
  if (score > highScore) highScore = score;
  
  finalScoreEl.textContent = Math.floor(score);
  
  if (score > 500) {
    endMessageEl.innerHTML = `Amazing! Score: ${Math.floor(score)}<br><small>Screenshot and email to sparklylabz.com for free VSCO!</small>`;
  } else {
    endMessageEl.innerHTML = `Score: ${Math.floor(score)}<br>High Score: ${Math.floor(highScore)}`;
  }
  
  gameOverEl.style.display = 'block';
}

document.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') player.velocityX = -MOVE_SPEED;
  if (e.key === 'ArrowRight') player.velocityX = MOVE_SPEED;
});

let touchStartX = 0;

canvas.addEventListener('touchstart', e => {
  touchStartX = e.touches[0].clientX;
});

canvas.addEventListener('touchmove', e => {
  const touchX = e.touches[0].clientX;
  const diff = touchX - touchStartX;
  
  if (Math.abs(diff) > 5) {
    player.velocityX = diff > 0 ? MOVE_SPEED : -MOVE_SPEED;
  }
});

canvas.addEventListener('click', e => {
  const rect = canvas.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  
  if (clickX < canvas.width / 2) {
    player.velocityX = -MOVE_SPEED;
  } else {
    player.velocityX = MOVE_SPEED;
  }
});