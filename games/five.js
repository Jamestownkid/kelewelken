// Tile Match Memory Game
const grid = document.getElementById('grid');
const movesEl = document.getElementById('moves');
const matchesEl = document.getElementById('matches');
const gameOverEl = document.getElementById('gameOver');
const finalMovesEl = document.getElementById('finalMoves');
const restartBtn = document.getElementById('restartBtn');
const endMessageEl = document.getElementById('endMessage');

const SYMBOLS = ['🌸', '🌺', '🌻', '🌼', '🌷', '🌹', '🏵️', '💐'];
let cards = [];
let flippedCards = [];
let matchedPairs = 0;
let moves = 0;
let canFlip = true;

function init() {
  cards = [];
  flippedCards = [];
  matchedPairs = 0;
  moves = 0;
  canFlip = true;
  
  movesEl.textContent = moves;
  matchesEl.textContent = matchedPairs;
  gameOverEl.style.display = 'none';
  
  const deck = [...SYMBOLS, ...SYMBOLS];
  deck.sort(() => Math.random() - 0.5);
  
  grid.innerHTML = '';
  
  deck.forEach((symbol, index) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.symbol = symbol;
    card.dataset.index = index;
    
    const cardFront = document.createElement('div');
    cardFront.className = 'card-front';
    cardFront.textContent = symbol;
    
    const cardBack = document.createElement('div');
    cardBack.className = 'card-back';
    cardBack.textContent = '?';
    
    card.appendChild(cardFront);
    card.appendChild(cardBack);
    
    card.addEventListener('click', () => flipCard(card));
    
    grid.appendChild(card);
    cards.push(card);
  });
}

function flipCard(card) {
  if (!canFlip) return;
  if (card.classList.contains('flipped')) return;
  if (card.classList.contains('matched')) return;
  if (flippedCards.length >= 2) return;
  
  card.classList.add('flipped');
  flippedCards.push(card);
  
  if (flippedCards.length === 2) {
    moves++;
    movesEl.textContent = moves;
    checkMatch();
  }
}

function checkMatch() {
  canFlip = false;
  
  const [card1, card2] = flippedCards;
  const symbol1 = card1.dataset.symbol;
  const symbol2 = card2.dataset.symbol;
  
  if (symbol1 === symbol2) {
    setTimeout(() => {
      card1.classList.add('matched');
      card2.classList.add('matched');
      matchedPairs++;
      matchesEl.textContent = matchedPairs;
      
      flippedCards = [];
      canFlip = true;
      
      if (matchedPairs === 8) {
        endGame();
      }
    }, 500);
  } else {
    setTimeout(() => {
      card1.classList.remove('flipped');
      card2.classList.remove('flipped');
      flippedCards = [];
      canFlip = true;
    }, 1000);
  }
}

function endGame() {
  finalMovesEl.textContent = moves;
  
  if (moves <= 20) {
    endMessageEl.innerHTML = `Perfect! ${moves} moves!<br><small>Screenshot and email to sparklylabz.com for free VSCO!</small>`;
  } else {
    endMessageEl.innerHTML = `Completed in ${moves} moves!`;
  }
  
  gameOverEl.style.display = 'block';
}

restartBtn.addEventListener('click', init);

init();