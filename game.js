const BOARD_SIZE = 15;
let board = [];
let currentPlayer = 1; // 1: User (Black), 2: PC (White)
let gameActive = false;

// DOM Elements
const introScreen = document.getElementById('intro-screen');
const gameScreen = document.getElementById('game-screen');
const resultScreen = document.getElementById('result-screen');
const boardElement = document.getElementById('board');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const playAgainBtn = document.getElementById('play-again-btn');
const winnerText = document.getElementById('winner-text');
const winnerStone = document.getElementById('winner-stone');
const playerInfos = document.querySelectorAll('.player-info');

// Initialize Board Data
function initBoard() {
    board = Array(BOARD_SIZE).fill().map(() => Array(BOARD_SIZE).fill(0));
    boardElement.innerHTML = '';
    
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            if (r === 0) cell.classList.add('top');
            if (r === BOARD_SIZE - 1) cell.classList.add('bottom');
            if (c === 0) cell.classList.add('left');
            if (c === BOARD_SIZE - 1) cell.classList.add('right');
            
            cell.dataset.row = r;
            cell.dataset.col = c;
            cell.addEventListener('click', handleCellClick);
            boardElement.appendChild(cell);
        }
    }
}

// Switch Screens
function showScreen(screenId) {
    [introScreen, gameScreen, resultScreen].forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

// Start Game
function startGame() {
    initBoard();
    currentPlayer = 1;
    gameActive = true;
    updateTurnUI();
    showScreen('game-screen');
}

function updateTurnUI() {
    playerInfos[0].classList.toggle('active', currentPlayer === 1);
    playerInfos[1].classList.toggle('active', currentPlayer === 2);
}

// Handle User Click
function handleCellClick(e) {
    if (!gameActive || currentPlayer !== 1) return;
    
    const r = parseInt(e.target.dataset.row);
    const c = parseInt(e.target.dataset.col);
    
    if (board[r][c] !== 0) return;
    
    placeStone(r, c, 1);
}

function placeStone(r, c, player) {
    board[r][c] = player;
    const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
    const stone = document.createElement('div');
    stone.classList.add('stone-placed', player === 1 ? 'black' : 'white');
    cell.appendChild(stone);

    let res;
    if (res = checkWin(r, c, player)) {
        highlightWinningStones(res);
        endGame(player);
        return;
    }

    if (isDraw()) {
        endGame(0);
        return;
    }

    currentPlayer = player === 1 ? 2 : 1;
    updateTurnUI();

    if (currentPlayer === 2 && gameActive) {
        setTimeout(pcMove, 600); // Small delay for PC thinking
    }
}

// Win Detection
function checkWin(r, c, player) {
    const directions = [
        [0, 1],  // Horizontal
        [1, 0],  // Vertical
        [1, 1],  // Diagonal \
        [1, -1]  // Diagonal /
    ];

    for (const [dr, dc] of directions) {
        let count = 1;
        let winStones = [[r, c]];
        
        // Search one direction
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === player) {
            count++;
            winStones.push([nr, nc]);
            nr += dr;
            nc += dc;
        }

        // Search opposite direction
        nr = r - dr;
        nc = c - dc;
        while (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === player) {
            count++;
            winStones.push([nr, nc]);
            nr -= dr;
            nc -= dc;
        }

        if (count >= 5) {
            return winStones;
        }
    }
    return null;
}

function highlightWinningStones(stones) {
    stones.forEach(([r, c]) => {
        const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
        const stone = cell.querySelector('.stone-placed');
        if (stone) stone.classList.add('winning');
    });
}

function isDraw() {
    return board.every(row => row.every(cell => cell !== 0));
}

// AI Logic (Simple Heuristic)
function pcMove() {
    let bestScore = -1;
    let move = null;

    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (board[r][c] === 0) {
                let score = evaluateMove(r, c);
                if (score > bestScore) {
                    bestScore = score;
                    move = { r, c };
                }
            }
        }
    }

    if (move) {
        placeStone(move.r, move.c, 2);
    }
}

function evaluateMove(r, c) {
    // Scoring based on potential and blocking
    // 100000: Win, 10000: Block player win, 1000: Create 4, 100: Block player 3
    let score = 0;
    
    // Check all directions
    const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
    
    for (const [dr, dc] of directions) {
        score += getLineScore(r, c, dr, dc, 2); // Attacking score
        score += getLineScore(r, c, dr, dc, 1) * 0.9; // Defending score (slightly less priority than winning)
    }
    
    return score;
}

function getLineScore(r, c, dr, dc, player) {
    let count = 0;
    let openEnds = 0;
    
    // Simplified score: how many player's stones in a row around this spot
    // Check one side
    let nr = r + dr, nc = c + dc;
    let side1 = 0;
    while (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === player) {
        side1++;
        nr += dr;
        nc += dc;
    }
    if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === 0) openEnds++;

    // Check other side
    nr = r - dr; nc = c - dc;
    let side2 = 0;
    while (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === player) {
        side2++;
        nr -= dr;
        nc -= dc;
    }
    if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === 0) openEnds++;

    count = side1 + side2 + 1;

    if (count >= 5) return 100000;
    if (count === 4 && openEnds > 0) return player === 2 ? 10000 : 8000;
    if (count === 3 && openEnds === 2) return player === 2 ? 1000 : 800;
    if (count === 2 && openEnds === 2) return 100;
    
    return count;
}

// End Game
function endGame(winner) {
    gameActive = false;
    setTimeout(() => {
        if (winner === 1) {
            winnerText.innerText = "YOU WIN!";
            winnerStone.className = "stone large black";
        } else if (winner === 2) {
            winnerText.innerText = "PC WINS!";
            winnerStone.className = "stone large white";
        } else {
            winnerText.innerText = "DRAW!";
            winnerStone.className = "stone large hidden";
        }
        showScreen('result-screen');
    }, 1000);
}

// Event Listeners
startBtn.addEventListener('click', startGame);
resetBtn.addEventListener('click', startGame);
playAgainBtn.addEventListener('click', () => showScreen('intro-screen'));

// Pre-init
showScreen('intro-screen');
