// Color Flood Game
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const palette = document.getElementById('palette');
const movesEl = document.getElementById('moves');
const filledEl = document.getElementById('filled');
const gameOverEl = document.getElementById('gameOver');
const restartBtn = document.getElementById('restartBtn');
const endTitleEl = document.getElementById('endTitle');
const endMessageEl = document.getElementById('endMessage');

const GRID_SIZE = 16;
const CELL_SIZE = canvas.width / GRID_SIZE;
const MAX_MOVES = 25;
const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F'];

let grid = [];
let moves = 0;
let currentColor = '';

function init() {
  grid = [];
  moves = 0;
  movesEl.textContent = moves;
  gameOverEl.style.display = 'none';
  
  for (let i = 0; i < GRID_SIZE; i++) {
    grid[i] = [];
    for (let j = 0; j < GRID_SIZE; j++) {
      grid[i][j] = COLORS[Math.floor(Math.random() * COLORS.length)];
    }
  }
  
  currentColor = grid[0][0];
  createPalette();
  render();
  updateStats();
}

function createPalette() {
  palette.innerHTML = '';
  COLORS.forEach(color => {
    const btn = document.createElement('div');
    btn.className = 'color-btn';
    btn.style.backgroundColor = color;
    btn.addEventListener('click', () => floodFill(color));
    palette.appendChild(btn);
  });
}

function floodFill(newColor) {
  if (newColor === currentColor) return;
  if (moves >= MAX_MOVES) return;
  
  const oldColor = currentColor;
  const visited = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(false));
  
  function fill(row, col) {
    if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) return;
    if (visited[row][col]) return;
    if (grid[row][col] !== oldColor) return;
    
    visited[row][col] = true;
    grid[row][col] = newColor;
    
    fill(row + 1, col);
    fill(row - 1, col);
    fill(row, col + 1);
    fill(row, col - 1);
  }
  
  fill(0, 0);
  currentColor = newColor;
  moves++;
  
  render();
  updateStats();
  checkWin();
  checkGameOver();
}

function render() {
  for (let i = 0; i < GRID_SIZE; i++) {
    for (let j = 0; j < GRID_SIZE; j++) {
      ctx.fillStyle = grid[i][j];
      ctx.fillRect(j * CELL_SIZE, i * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    }
  }
}

function updateStats() {
  movesEl.textContent = moves;
  
  const filledCells = grid.flat().filter(c => c === currentColor).length;
  const percentage = Math.floor((filledCells / (GRID_SIZE * GRID_SIZE)) * 100);
  filledEl.textContent = percentage;
}

function checkWin() {
  const allSame = grid.flat().every(c => c === currentColor);
  if (allSame) {
    endTitleEl.textContent = 'You Win!';
    endMessageEl.innerHTML = `Completed in ${moves} moves!<br><small>Screenshot and email to sparklylabz.com for free VSCO!</small>`;
    gameOverEl.classList.add('win');
    gameOverEl.style.display = 'block';
  }
}

function checkGameOver() {
  if (moves >= MAX_MOVES) {
    const filledCells = grid.flat().filter(c => c === currentColor).length;
    const percentage = Math.floor((filledCells / (GRID_SIZE * GRID_SIZE)) * 100);
    
    endTitleEl.textContent = 'Game Over!';
    endMessageEl.textContent = `You filled ${percentage}% of the board`;
    gameOverEl.classList.remove('win');
    gameOverEl.style.display = 'block';
  }
}

restartBtn.addEventListener('click', init);

init();