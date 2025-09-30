// Bubble Merge - 2048 style game
const grid = document.getElementById('grid');
const scoreEl = document.getElementById('score');
const gameOverEl = document.getElementById('gameOver');
const finalScoreEl = document.getElementById('finalScore');
const restartBtn = document.getElementById('restartBtn');
const endTitleEl = document.getElementById('endTitle');
const endMessageEl = document.getElementById('endMessage');

let board = [];
let score = 0;
let gameOver = false;

function init() {
  board = Array(4).fill(null).map(() => Array(4).fill(0));
  score = 0;
  gameOver = false;
  scoreEl.textContent = score;
  gameOverEl.style.display = 'none';
  
  addRandomTile();
  addRandomTile();
  renderBoard();
}

function addRandomTile() {
  const empty = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 0) empty.push([r, c]);
    }
  }
  
  if (empty.length > 0) {
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    board[r][c] = Math.random() < 0.9 ? 2 : 4;
  }
}

function renderBoard() {
  grid.innerHTML = '';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      
      if (board[r][c] > 0) {
        tile.textContent = board[r][c];
        tile.classList.add(`tile-${board[r][c]}`);
      }
      
      grid.appendChild(tile);
    }
  }
}

function move(direction) {
  if (gameOver) return;
  
  let moved = false;
  const oldBoard = JSON.stringify(board);
  
  if (direction === 'left') moved = moveLeft();
  else if (direction === 'right') moved = moveRight();
  else if (direction === 'up') moved = moveUp();
  else if (direction === 'down') moved = moveDown();
  
  if (moved && JSON.stringify(board) !== oldBoard) {
    addRandomTile();
    renderBoard();
    checkGameOver();
    checkWin();
  }
}

function moveLeft() {
  let moved = false;
  for (let r = 0; r < 4; r++) {
    const row = board[r].filter(val => val !== 0);
    const merged = [];
    
    for (let i = 0; i < row.length; i++) {
      if (i < row.length - 1 && row[i] === row[i + 1]) {
        merged.push(row[i] * 2);
        score += row[i] * 2;
        i++;
        moved = true;
      } else {
        merged.push(row[i]);
      }
    }
    
    while (merged.length < 4) merged.push(0);
    
    if (JSON.stringify(board[r]) !== JSON.stringify(merged)) moved = true;
    board[r] = merged;
  }
  
  scoreEl.textContent = score;
  return moved;
}

function moveRight() {
  board = board.map(row => row.reverse());
  const moved = moveLeft();
  board = board.map(row => row.reverse());
  return moved;
}

function moveUp() {
  board = transpose(board);
  const moved = moveLeft();
  board = transpose(board);
  return moved;
}

function moveDown() {
  board = transpose(board);
  const moved = moveRight();
  board = transpose(board);
  return moved;
}

function transpose(matrix) {
  return matrix[0].map((_, i) => matrix.map(row => row[i]));
}

function checkGameOver() {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 0) return;
      if (c < 3 && board[r][c] === board[r][c + 1]) return;
      if (r < 3 && board[r][c] === board[r + 1][c]) return;
    }
  }
  
  gameOver = true;
  endTitleEl.textContent = 'Game Over!';
  endMessageEl.innerHTML = `Final Score: <span id="finalScore">${score}</span>`;
  gameOverEl.classList.remove('win-message');
  gameOverEl.style.display = 'block';
}

function checkWin() {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 2048) {
        endTitleEl.textContent = 'You Win!';
        endMessageEl.innerHTML = `Amazing! Score: <span id="finalScore">${score}</span><br><small>Email screenshot to sparklylabz.com for free VSCO!</small>`;
        gameOverEl.classList.add('win-message');
        gameOverEl.style.display = 'block';
        gameOver = true;
        return;
      }
    }
  }
}

document.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') move('left');
  else if (e.key === 'ArrowRight') move('right');
  else if (e.key === 'ArrowUp') move('up');
  else if (e.key === 'ArrowDown') move('down');
});

let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', e => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
});

document.addEventListener('touchend', e => {
  const touchEndX = e.changedTouches[0].clientX;
  const touchEndY = e.changedTouches[0].clientY;
  
  const dx = touchEndX - touchStartX;
  const dy = touchEndY - touchStartY;
  
  if (Math.abs(dx) > Math.abs(dy)) {
    if (dx > 30) move('right');
    else if (dx < -30) move('left');
  } else {
    if (dy > 30) move('down');
    else if (dy < -30) move('up');
  }
});

restartBtn.addEventListener('click', init);

init();