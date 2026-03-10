const SIZE = 9;
const MINI_SIZE = 3;
const MINI_COUNT = 3;
const MINI_WIN_POINTS = 1;
const BIG_LINE_BONUS = 3;

const boardElement = document.getElementById('game-board');
const scoreXElement = document.getElementById('score-x');
const scoreOElement = document.getElementById('score-o');
const flipXElement = document.getElementById('flip-x');
const flipOElement = document.getElementById('flip-o');
const turnElement = document.getElementById('turn-indicator');
const statusElement = document.getElementById('status');
const resetButton = document.getElementById('reset-btn');
const flipButton = document.getElementById('flip-btn');
const confirmFlipButton = document.getElementById('confirm-flip-btn');
const cancelFlipButton = document.getElementById('cancel-flip-btn');

const winningLines3 = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

let grid = [];
let miniWinners = [];
let currentPlayer = 'X';
let gameOver = false;
let requiredMini = null;
let flipUsed = { X: false, O: false };
let skipNextTurn = { X: false, O: false };
let flipMode = false;
let flipSelections = [];
let flipMini = null;

function createEmpty(size) {
  return Array.from({ length: size }, () => Array(size).fill(''));
}

function initGame() {
  grid = createEmpty(SIZE);
  miniWinners = createEmpty(MINI_COUNT);
  currentPlayer = 'X';
  gameOver = false;
  requiredMini = null;
  flipUsed = { X: false, O: false };
  skipNextTurn = { X: false, O: false };
  flipMode = false;
  flipSelections = [];
  flipMini = null;
  boardElement.innerHTML = '';

  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cell';
      button.dataset.row = String(row);
      button.dataset.col = String(col);
      button.dataset.miniRow = String(Math.floor(row / MINI_SIZE));
      button.dataset.miniCol = String(Math.floor(col / MINI_SIZE));
      button.addEventListener('click', () => handleCellClick(row, col, button));
      boardElement.appendChild(button);
    }
  }

  updateDisplay();
  refreshBoardAffordances();
  statusElement.textContent = '';
}

function handleCellClick(row, col, button) {
  if (flipMode) {
    handleFlipSelection(row, col, button);
    return;
  }

  if (gameOver || grid[row][col]) return;

  const miniRow = Math.floor(row / MINI_SIZE);
  const miniCol = Math.floor(col / MINI_SIZE);

  if (miniWinners[miniRow][miniCol]) return;
  if (requiredMini && (miniRow !== requiredMini.row || miniCol !== requiredMini.col)) return;

  placeMark(row, col, button, currentPlayer);
  evaluateMiniBoard(miniRow, miniCol);
  requiredMini = computeNextRequiredMini(row, col);

  if (checkGameOver()) {
    gameOver = true;
    disableAllCells();
    return;
  }

  advanceTurn();
}

function placeMark(row, col, button, mark) {
  grid[row][col] = mark;
  button.textContent = mark;
  button.classList.remove('x', 'o');
  button.classList.add(mark.toLowerCase());
  button.disabled = true;
}

function computeNextRequiredMini(row, col) {
  const nextMiniRow = row % MINI_SIZE;
  const nextMiniCol = col % MINI_SIZE;
  if (miniWinners[nextMiniRow][nextMiniCol]) return null;
  if (isMiniBoardFull(nextMiniRow, nextMiniCol)) return null;
  return { row: nextMiniRow, col: nextMiniCol };
}

function isMiniBoardFull(miniRow, miniCol) {
  for (let row = miniRow * MINI_SIZE; row < miniRow * MINI_SIZE + MINI_SIZE; row += 1) {
    for (let col = miniCol * MINI_SIZE; col < miniCol * MINI_SIZE + MINI_SIZE; col += 1) {
      if (!grid[row][col]) return false;
    }
  }
  return true;
}

function evaluateMiniBoard(miniRow, miniCol) {
  const cells = [];
  for (let row = miniRow * MINI_SIZE; row < miniRow * MINI_SIZE + MINI_SIZE; row += 1) {
    for (let col = miniCol * MINI_SIZE; col < miniCol * MINI_SIZE + MINI_SIZE; col += 1) {
      cells.push(grid[row][col]);
    }
  }

  for (const [a, b, c] of winningLines3) {
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
      miniWinners[miniRow][miniCol] = cells[a];
      statusElement.textContent = `Player ${cells[a]} won mini-board (${miniRow + 1}, ${miniCol + 1})! +${MINI_WIN_POINTS}`;
      disableMiniBoard(miniRow, miniCol);
      updateDisplay();
      return;
    }
  }

  if (cells.every(Boolean)) {
    miniWinners[miniRow][miniCol] = 'D';
    statusElement.textContent = `Mini-board (${miniRow + 1}, ${miniCol + 1}) ended in a draw.`;
    disableMiniBoard(miniRow, miniCol);
    updateDisplay();
  }
}

function disableMiniBoard(miniRow, miniCol) {
  for (let row = miniRow * MINI_SIZE; row < miniRow * MINI_SIZE + MINI_SIZE; row += 1) {
    for (let col = miniCol * MINI_SIZE; col < miniCol * MINI_SIZE + MINI_SIZE; col += 1) {
      const cell = boardElement.children[row * SIZE + col];
      cell.disabled = true;
    }
  }
}

function computePoints() {
  const points = { X: 0, O: 0 };
  for (let row = 0; row < MINI_COUNT; row += 1) {
    for (let col = 0; col < MINI_COUNT; col += 1) {
      const winner = miniWinners[row][col];
      if (winner === 'X' || winner === 'O') points[winner] += MINI_WIN_POINTS;
    }
  }

  const flat = miniWinners.flat();
  for (const [a, b, c] of winningLines3) {
    if (flat[a] && flat[a] !== 'D' && flat[a] === flat[b] && flat[a] === flat[c]) {
      points[flat[a]] += BIG_LINE_BONUS;
    }
  }
  return points;
}

function allMiniBoardsResolved() {
  return miniWinners.flat().every((winner) => winner !== '');
}

function checkGameOver() {
  if (!allMiniBoardsResolved()) return false;
  const points = computePoints();
  if (points.X > points.O) statusElement.textContent = `Game over: Player X wins ${points.X} to ${points.O}.`;
  else if (points.O > points.X) statusElement.textContent = `Game over: Player O wins ${points.O} to ${points.X}.`;
  else statusElement.textContent = `Game over: It's a tie at ${points.X} - ${points.O}.`;
  updateDisplay();
  return true;
}

function advanceTurn() {
  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  if (skipNextTurn[currentPlayer]) {
    statusElement.textContent = `Player ${currentPlayer} skips this turn after using Flip Coin.`;
    skipNextTurn[currentPlayer] = false;
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  }

  updateDisplay();
  refreshBoardAffordances();
}

function disableAllCells() {
  for (const cell of boardElement.children) cell.disabled = true;
}

function updateDisplay() {
  const points = computePoints();
  scoreXElement.textContent = String(points.X);
  scoreOElement.textContent = String(points.O);
  flipXElement.textContent = flipUsed.X ? '🪙 used' : '🪙 ready';
  flipOElement.textContent = flipUsed.O ? '🪙 used' : '🪙 ready';
  turnElement.textContent = gameOver ? 'Game Over' : `Turn: ${currentPlayer}`;
  flipButton.disabled = gameOver || flipUsed[currentPlayer] || flipMode;
}

function refreshBoardAffordances() {
  for (const cell of boardElement.children) {
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    const miniRow = Number(cell.dataset.miniRow);
    const miniCol = Number(cell.dataset.miniCol);
    const occupied = Boolean(grid[row][col]);
    const miniDone = Boolean(miniWinners[miniRow][miniCol]);
    const opponent = currentPlayer === 'X' ? 'O' : 'X';

    cell.classList.remove('active-mini', 'flip-target', 'flip-picked');

    if (gameOver) {
      cell.disabled = true;
      continue;
    }

    if (flipMode) {
      const eligibleMini = canUseFlipOnMini(miniRow, miniCol);
      const inChosenMini = !flipMini || (flipMini.row === miniRow && flipMini.col === miniCol);
      const selectable = eligibleMini && inChosenMini && grid[row][col] === opponent;
      cell.disabled = !selectable;
      if (selectable) cell.classList.add('flip-target');
      const picked = flipSelections.some((pick) => pick.row === row && pick.col === col);
      if (picked) cell.classList.add('flip-picked');
      continue;
    }

    if (!occupied && !miniDone) {
      const allowed = !requiredMini || (requiredMini.row === miniRow && requiredMini.col === miniCol);
      cell.disabled = !allowed;
      if (allowed) cell.classList.add('active-mini');
    } else {
      cell.disabled = true;
    }
  }

  confirmFlipButton.disabled = !(flipMode && flipSelections.length > 0);
  cancelFlipButton.disabled = !flipMode;
}

function canUseFlipOnMini(miniRow, miniCol) {
  if (miniWinners[miniRow][miniCol]) return false;
  let marks = 0;
  for (let row = miniRow * MINI_SIZE; row < miniRow * MINI_SIZE + MINI_SIZE; row += 1) {
    for (let col = miniCol * MINI_SIZE; col < miniCol * MINI_SIZE + MINI_SIZE; col += 1) {
      if (grid[row][col]) marks += 1;
    }
  }
  return marks >= 4 && marks < 9;
}

function startFlipMode() {
  if (gameOver || flipUsed[currentPlayer]) return;
  flipMode = true;
  flipSelections = [];
  flipMini = null;
  statusElement.textContent = `Flip mode: select up to 2 opponent marks in one eligible mini-board.`;
  refreshBoardAffordances();
}

function handleFlipSelection(row, col, button) {
  const opponent = currentPlayer === 'X' ? 'O' : 'X';
  if (grid[row][col] !== opponent) return;

  const miniRow = Math.floor(row / MINI_SIZE);
  const miniCol = Math.floor(col / MINI_SIZE);
  if (!canUseFlipOnMini(miniRow, miniCol)) return;

  if (!flipMini) {
    flipMini = { row: miniRow, col: miniCol };
  }

  if (flipMini.row !== miniRow || flipMini.col !== miniCol) return;

  const key = `${row},${col}`;
  const idx = flipSelections.findIndex((v) => v.key === key);
  if (idx >= 0) {
    flipSelections.splice(idx, 1);
    button.classList.remove('flip-picked');
  } else if (flipSelections.length < 2) {
    flipSelections.push({ row, col, key });
    button.classList.add('flip-picked');
  }

  statusElement.textContent = `Flip mode: ${flipSelections.length}/2 selected in mini-board (${miniRow + 1}, ${miniCol + 1}).`;
  confirmFlipButton.disabled = flipSelections.length === 0;
}

function applyFlip() {
  if (!flipMode || flipSelections.length === 0) return;

  for (const pick of flipSelections) {
    const { row, col } = pick;
    const cell = boardElement.children[row * SIZE + col];
    placeMark(row, col, cell, currentPlayer);
  }

  const { row, col } = flipMini;
  evaluateMiniBoard(row, col);

  flipUsed[currentPlayer] = true;
  skipNextTurn[currentPlayer] = true;

  flipMode = false;
  flipSelections = [];
  flipMini = null;

  if (checkGameOver()) {
    gameOver = true;
    disableAllCells();
    return;
  }

  statusElement.textContent = `Player ${currentPlayer} used Flip Coin and will skip their next turn.`;
  requiredMini = null;
  advanceTurn();
}

function cancelFlip() {
  flipMode = false;
  flipSelections = [];
  flipMini = null;
  refreshBoardAffordances();
  updateDisplay();
  statusElement.textContent = 'Flip cancelled.';
}

flipButton.addEventListener('click', startFlipMode);
confirmFlipButton.addEventListener('click', applyFlip);
cancelFlipButton.addEventListener('click', cancelFlip);
resetButton.addEventListener('click', initGame);

initGame();
