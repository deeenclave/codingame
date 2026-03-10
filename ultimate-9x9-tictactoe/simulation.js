const SIZE = 9;
const MINI = 3;
const LINES = [
  [0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6],
];

function newState() {
  return {
    grid: Array.from({ length: SIZE }, () => Array(SIZE).fill('')),
    miniWinners: Array.from({ length: MINI }, () => Array(MINI).fill('')),
    current: 'X',
    requiredMini: null,
    flipUsed: { X: false, O: false },
    skipNext: { X: false, O: false },
  };
}

function clone(v){ return JSON.parse(JSON.stringify(v)); }

function isMiniFull(state, mr, mc) {
  for (let r = mr*3; r < mr*3+3; r++) for (let c = mc*3; c < mc*3+3; c++) if (!state.grid[r][c]) return false;
  return true;
}

function evaluateMini(state, mr, mc) {
  const cells = [];
  for (let r = mr*3; r < mr*3+3; r++) for (let c = mc*3; c < mc*3+3; c++) cells.push(state.grid[r][c]);
  for (const [a,b,c] of LINES) {
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
      state.miniWinners[mr][mc] = cells[a];
      return;
    }
  }
  if (cells.every(Boolean)) state.miniWinners[mr][mc] = 'D';
}

function nextRequired(row, col, state) {
  const mr = row % 3;
  const mc = col % 3;
  if (state.miniWinners[mr][mc] || isMiniFull(state, mr, mc)) return null;
  return { row: mr, col: mc };
}

function legalMoves(state, player = state.current) {
  const moves = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (state.grid[r][c]) continue;
      const mr = Math.floor(r/3), mc = Math.floor(c/3);
      if (state.miniWinners[mr][mc]) continue;
      if (state.requiredMini && (state.requiredMini.row !== mr || state.requiredMini.col !== mc)) continue;
      moves.push({ type: 'move', r, c });
    }
  }
  if (!state.flipUsed[player]) moves.push(...legalFlips(state, player));
  return moves;
}

function legalFlips(state, player) {
  const opp = player === 'X' ? 'O' : 'X';
  const flips = [];
  for (let mr = 0; mr < 3; mr++) {
    for (let mc = 0; mc < 3; mc++) {
      if (state.miniWinners[mr][mc]) continue;
      const oppCells = [];
      let marks = 0;
      for (let r = mr*3; r < mr*3+3; r++) for (let c = mc*3; c < mc*3+3; c++) {
        if (state.grid[r][c]) marks++;
        if (state.grid[r][c] === opp) oppCells.push([r,c]);
      }
      if (marks < 4 || marks >= 9 || oppCells.length === 0) continue;
      for (const cell of oppCells) flips.push({ type: 'flip', picks: [cell], mr, mc });
      for (let i=0;i<oppCells.length;i++) for (let j=i+1;j<oppCells.length;j++) {
        flips.push({ type: 'flip', picks: [oppCells[i], oppCells[j]], mr, mc });
      }
    }
  }
  return flips;
}

function applyAction(state, action) {
  const s = state;
  const p = s.current;
  if (action.type === 'move') {
    s.grid[action.r][action.c] = p;
    evaluateMini(s, Math.floor(action.r/3), Math.floor(action.c/3));
    s.requiredMini = nextRequired(action.r, action.c, s);
  } else {
    for (const [r,c] of action.picks) s.grid[r][c] = p;
    evaluateMini(s, action.mr, action.mc);
    s.flipUsed[p] = true;
    s.skipNext[p] = true;
    s.requiredMini = null;
  }
  s.current = p === 'X' ? 'O' : 'X';
  if (s.skipNext[s.current]) {
    s.skipNext[s.current] = false;
    s.current = s.current === 'X' ? 'O' : 'X';
  }
}

function score(state) {
  const pts = { X: 0, O: 0 };
  for (let r=0;r<3;r++) for (let c=0;c<3;c++) {
    const w = state.miniWinners[r][c];
    if (w === 'X' || w === 'O') pts[w] += 1;
  }
  const flat = state.miniWinners.flat();
  for (const [a,b,c] of LINES) if (flat[a] && flat[a] !== 'D' && flat[a]===flat[b] && flat[a]===flat[c]) pts[flat[a]] += 3;
  return pts;
}

function terminal(state){ return state.miniWinners.flat().every(Boolean); }

function immediateMiniWinValue(state, action, player) {
  const before = score(state)[player];
  const s = clone(state);
  applyAction(s, action);
  return score(s)[player] - before;
}

function tacticalStrategy(state, player) {
  const actions = legalMoves(state, player);
  let best = actions[0];
  let bestVal = -Infinity;
  for (const a of actions) {
    const s = clone(state);
    applyAction(s, a);
    const my = score(s)[player], op = score(s)[player === 'X' ? 'O' : 'X'];
    let v = (my - op) * 10;
    if (a.type === 'move') {
      const lr = a.r % 3, lc = a.c % 3;
      if (lr === 1 && lc === 1) v += 0.8;
      if ((lr === 0 || lr === 2) && (lc === 0 || lc === 2)) v += 0.4;
    }
    if (a.type === 'flip') {
      const gain = immediateMiniWinValue(state, a, player);
      v += gain * 12;
      if (gain <= 0) v -= 5;
      if (a.picks.length === 2) v += 0.5;
    }
    if (v > bestVal) { bestVal = v; best = a; }
  }
  return best;
}

function randomStrategy(state, player) {
  const actions = legalMoves(state, player);
  return actions[Math.floor(Math.random() * actions.length)];
}

function playOne(stratX, stratO) {
  const s = newState();
  let safety = 500;
  while (!terminal(s) && safety-- > 0) {
    const act = s.current === 'X' ? stratX(s, 'X') : stratO(s, 'O');
    applyAction(s, act);
  }
  const pts = score(s);
  return pts;
}

function runMatch(nameA, stratA, nameB, stratB, games = 300) {
  const out = { A: 0, B: 0, D: 0, avgDiff: 0 };
  for (let i = 0; i < games; i++) {
    const swap = i % 2 === 1;
    const pts = swap ? playOne(stratB, stratA) : playOne(stratA, stratB);
    const aPts = swap ? pts.O : pts.X;
    const bPts = swap ? pts.X : pts.O;
    if (aPts > bPts) out.A++; else if (bPts > aPts) out.B++; else out.D++;
    out.avgDiff += (aPts - bPts);
  }
  out.avgDiff /= games;
  console.log(`${nameA} vs ${nameB} -> A:${out.A} B:${out.B} D:${out.D} avgDiff:${out.avgDiff.toFixed(2)}`);
}

runMatch('Tactical', tacticalStrategy, 'Random', randomStrategy, 400);
runMatch('Tactical', tacticalStrategy, 'Tactical', tacticalStrategy, 400);
runMatch('Random', randomStrategy, 'Random', randomStrategy, 400);
